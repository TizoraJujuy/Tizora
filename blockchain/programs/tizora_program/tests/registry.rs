use anchor_lang::{
    prelude::{Clock, Pubkey},
    solana_program::{instruction::Instruction, system_program},
    AccountDeserialize, InstructionData, ToAccountMetas,
};
use litesvm::{types::TransactionResult, LiteSVM};
use solana_keypair::Keypair;
use solana_loader_v3_interface::{get_program_data_address, state::UpgradeableLoaderState};
use solana_message::{Message, VersionedMessage};
use solana_signer::Signer;
use solana_transaction::versioned::VersionedTransaction;
use tizora_program::{accounts, instruction, Registry, Report, ID};

// SHA-256 del UUID canónico del contrato de integración.
const CAMPAIGN_KEY: [u8; 32] = [
    0x61, 0x99, 0x04, 0x77, 0xfe, 0x50, 0xb2, 0xf4, 0x55, 0xf4, 0x95, 0x17, 0x96, 0xeb, 0x2c, 0x7a,
    0x6e, 0x3b, 0xe0, 0x4f, 0xe8, 0xb3, 0xa6, 0xaf, 0x9b, 0x87, 0x52, 0xa7, 0xcb, 0x8b, 0x0c, 0xc9,
];

fn registry_address() -> (Pubkey, u8) {
    Pubkey::find_program_address(&[b"registry"], &ID)
}

fn report_address(version: u32) -> (Pubkey, u8) {
    Pubkey::find_program_address(&[b"report", &CAMPAIGN_KEY, &version.to_le_bytes()], &ID)
}

fn test_runtime(authority: &Keypair) -> LiteSVM {
    let mut svm = LiteSVM::new();
    let artifact = include_bytes!(concat!(
        env!("CARGO_TARGET_TMPDIR"),
        "/../deploy/tizora_program.so"
    ));
    svm.add_program(ID, artifact).unwrap();

    // LiteSVM loads the program without an upgrade authority. Set only the
    // loader header to model an ordinary upgradeable deployment.
    let data_address = get_program_data_address(&ID);
    let mut program_data = svm.get_account(&data_address).unwrap();
    let header = bincode::serialize(&UpgradeableLoaderState::ProgramData {
        slot: 0,
        upgrade_authority_address: Some(authority.pubkey()),
    })
    .unwrap();
    let header_size = UpgradeableLoaderState::size_of_programdata_metadata();
    assert_eq!(header.len(), header_size);
    program_data.data[..header_size].copy_from_slice(&header);
    svm.set_account(data_address, program_data).unwrap();
    svm.airdrop(&authority.pubkey(), 1_000_000_000).unwrap();
    svm
}

fn send(svm: &mut LiteSVM, payer: &Keypair, instruction: Instruction) -> TransactionResult {
    let message = Message::new_with_blockhash(
        &[instruction],
        Some(&payer.pubkey()),
        &svm.latest_blockhash(),
    );
    let transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(message), &[payer]).unwrap();
    svm.send_transaction(transaction)
}

fn initialize(svm: &mut LiteSVM, authority: &Keypair, program_data: Pubkey) -> TransactionResult {
    let accounts = accounts::InitializeRegistry {
        authority: authority.pubkey(),
        program: ID,
        program_data,
        registry: registry_address().0,
        system_program: system_program::ID,
    };
    send(
        svm,
        authority,
        Instruction::new_with_bytes(
            ID,
            &instruction::InitializeRegistry {}.data(),
            accounts.to_account_metas(None),
        ),
    )
}

fn publish(
    svm: &mut LiteSVM,
    authority: &Keypair,
    version: u32,
    document_hash: [u8; 32],
) -> TransactionResult {
    let accounts = accounts::PublishReport {
        authority: authority.pubkey(),
        registry: registry_address().0,
        report: report_address(version).0,
        system_program: system_program::ID,
    };
    let payload = instruction::PublishReport {
        campaign_key: CAMPAIGN_KEY,
        version,
        document_hash,
    };
    send(
        svm,
        authority,
        Instruction::new_with_bytes(ID, &payload.data(), accounts.to_account_metas(None)),
    )
}

