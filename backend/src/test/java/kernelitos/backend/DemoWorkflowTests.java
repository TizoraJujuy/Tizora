package kernelitos.backend;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.test.web.servlet.MockMvc;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "spring.datasource.url=${TEST_DB_URL:jdbc:h2:mem:tizora;MODE=PostgreSQL}",
    "spring.datasource.username=${TEST_DB_USER:sa}",
    "spring.datasource.password=${TEST_DB_PASSWORD:}",
    "TIZORA_DEMO_ADMIN_USERNAME=demo-admin",
    "TIZORA_DEMO_SCHOOL1_USERNAME=demo-school",
    "TIZORA_DEMO_CAMPAIGN_ID=22222222-2222-4222-8222-222222222222",
    "TIZORA_CORS_ALLOWED_ORIGIN=https://frontend.example",
    "DEMO_RECEIPT_REFS=DEMO-001",
    "SOLANA_IDL_PATH="
})
@AutoConfigureMockMvc
class DemoWorkflowTests extends AuthTestProperties {
    private static final String PATH = "/api/v1/campaigns/" + DemoSeed.CAMPAIGN_ID;
    private String ADMIN;
    private String SCHOOL;
    private static final String DONATION = """
        {"fiatCurrency":"USD","netUsdMinor":"5000","acceptedTotalMinor":"5350"}
        """;
    private static final String EXPENSE = """
        {"description":"30 libros","amountUsdMinor":"50000","receiptRef":"DEMO-001"}
        """;

    @Autowired com.fasterxml.jackson.databind.ObjectMapper json;
    @Autowired MockMvc http;
    @Autowired TestRestTemplate liveHttp;
    @Autowired DemoSeed seed;
    @Autowired CampaignService campaigns;

    @Test
    void campaignMovesFromSeedToReportWithStableBytes() throws Exception {
        seed.run(null);
        ADMIN = login("demo-admin", ADMIN_PASSWORD);
        SCHOOL = login("demo-school", SCHOOL_PASSWORD);
        assertThat(liveHttp.getForEntity("/api/v1/health", String.class).getBody()).isEqualTo("{\"status\":\"UP\"}");
        http.perform(options(PATH + "/expenses").header("Origin", "https://frontend.example")
            .header("Access-Control-Request-Method", "POST")
            .header("Access-Control-Request-Headers", "Authorization, Content-Type"))
            .andExpect(status().isOk())
            .andExpect(header().string("Access-Control-Allow-Origin", "https://frontend.example"));
        http.perform(get("/api/v1/campaigns")).andExpect(jsonPath("$.length()").value(10));
        http.perform(get(PATH)).andExpect(jsonPath("$.creditedMinor").value("45000"))
            .andExpect(jsonPath("$.status").value("OPEN"));
        http.perform(get("/api/v1/campaigns/00000000-0000-0000-0000-000000000000")).andExpect(status().isNotFound());
        http.perform(get("/api/v1/auth/me")).andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.requestId").isNotEmpty());
        http.perform(get("/api/v1/auth/me").header("Authorization", SCHOOL)).andExpect(status().isOk())
            .andExpect(jsonPath("$.role").value("SCHOOL"))
            .andExpect(jsonPath("$.schoolId").value(DemoSeed.SCHOOL_ID.toString()));
        http.perform(post(PATH + "/donations").contentType("application/json").content(DONATION))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.code").value("INVALID_KEY"));
        http.perform(post(PATH + "/donations").header("Authorization", SCHOOL).header("Idempotency-Key", "school-key")
            .contentType("application/json").content(DONATION)).andExpect(status().isForbidden());
        var registration = java.util.Map.of("role", "SCHOOL", "email", "other@example.test",
            "name", "Otra escuela", "schoolName", "Escuela de prueba", "region", "Jujuy",
            "password", SCHOOL_PASSWORD);
        http.perform(post("/api/v1/auth/register").contentType("application/json")
            .content(json.writeValueAsString(registration))).andExpect(status().isCreated());
        http.perform(post("/api/v1/auth/register").contentType("application/json")
            .content(json.writeValueAsString(registration))).andExpect(status().isConflict());
        var donorRegistration = new java.util.HashMap<>(registration);
        donorRegistration.put("role", "ADMIN");
        donorRegistration.put("email", "donor@example.test");
        http.perform(post("/api/v1/auth/register").contentType("application/json")
            .content(json.writeValueAsString(donorRegistration))).andExpect(status().isForbidden());
        donorRegistration.put("role", "DONOR");
        http.perform(post("/api/v1/auth/register").contentType("application/json")
            .content(json.writeValueAsString(donorRegistration))).andExpect(status().isCreated())
            .andExpect(jsonPath("$.role").value("DONOR"))
            .andExpect(jsonPath("$.schoolId").isEmpty());
        String donor = login("DONOR@example.test", SCHOOL_PASSWORD);
        http.perform(post(PATH + "/expenses").header("Authorization", donor).contentType("application/json")
            .content(EXPENSE)).andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("FORBIDDEN"));
        http.perform(post(PATH + "/delivery")).andExpect(status().isUnauthorized());
        http.perform(get("/api/v1/auth/me").header("Authorization", "Bearer invalid"))
            .andExpect(status().isUnauthorized());
        String other = login("other@example.test", SCHOOL_PASSWORD);
        http.perform(post(PATH + "/delivery").header("Authorization", other)).andExpect(status().isForbidden());
        http.perform(post(PATH + "/delivery").header("Authorization", SCHOOL)).andExpect(status().isConflict());
        http.perform(post(PATH + "/donations/quote").contentType("application/json").content(DONATION))
            .andExpect(jsonPath("$.platformFeeMinor").value("200"))
            .andExpect(jsonPath("$.processingFeeMinor").value("150")).andExpect(jsonPath("$.totalMinor").value("5350"));
        http.perform(post(PATH + "/donations/quote").contentType("application/json")
            .content(DONATION.replace("5000", "5001"))).andExpect(status().isConflict());

