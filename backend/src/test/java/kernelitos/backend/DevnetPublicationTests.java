package kernelitos.backend;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpStatus.CONFLICT;
import static org.springframework.http.HttpStatus.NOT_FOUND;
import static org.springframework.http.HttpStatus.OK;

@EnabledIfEnvironmentVariable(named = "TIZORA_DEVNET_CLIENT_DIR", matches = ".+")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "spring.datasource.url=${TEST_DB_URL:jdbc:h2:mem:devnet;MODE=PostgreSQL}",
    "spring.datasource.username=${TEST_DB_USER:sa}",
    "spring.datasource.password=${TEST_DB_PASSWORD:}",
    "TIZORA_DEMO_ADMIN_USERNAME=admin",
    "TIZORA_DEMO_CAMPAIGN_ID=22222222-2222-4222-8222-222222222222",
    "TIZORA_PROGRAM_ID="
})
class DevnetPublicationTests extends AuthTestProperties {
    private static final String DEPLOY_SIGNATURE =
        "4kQVEzDjXtnR15LC4d646aqb94kVsoBWKfR3XZxchWAHsutBTFU7KN3uji8sKEndHwniZF6mbHJS5WgQq3Tc3bgg";

    @Autowired EntityManager entities;
    @Autowired TransactionTemplate transaction;
    @Autowired TestRestTemplate http;
    @Autowired ObjectMapper json;
    private UUID importedCampaign;

    @DynamicPropertySource
    static void configure(DynamicPropertyRegistry registry) {
        registry.add("SOLANA_IDL_PATH", () -> clientDir().resolve("idl/tizora_program.json").toString());
    }

    @Test
    void confirmsFixtureOnDevnetAndServesExactlyThePublishedBytes() throws Exception {
        Path fixtures = clientDir().resolve("fixtures");
        byte[] document = Files.readAllBytes(fixtures.resolve("devnet-report-v1.json"));
        JsonNode proof = json.readTree(fixtures.resolve("devnet-report-v1.proof.json").toFile());
        UUID id = UUID.fromString(proof.required("campaignId").asText());
        String hash = HexFormat.of().formatHex(SolanaAddress.sha256().digest(document));
        assertThat(hash).isEqualTo(proof.required("hashHex").asText());
        JsonNode snapshot = json.readTree(document);

        // Import the frozen bytes signed on Devnet. Regenerating the JSON would change the proof.
        transaction.executeWithoutResult(status -> {
            School school = entities.find(School.class, DemoSeed.SCHOOL_ID);
            Campaign campaign = new Campaign(id, school);
            campaign.status = Campaign.Status.DELIVERED;
            campaign.deliveryConfirmedAt = Instant.parse(snapshot.required("deliveryConfirmedAt").asText());
            entities.persist(campaign);
            entities.persist(new Donation(campaign, snapshot.required("creditedMinor").asLong(), 0, 0, "seed"));
            entities.persist(new ImpactReport(campaign, document, hash));
        });
        importedCampaign = id;

        String campaignPath = "/api/v1/campaigns/" + id;
        String reportPath = campaignPath + "/reports/1";
        String token = http.postForObject("/api/v1/auth/login",
            Map.of("email", "admin", "password", ADMIN_PASSWORD), JsonNode.class).required("token").asText();
        var admin = new TestRestTemplate();
        var client = admin.getRestTemplate();
        client.setUriTemplateHandler(http.getRestTemplate().getUriTemplateHandler());
        client.getInterceptors().add((request, body, execution) -> {
            request.getHeaders().setBearerAuth(token);
            return execution.execute(request, body);
        });
        assertThat(http.getForEntity(reportPath + "/document", byte[].class).getStatusCode()).isEqualTo(NOT_FOUND);
        assertThat(admin.postForEntity(reportPath + "/confirm", Map.of("signature", DEPLOY_SIGNATURE), JsonNode.class)
            .getStatusCode()).isEqualTo(CONFLICT);
        assertThat(admin.getForObject(reportPath, JsonNode.class).required("status").asText()).isEqualTo("PENDING_CHAIN");

        String signature = proof.required("signature").asText();
        ResponseEntity<JsonNode> confirmed = admin.postForEntity(reportPath + "/confirm",
            Map.of("signature", signature), JsonNode.class);
        assertThat(confirmed.getStatusCode()).isEqualTo(OK);
        JsonNode metadata = confirmed.getBody();
        assertThat(metadata.required("status").asText()).isEqualTo("PUBLISHED");
        for (String field : new String[]{"programId", "pda", "signature", "hashHex"}) {
            assertThat(metadata.required(field)).isEqualTo(proof.required(field));
        }
        assertThat(http.getForObject(reportPath, JsonNode.class)).isEqualTo(metadata);
        assertThat(http.getForObject(campaignPath, JsonNode.class).required("status").asText()).isEqualTo("REPORTED");
        assertThat(http.getForObject(reportPath + "/document", byte[].class)).isEqualTo(document);
        assertThat(admin.postForObject(reportPath + "/confirm", Map.of("signature", signature), JsonNode.class))
            .isEqualTo(metadata);
    }

    @AfterEach
    void removeImportedFixture() {
        if (importedCampaign != null) {
            transaction.executeWithoutResult(status -> {
                entities.createQuery("delete from ImpactReport r where r.campaign.id = :id")
                    .setParameter("id", importedCampaign).executeUpdate();
                entities.createQuery("delete from Donation d where d.campaign.id = :id")
                    .setParameter("id", importedCampaign).executeUpdate();
                entities.remove(entities.find(Campaign.class, importedCampaign));
            });
        }
    }

    private static Path clientDir() {
        return Path.of(System.getenv("TIZORA_DEVNET_CLIENT_DIR"));
    }
}
