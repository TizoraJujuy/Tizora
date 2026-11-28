package kernelitos.backend;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Arrays;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import static kernelitos.backend.ApiError.error;
import static kernelitos.backend.SolanaAddress.*;

@Component
class DevnetVerifier {
    private static final String DEVNET = "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG";
    private static final Map<String, Object> TRANSACTION_OPTIONS = Map.of(
        "encoding", "jsonParsed", "commitment", "confirmed", "maxSupportedTransactionVersion", 0);
    private static final Map<String, String> ACCOUNT_OPTIONS = Map.of("encoding", "base64", "commitment", "confirmed");

    private final ObjectMapper json;
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();
    private final URI rpc;
    private final Contract contract;

    DevnetVerifier(ObjectMapper json,
        @Value("${SOLANA_RPC_URL:https://api.devnet.solana.com}") URI rpc,
        @Value("${SOLANA_IDL_PATH:}") String idlPath,
        @Value("${TIZORA_PROGRAM_ID:}") String programId) {
        this.json = json;
        this.rpc = rpc;
        this.contract = idlPath.isBlank() ? null : load(Path.of(idlPath));
        if (contract != null && !programId.isBlank() && !contract.programId().equals(programId)) {
            throw new IllegalStateException("TIZORA_PROGRAM_ID no coincide con la dirección del IDL");
        }
    }

    Proof verify(UUID campaignId, int version, String hashHex, String signature) {
        try {
            decode(signature, 64);
        } catch (IllegalArgumentException ex) {
            throw error(HttpStatus.BAD_REQUEST, "INVALID_SIGNATURE", "Firma Solana inválida");
        }
        if (contract == null) {
            throw error(HttpStatus.SERVICE_UNAVAILABLE, "CHAIN_NOT_CONFIGURED", "Falta configurar el IDL de Devnet");
        }
        require(DEVNET.equals(rpc("getGenesisHash", List.of()).asText()));
        JsonNode tx = rpc("getTransaction", List.of(signature, TRANSACTION_OPTIONS));
        if (tx.isNull()) {
            throw notConfirmed();
        }
        JsonNode transaction = tx.path("transaction");
        JsonNode message = transaction.path("message");
        require(tx.path("meta").path("err").isNull() && signature.equals(transaction.path("signatures").path(0).asText()));

        byte[] campaign = sha256().digest(utf8(campaignId.toString()));
        byte[] revision = ByteBuffer.allocate(4).order(ByteOrder.LITTLE_ENDIAN).putInt(version).array();
        byte[] hash = HexFormat.of().parseHex(hashHex);
        Pda registry = derive(contract.programKey(), utf8("registry"));
        Pda report = derive(contract.programKey(), utf8("report"), campaign, revision);
        byte[] registryData = account(registry, contract.registryDiscriminator(), 33);
        String authority = encode(Arrays.copyOf(registryData, 32));
        require(Byte.toUnsignedInt(registryData[32]) == registry.bump());

        boolean signed = false;
        for (JsonNode key : message.path("accountKeys")) {
            signed |= authority.equals(key.path("pubkey").asText()) && key.path("signer").asBoolean(false);
        }
        require(signed);
        byte[] args = ByteBuffer.allocate(68).put(campaign).put(revision).put(hash).array();
        String instruction = encode(ByteBuffer.allocate(8 + args.length).put(contract.publishDiscriminator()).put(args).array());
        boolean matched = false;
        for (JsonNode candidate : message.path("instructions")) {
            JsonNode accounts = candidate.path("accounts");
            matched |= contract.programId().equals(candidate.path("programId").asText())
                && instruction.equals(candidate.path("data").asText())
                && authority.equals(accounts.path(contract.authorityIndex()).asText())
                && registry.address().equals(accounts.path(contract.registryIndex()).asText())
                && report.address().equals(accounts.path(contract.reportIndex()).asText());
        }
        require(matched);

        byte[] reportData = account(report, contract.reportDiscriminator(), 109);
        require(Arrays.equals(args, Arrays.copyOfRange(reportData, 0, 68))
            && authority.equals(encode(Arrays.copyOfRange(reportData, 68, 100)))
            && Byte.toUnsignedInt(reportData[108]) == report.bump());
        return new Proof(contract.programId(), report.address());
    }

