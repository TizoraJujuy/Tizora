use anchor_lang::prelude::*;

declare_id!("3pEehWHMmqWmBN7reqXBHMDRFHhifegq4tjs3osHUkMm");

#[program]
pub mod tizora_program {
    use super::*;

    pub fn initialize_registry(ctx: Context<InitializeRegistry>) -> Result<()> {
        let registry = &mut ctx.accounts.registry;
        registry.authority = ctx.accounts.authority.key();
        registry.bump = ctx.bumps.registry;
        Ok(())
    }

    pub fn publish_report(
        ctx: Context<PublishReport>,
        campaign_key: [u8; 32],
        version: u32,
        document_hash: [u8; 32],
    ) -> Result<()> {
        require!(version > 0, RegistryError::InvalidVersion);

        let report = &mut ctx.accounts.report;
        report.campaign_key = campaign_key;
        report.version = version;
        report.document_hash = document_hash;
        report.publisher = ctx.accounts.authority.key();
        report.timestamp = Clock::get()?.unix_timestamp;
        report.bump = ctx.bumps.report;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct InitializeRegistry<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(
        constraint = program.programdata_address()? == Some(program_data.key())
            @ RegistryError::InvalidProgramData
    )]
    pub program: Program<'info, program::TizoraProgram>,
    #[account(
        constraint = program_data.upgrade_authority_address == Some(authority.key())
            @ RegistryError::Unauthorized
    )]
    pub program_data: Account<'info, ProgramData>,
    #[account(
        init,
        payer = authority,
        space = Registry::DISCRIMINATOR.len() + Registry::INIT_SPACE,
        seeds = [b"registry"],
        bump
    )]
    pub registry: Account<'info, Registry>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(campaign_key: [u8; 32], version: u32)]
pub struct PublishReport<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(seeds = [b"registry"], bump = registry.bump, has_one = authority @ RegistryError::Unauthorized)]
    pub registry: Account<'info, Registry>,
    #[account(
        init,
        payer = authority,
        space = Report::DISCRIMINATOR.len() + Report::INIT_SPACE,
        seeds = [b"report", campaign_key.as_ref(), &version.to_le_bytes()],
        bump
    )]
    pub report: Account<'info, Report>,
    pub system_program: Program<'info, System>,
}

#[account]
#[derive(InitSpace)]
pub struct Registry {
    pub authority: Pubkey,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Report {
    pub campaign_key: [u8; 32],
    pub version: u32,
    pub document_hash: [u8; 32],
    pub publisher: Pubkey,
    pub timestamp: i64,
    pub bump: u8,
}

#[error_code]
pub enum RegistryError {
    #[msg("The ProgramData account does not belong to this program")]
    InvalidProgramData,
    #[msg("The signer is not authorized for the registry")]
    Unauthorized,
    #[msg("Report version must be at least 1")]
    InvalidVersion,
}
