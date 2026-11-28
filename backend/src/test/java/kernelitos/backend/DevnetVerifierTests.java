package kernelitos.backend;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.ByteBuffer;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import static kernelitos.backend.SolanaAddress.*;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class DevnetVerifierTests {
    @TempDir Path temp;

    @Test
    void confirmsOnlyMatchingPublication() throws Exception {
        var json = new ObjectMapper();
        var programId = "11111111111111111111111111111111";
        var idl = temp.resolve("tizora.json");
        Files.writeString(idl, """
            {"address":"11111111111111111111111111111111",
             "instructions":[{"name":"publish_report","discriminator":[1,2,3,4,5,6,7,8],
               "accounts":[{"name":"authority"},{"name":"registry"},{"name":"report"}]}],
             "accounts":[{"name":"Registry","discriminator":[1,1,1,1,1,1,1,1]},
                         {"name":"ReportRecord","discriminator":[2,2,2,2,2,2,2,2]}]}
            """);

        UUID id = UUID.fromString("1cafe660-5f30-4a6b-bcf7-e65c97edda76");
        byte[] key = sha256().digest(utf8(id.toString()));
        assertThat(HexFormat.of().formatHex(key))
            .isEqualTo("61990477fe50b2f455f4951796eb2c7a6e3be04fe8b3a6af9b8752a7cb8b0cc9");
        byte[] version = {1, 0, 0, 0};
        byte[] hash = sha256().digest(utf8("fixture"));
        byte[] program = decode(programId, 32);
        byte[] publisher = sha256().digest(utf8("publisher"));
        var registry = derive(program, utf8("registry"));
        var report = derive(program, utf8("report"), key, version);
        String signature = encode(sha256().digest(utf8("fixture-signature")));
        signature = "1".repeat(32) + signature;
        String authority = encode(publisher);
        var instruction = encode(ByteBuffer.allocate(76).put(new byte[]{1,2,3,4,5,6,7,8})
            .put(key).put(version).put(hash).array());
        var registryData = ByteBuffer.allocate(41).put(new byte[]{1,1,1,1,1,1,1,1})
            .put(publisher).put((byte) registry.bump()).array();
        var reportData = ByteBuffer.allocate(117).put(new byte[]{2,2,2,2,2,2,2,2})
            .put(key).put(version).put(hash).put(publisher).putLong(0).put((byte) report.bump()).array();

        var scenario = new AtomicReference<>("valid");
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            try (exchange) {
                JsonNode request = json.readTree(exchange.getRequestBody());
                if ("offline".equals(scenario.get())) {
                    exchange.sendResponseHeaders(503, -1);
                    return;
                }
                var response = switch (request.path("method").asText()) {
                    case "getGenesisHash" -> json.getNodeFactory().textNode("EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG");
                    case "getTransaction" -> {
                        if ("missing".equals(scenario.get())) {
                            yield json.nullNode();
                        }
                        var tx = json.createObjectNode();
                        var meta = tx.putObject("meta");
                        if ("failed".equals(scenario.get())) {
                            meta.put("err", "failed");
                        } else {
                            meta.putNull("err");
                        }
                        var transaction = tx.putObject("transaction");
                        transaction.putArray("signatures").add("1".repeat(32)
                            + encode(sha256().digest(utf8("fixture-signature"))));
                        var message = transaction.putObject("message");
                        message.putArray("accountKeys").addObject().put("pubkey", authority)
                            .put("signer", !"foreign".equals(scenario.get()));
                        message.putArray("instructions").addObject()
                            .put("programId", programId).put("data", instruction)
                            .putArray("accounts").add(authority).add(registry.address()).add(report.address());
                        yield tx;
                    }
                    case "getAccountInfo" -> {
                        boolean isRegistry = registry.address().equals(request.path("params").path(0).asText());
                        byte[] data = isRegistry ? registryData : reportData;
                        yield json.valueToTree(Map.of("value", Map.of("owner", programId, "executable", false,
                            "data", List.of(Base64.getEncoder().encodeToString(data), "base64"))));
                    }
                    default -> json.nullNode();
                };
                byte[] bytes = json.writeValueAsBytes(Map.of("result", response));
                exchange.sendResponseHeaders(200, bytes.length);
                exchange.getResponseBody().write(bytes);
            }
        });
        server.start();
        try {
            var verifier = new DevnetVerifier(json, URI.create("http://127.0.0.1:" + server.getAddress().getPort()),
                idl.toString(), programId);
            String hashHex = HexFormat.of().formatHex(hash);
            assertThat(verifier.verify(id, 1, hashHex, signature).pda()).isEqualTo(report.address());
            assertRejection(verifier, id, "00".repeat(32), signature, "CHAIN_PROOF_INVALID");
            for (var entry : Map.of("foreign", "CHAIN_PROOF_INVALID", "failed", "CHAIN_PROOF_INVALID",
                "missing", "CHAIN_NOT_CONFIRMED", "offline", "RPC_UNAVAILABLE").entrySet()) {
                scenario.set(entry.getKey());
                assertRejection(verifier, id, hashHex, signature, entry.getValue());
            }
        } finally {
            server.stop(0);
        }
    }

    private void assertRejection(DevnetVerifier verifier, UUID id, String hash, String signature, String code) {
        assertThatThrownBy(() -> verifier.verify(id, 1, hash, signature)).isInstanceOfSatisfying(ApiError.class,
            error -> assertThat(error.code).isEqualTo(code));
    }
}