        var executor = Executors.newFixedThreadPool(2);
        try {
            var results = executor.invokeAll(List.<Callable<Integer>>of(() -> donate(DONATION, donor), () -> donate(DONATION, donor)));
            assertThat(List.of(results.get(0).get(), results.get(1).get())).containsExactlyInAnyOrder(200, 201);
        } finally {
            executor.shutdownNow();
        }
        assertThat(donate(DONATION.replace("5350", "5351"), donor)).isEqualTo(409);
        seed.run(null);
        http.perform(get(PATH)).andExpect(jsonPath("$.creditedMinor").value("50000"))
            .andExpect(jsonPath("$.status").value("FUNDED"));
        http.perform(post(PATH + "/expenses").header("Authorization", SCHOOL).contentType("application/json")
            .content(EXPENSE)).andExpect(status().isForbidden());
        http.perform(post(PATH + "/expenses").header("Authorization", ADMIN).contentType("application/json")
            .content(EXPENSE.replace("50000", "50001"))).andExpect(status().isConflict());
        http.perform(post(PATH + "/expenses").header("Authorization", ADMIN).contentType("application/json")
            .content(EXPENSE)).andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("PURCHASED"));
        http.perform(post(PATH + "/delivery").header("Authorization", ADMIN)).andExpect(status().isForbidden());
        http.perform(post(PATH + "/delivery").header("Authorization", SCHOOL))
            .andExpect(jsonPath("$.status").value("DELIVERED"));
        http.perform(post(PATH + "/reports").header("Authorization", ADMIN)
            .header("Origin", "https://untrusted.invalid")).andExpect(status().isForbidden());
        String metadata = http.perform(post(PATH + "/reports").header("Authorization", ADMIN))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("PENDING_CHAIN"))
            .andReturn().getResponse().getContentAsString();
        http.perform(post(PATH + "/reports").header("Authorization", ADMIN))
            .andExpect(status().isOk()).andExpect(content().json(metadata));
        String document = PATH + "/reports/1/document";
        http.perform(get(document)).andExpect(status().isNotFound());
        byte[] bytes = http.perform(get(document).header("Authorization", ADMIN)).andExpect(status().isOk())
            .andReturn().getResponse().getContentAsByteArray();
        assertThat(metadata).contains(HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes)));
        assertThat(bytes).isEqualTo(campaigns.report(DemoSeed.CAMPAIGN_ID, 1, true).documentBytes);
        http.perform(post(PATH + "/reports/1/confirm").header("Authorization", ADMIN).contentType("application/json")
            .content("{\"signature\":\"" + "1".repeat(64) + "\"}")).andExpect(status().isServiceUnavailable());
        http.perform(get(PATH + "/reports/1").header("Authorization", ADMIN))
            .andExpect(jsonPath("$.status").value("PENDING_CHAIN"));
        assertThat(donate(DONATION, donor)).isEqualTo(200);
    }

    @Test
    void anonymousDonationSucceedsWithoutAuthentication() throws Exception {
        seed.run(null);
        String campaignPath = "/api/v1/campaigns/22222222-2222-4222-8222-222222222231";
        String anonymousPayload = """
            {"fiatCurrency":"USD","netUsdMinor":"1000","acceptedTotalMinor":"1190"}
            """;
        http.perform(post(campaignPath + "/donations").header("Idempotency-Key", "anon-demo-key")
            .contentType("application/json").content(anonymousPayload))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.status").value("CREDITED_DEMO"))
            .andExpect(jsonPath("$.creditedMinor").value("8000"))
            .andExpect(jsonPath("$.campaignStatus").value("OPEN"));

        http.perform(post(campaignPath + "/donations").header("Idempotency-Key", "anon-demo-key")
            .contentType("application/json").content(anonymousPayload))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("CREDITED_DEMO"));
    }

    @Test
    void donorRankingExcludesAnonymousAndOrdersByHighestAmount() throws Exception {
        seed.run(null);
        String campaignPath = "/api/v1/campaigns/22222222-2222-4222-8222-222222222232";
        http.perform(post("/api/v1/auth/register").contentType("application/json").content(json.writeValueAsString(
            java.util.Map.of("role", "DONOR", "email", "ana-rank@example.test", "name", "Ana", "password", SCHOOL_PASSWORD))))
            .andExpect(status().isCreated());
        http.perform(post("/api/v1/auth/register").contentType("application/json").content(json.writeValueAsString(
            java.util.Map.of("role", "DONOR", "email", "beto-rank@example.test", "name", "Beto", "password", SCHOOL_PASSWORD))))
            .andExpect(status().isCreated());
        String ana = login("ana-rank@example.test", SCHOOL_PASSWORD);
        String beto = login("beto-rank@example.test", SCHOOL_PASSWORD);

        // Anonymous donation (2000 net -> 80 + 150 = 2230 total)
        http.perform(post(campaignPath + "/donations").header("Idempotency-Key", "rank-anon")
            .contentType("application/json")
            .content("{\"fiatCurrency\":\"USD\",\"netUsdMinor\":\"2000\",\"acceptedTotalMinor\":\"2230\"}"))
            .andExpect(status().isCreated());
        // Ana donates 1000 net -> 1190 total
        http.perform(post(campaignPath + "/donations").header("Authorization", ana).header("Idempotency-Key", "rank-ana")
            .contentType("application/json")
            .content("{\"fiatCurrency\":\"USD\",\"netUsdMinor\":\"1000\",\"acceptedTotalMinor\":\"1190\"}"))
            .andExpect(status().isCreated());
        // Beto donates 3000 net -> 120 + 150 = 3270 total
        http.perform(post(campaignPath + "/donations").header("Authorization", beto).header("Idempotency-Key", "rank-beto")
            .contentType("application/json")
            .content("{\"fiatCurrency\":\"USD\",\"netUsdMinor\":\"3000\",\"acceptedTotalMinor\":\"3270\"}"))
            .andExpect(status().isCreated());

        http.perform(get(campaignPath))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.donorRanking.length()").value(2))
            .andExpect(jsonPath("$.donorRanking[0].rank").value(1))
            .andExpect(jsonPath("$.donorRanking[0].donorName").value("Beto"))
            .andExpect(jsonPath("$.donorRanking[0].totalMinor").value("3000"))
            .andExpect(jsonPath("$.donorRanking[0].donatedAt").isNotEmpty())
            .andExpect(jsonPath("$.donorRanking[1].rank").value(2))
            .andExpect(jsonPath("$.donorRanking[1].donorName").value("Ana"))
            .andExpect(jsonPath("$.donorRanking[1].totalMinor").value("1000"));
    }

    private int donate(String payload, String donor) throws Exception {
        return http.perform(post(PATH + "/donations").header("Idempotency-Key", "demo-flow").header("Authorization", donor)
            .contentType("application/json").content(payload)).andReturn().getResponse().getStatus();
    }

    private String login(String email, String password) throws Exception {
        String body = json.writeValueAsString(java.util.Map.of("email", email, "password", password));
        var response = http.perform(post("/api/v1/auth/login").contentType("application/json").content(body))
            .andExpect(status().isOk()).andReturn().getResponse();
        return "Bearer " + json.readTree(response.getContentAsString()).required("token").asText();
    }
}
