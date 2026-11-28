package kernelitos.backend;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.test.web.servlet.MockMvc;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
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
    "TIZORA_DEMO_ADMIN_PASSWORD=test-admin",
    "TIZORA_DEMO_SCHOOL_USERNAME=demo-school",
    "TIZORA_DEMO_SCHOOL_PASSWORD=test-school",
    "TIZORA_DEMO_CAMPAIGN_ID=22222222-2222-4222-8222-222222222222",
    "TIZORA_CORS_ALLOWED_ORIGIN=https://frontend.example",
    "DEMO_RECEIPT_REFS=DEMO-001",
    "SOLANA_IDL_PATH="
})
@AutoConfigureMockMvc
class DemoWorkflowTests {
    private static final String PATH = "/api/v1/campaigns/" + DemoSeed.CAMPAIGN_ID;
    private static final String ADMIN = basic("demo-admin:test-admin");
    private static final String SCHOOL = basic("demo-school:test-school");
    private static final String DONATION = """
        {"fiatCurrency":"USD","netUsdMinor":"5000","acceptedTotalMinor":"5350"}
        """;
    private static final String EXPENSE = """
        {"description":"30 libros","amountUsdMinor":"50000","receiptRef":"DEMO-001"}
        """;

    @Autowired MockMvc http;
    @Autowired TestRestTemplate liveHttp;
    @Autowired DemoSeed seed;
    @Autowired CampaignService campaigns;

    @Test
    void campaignMovesFromSeedToReportWithStableBytes() throws Exception {
        seed.run(null);
        assertThat(liveHttp.getForEntity("/api/v1/health", String.class).getBody()).isEqualTo("{\"status\":\"UP\"}");
        http.perform(options(PATH + "/expenses").header("Origin", "https://frontend.example")
            .header("Access-Control-Request-Method", "POST")
            .header("Access-Control-Request-Headers", "Authorization, Content-Type"))
            .andExpect(status().isOk())
            .andExpect(header().string("Access-Control-Allow-Origin", "https://frontend.example"));
        http.perform(get("/api/v1/campaigns")).andExpect(jsonPath("$.length()").value(1));
        http.perform(get(PATH)).andExpect(jsonPath("$.creditedMinor").value("45000"))
            .andExpect(jsonPath("$.status").value("OPEN"));
        http.perform(get("/api/v1/campaigns/00000000-0000-0000-0000-000000000000")).andExpect(status().isNotFound());
        http.perform(post(PATH + "/delivery").header("Authorization", SCHOOL)).andExpect(status().isConflict());
        http.perform(post(PATH + "/donations/quote").contentType("application/json").content(DONATION))
            .andExpect(jsonPath("$.platformFeeMinor").value("200"))
            .andExpect(jsonPath("$.processingFeeMinor").value("150")).andExpect(jsonPath("$.totalMinor").value("5350"));
        http.perform(post(PATH + "/donations/quote").contentType("application/json")
            .content(DONATION.replace("5000", "5001"))).andExpect(status().isConflict());

        var executor = Executors.newFixedThreadPool(2);
        try {
            var results = executor.invokeAll(List.<Callable<Integer>>of(() -> donate(DONATION), () -> donate(DONATION)));
            assertThat(List.of(results.get(0).get(), results.get(1).get())).containsExactlyInAnyOrder(200, 201);
        } finally {
            executor.shutdownNow();
        }
        assertThat(donate(DONATION.replace("5350", "5351"))).isEqualTo(409);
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
        assertThat(donate(DONATION)).isEqualTo(200);
    }

    private int donate(String payload) throws Exception {
        return http.perform(post(PATH + "/donations").header("Idempotency-Key", "demo-flow")
            .contentType("application/json").content(payload)).andReturn().getResponse().getStatus();
    }

    private static String basic(String credentials) {
        return "Basic " + Base64.getEncoder().encodeToString(credentials.getBytes(StandardCharsets.UTF_8));
    }
}