    private byte[] account(Pda pda, byte[] discriminator, int size) {
        JsonNode account = rpc("getAccountInfo", List.of(pda.address(), ACCOUNT_OPTIONS)).path("value");
        if (account.isNull()) {
            throw notConfirmed();
        }
        require(contract.programId().equals(account.path("owner").asText()) && !account.path("executable").asBoolean(true));
        JsonNode data = account.path("data");
        require("base64".equals(data.path(1).asText()));
        try {
            byte[] decoded = Base64.getDecoder().decode(data.path(0).asText());
            require(decoded.length == 8 + size && Arrays.equals(discriminator, Arrays.copyOf(decoded, 8)));
            return Arrays.copyOfRange(decoded, 8, decoded.length);
        } catch (IllegalArgumentException ex) {
            throw invalidProof();
        }
    }

    private JsonNode rpc(String method, List<?> params) {
        try {
            HttpRequest request = HttpRequest.newBuilder(rpc).timeout(Duration.ofSeconds(7))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(Map.of(
                    "jsonrpc", "2.0", "id", 1, "method", method, "params", params))))
                .build();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                throw unavailable();
            }
            JsonNode body = json.readTree(response.body());
            if (body == null || body.has("error") || !body.has("result")) {
                throw unavailable();
            }
            return body.get("result");
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw unavailable();
        } catch (IOException ex) {
            throw unavailable();
        }
    }

    private Contract load(Path path) {
        try {
            JsonNode idl = json.readTree(path.toFile());
            String programId = idl.path("address").asText();
            JsonNode publish = named(idl.path("instructions"), "publishreport");
            JsonNode accounts = publish.path("accounts");
            return new Contract(programId, decode(programId, 32), discriminator(publish),
                discriminator(named(idl.path("accounts"), "registry")),
                discriminator(named(idl.path("accounts"), "reportrecord", "report", "impactreport")),
                index(accounts, "authority", "publisher"), index(accounts, "registry"),
                index(accounts, "reportrecord", "report", "impactreport"));
        } catch (IOException | IllegalArgumentException ex) {
            throw new IllegalStateException("IDL de Tizora ausente o incompatible", ex);
        }
    }

    private JsonNode named(JsonNode nodes, String... names) {
        return nodes.get(index(nodes, names));
    }

    private int index(JsonNode nodes, String... names) {
        List<String> allowed = List.of(names);
        for (int i = 0; i < nodes.size(); i++) {
            String name = nodes.get(i).path("name").asText().replace("_", "").toLowerCase(java.util.Locale.ROOT);
            if (allowed.contains(name)) {
                return i;
            }
        }
        throw new IllegalArgumentException("Falta en el IDL: " + allowed);
    }

    private byte[] discriminator(JsonNode node) {
        JsonNode data = node.path("discriminator");
        if (!data.isArray() || data.size() != 8) {
            throw new IllegalArgumentException("Discriminador Anchor inválido");
        }
        byte[] result = new byte[8];
        for (int i = 0; i < result.length; i++) {
            int number = data.get(i).asInt(-1);
            if (number < 0 || number > 255) {
                throw new IllegalArgumentException("Discriminador Anchor inválido");
            }
            result[i] = (byte) number;
        }
        return result;
    }

    private void require(boolean valid) {
        if (!valid) {
            throw invalidProof();
        }
    }

    private ApiError invalidProof() {
        return error(HttpStatus.CONFLICT, "CHAIN_PROOF_INVALID", "La prueba Devnet no coincide con la rendición");
    }

    private ApiError notConfirmed() {
        return error(HttpStatus.SERVICE_UNAVAILABLE, "CHAIN_NOT_CONFIRMED", "Publicación todavía no confirmada");
    }

    private ApiError unavailable() {
        return error(HttpStatus.SERVICE_UNAVAILABLE, "RPC_UNAVAILABLE", "RPC de Devnet no disponible");
    }

    private record Contract(String programId, byte[] programKey, byte[] publishDiscriminator,
                            byte[] registryDiscriminator, byte[] reportDiscriminator,
                            int authorityIndex, int registryIndex, int reportIndex) {}
    record Proof(String programId, String pda) {}
}