fn expect_anchor_error(result: TransactionResult, name: &str) {
    let failure = result.expect_err("the instruction should fail");
    let expected = format!("Error Code: {name}.");
    assert!(
        failure
            .meta
            .logs
            .iter()
            .any(|line| line.contains(&expected)),
        "expected {expected}, got {failure:?}"
    );
}

#[test]
fn registry_requires_the_program_upgrade_authority() {
    let authority = Keypair::new();
    let outsider = Keypair::new();
    let mut svm = test_runtime(&authority);
    svm.airdrop(&outsider.pubkey(), 1_000_000_000).unwrap();

    let program_data = get_program_data_address(&ID);
    let unrelated_data = Pubkey::new_unique();
    svm.set_account(unrelated_data, svm.get_account(&program_data).unwrap())
        .unwrap();
    expect_anchor_error(
        initialize(&mut svm, &authority, unrelated_data),
        "InvalidProgramData",
    );
    expect_anchor_error(
        initialize(&mut svm, &outsider, program_data),
        "Unauthorized",
    );
    let (registry, bump) = registry_address();
    assert!(svm.get_account(&registry).is_none());

    initialize(&mut svm, &authority, program_data).unwrap();
    let account = svm.get_account(&registry).unwrap();
    assert_eq!(account.owner, ID);
    let state = Registry::try_deserialize(&mut account.data.as_slice()).unwrap();
    assert_eq!(state.authority, authority.pubkey());
    assert_eq!(state.bump, bump);
}

#[test]
fn rejects_publication_by_another_signer_or_for_version_zero() {
    let authority = Keypair::new();
    let outsider = Keypair::new();
    let mut svm = test_runtime(&authority);
    svm.airdrop(&outsider.pubkey(), 1_000_000_000).unwrap();
    initialize(&mut svm, &authority, get_program_data_address(&ID)).unwrap();

    expect_anchor_error(publish(&mut svm, &outsider, 1, [3; 32]), "Unauthorized");
    expect_anchor_error(publish(&mut svm, &authority, 0, [3; 32]), "InvalidVersion");
    assert!(svm.get_account(&report_address(0).0).is_none());
    assert!(svm.get_account(&report_address(1).0).is_none());
}

#[test]
fn publishes_versioned_reports_without_overwriting_previous_bytes() {
    let authority = Keypair::new();
    let mut svm = test_runtime(&authority);
    initialize(&mut svm, &authority, get_program_data_address(&ID)).unwrap();

    publish(&mut svm, &authority, 1, [3; 32]).unwrap();
    let (first, bump) = report_address(1);
    let original = svm.get_account(&first).unwrap();
    assert_eq!(original.owner, ID);
    let state = Report::try_deserialize(&mut original.data.as_slice()).unwrap();
    assert_eq!(state.campaign_key, CAMPAIGN_KEY);
    assert_eq!(state.version, 1);
    assert_eq!(state.document_hash, [3; 32]);
    assert_eq!(state.publisher, authority.pubkey());
    assert_eq!(state.timestamp, svm.get_sysvar::<Clock>().unix_timestamp);
    assert_eq!(state.bump, bump);

    publish(&mut svm, &authority, 1, [4; 32]).expect_err("a report can only be created once");
    publish(&mut svm, &authority, 2, [5; 32]).unwrap();

    let (second, _) = report_address(2);
    assert_ne!(first, second);
    assert_eq!(svm.get_account(&first).unwrap().data, original.data);
    let revised = svm.get_account(&second).unwrap();
    let state = Report::try_deserialize(&mut revised.data.as_slice()).unwrap();
    assert_eq!(state.version, 2);
    assert_eq!(state.document_hash, [5; 32]);
}
