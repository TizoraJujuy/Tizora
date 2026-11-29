package kernelitos.backend;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
    "spring.datasource.url=${TEST_DB_URL:jdbc:h2:mem:waitlist;MODE=PostgreSQL}",
    "spring.datasource.username=${TEST_DB_USER:sa}",
    "spring.datasource.password=${TEST_DB_PASSWORD:}",
    "TIZORA_DEMO_SCHOOL_USERNAME=school",
    "SOLANA_IDL_PATH="
})
@AutoConfigureMockMvc
class WaitlistTests extends AuthTestProperties {
    private static final String JSON = "application/json";
    private static final String CAMPAIGNS = "/api/v1/campaigns";
    private static final String WAITLIST = "/api/v1/donations/waitlist";
    private static final String MINE = "/api/v1/me/donations";
    private static final String WAITING_MESSAGE = "aporte registrado, en espera de una nueva campaña";

    @Autowired MockMvc http;
    @Autowired ObjectMapper json;

    @Test
    void creditsOnlyAuthenticatedDonorsAndAssignsWholeContributionsInOrder() throws Exception {
        String school = token("school");
        String firstDonor = donor("wait-first@example.test");
        String secondDonor = donor("wait-second@example.test");

        http.perform(get(MINE)).andExpect(status().isUnauthorized());
        http.perform(get(MINE).header("Authorization", school)).andExpect(status().isForbidden());
        http.perform(post(WAITLIST).header("Idempotency-Key", "first").contentType(JSON)
            .content(payload("600", true))).andExpect(status().isUnauthorized());
        submit(school, "first", "600", true, 403);
        assertThat(submit(firstDonor, "first", "600", true, 409).required("code").asText())
            .isEqualTo("WAITLIST_UNAVAILABLE");
        http.perform(get(CAMPAIGNS + "/availability")).andExpect(status().isOk())
            .andExpect(jsonPath("$.allFunded").value(false));

        for (JsonNode campaign : response(http.perform(get(CAMPAIGNS)).andReturn().getResponse().getContentAsString())) {
            if (!campaign.required("status").asText().equals("OPEN")) {
                continue;
            }
            long remaining = campaign.required("goalMinor").asLong() - campaign.required("creditedMinor").asLong();
            String path = CAMPAIGNS + "/" + campaign.required("id").asText() + "/donations";
            String quoteInput = json.writeValueAsString(Map.of("netUsdMinor", Long.toString(remaining), "fiatCurrency", "USD"));
            var quote = response(http.perform(post(path + "/quote").contentType(JSON).content(quoteInput))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
            String donation = json.writeValueAsString(Map.of("netUsdMinor", Long.toString(remaining),
                "fiatCurrency", "USD", "acceptedTotalMinor", quote.required("totalMinor").asText()));
            http.perform(post(path).contentType(JSON).content(donation).header("Authorization", school)
                .header("Idempotency-Key", "fund-all")).andExpect(status().isForbidden());
            http.perform(post(path).contentType(JSON).content(donation).header("Authorization", firstDonor)
                .header("Idempotency-Key", "fund-all")).andExpect(status().isCreated());
            http.perform(post(path).contentType(JSON).content(donation).header("Authorization", secondDonor)
                .header("Idempotency-Key", "fund-all")).andExpect(status().isConflict());
        }
        http.perform(get(CAMPAIGNS + "/availability")).andExpect(content().json("""
            {"openCampaigns":0,"allFunded":true}
            """));
        assertThat(submit(secondDonor, "decline", "600", false, 200).required("status").asText())
            .isEqualTo("DECLINED");
        http.perform(get(MINE).header("Authorization", secondDonor)).andExpect(jsonPath("$.length()").value(0));
        var first = submit(firstDonor, "first", "600", true, 201);
        assertThat(first.required("message").asText()).isEqualTo(WAITING_MESSAGE);
        assertThat(submit(firstDonor, "first", "600", true, 200)).isEqualTo(first);
        assertThat(submit(firstDonor, "first", "599", true, 409).required("code").asText())
            .isEqualTo("IDEMPOTENCY_CONFLICT");
        submit(secondDonor, "second", "500", true, 201);
        submit(secondDonor, "third", "200", true, 201);

        http.perform(get(MINE).header("Authorization", secondDonor))
            .andExpect(jsonPath("$[0].status").value("WAITING"))
            .andExpect(jsonPath("$[0].campaignId").isEmpty())
            .andExpect(jsonPath("$.length()").value(2));
        createCampaign(school, "800", "600", "OPEN");
        assertThat(submit(firstDonor, "first", "600", true, 200).required("status").asText())
            .isEqualTo("ASSIGNED");
        http.perform(get(MINE).header("Authorization", secondDonor))
            .andExpect(jsonPath("$[?(@.status == 'WAITING')]").value(org.hamcrest.Matchers.hasSize(2)));
        String assignedId = createCampaign(school, "700", "700", "FUNDED");
        http.perform(get(MINE).header("Authorization", secondDonor))
            .andExpect(jsonPath("$[0].campaignId").value(assignedId))
            .andExpect(jsonPath("$[1].campaignId").value(assignedId))
            .andExpect(jsonPath("$[?(@.status == 'ASSIGNED')]").value(org.hamcrest.Matchers.hasSize(2)))
            .andExpect(jsonPath("$.length()").value(2));
        http.perform(get(MINE).header("Authorization", firstDonor))
            .andExpect(jsonPath("$[?(@.status == 'CREDITED_DEMO')]").isNotEmpty());
    }

    private String createCampaign(String school, String goal, String credit, String state) throws Exception {
        String body = json.writeValueAsString(Map.of("title", "Material para el aula", "goalMinor", goal));
        return response(http.perform(post(CAMPAIGNS).header("Authorization", school).contentType(JSON).content(body))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.creditedMinor").value(credit))
            .andExpect(jsonPath("$.status").value(state)).andReturn().getResponse().getContentAsString())
            .required("id").asText();
    }

    private JsonNode submit(String token, String key, String amount, boolean accept, int status) throws Exception {
        return response(http.perform(post(WAITLIST).header("Authorization", token).header("Idempotency-Key", key)
            .contentType(JSON).content(payload(amount, accept))).andExpect(status().is(status))
            .andReturn().getResponse().getContentAsString());
    }

    private String payload(String amount, boolean accept) throws Exception {
        return json.writeValueAsString(Map.of("netUsdMinor", amount, "fiatCurrency", "USD", "accept", accept));
    }

    private String donor(String email) throws Exception {
        String body = json.writeValueAsString(Map.of("role", "DONOR", "email", email, "name", "Donante de prueba",
            "password", SCHOOL_PASSWORD));
        http.perform(post("/api/v1/auth/register").contentType(JSON).content(body)).andExpect(status().isCreated());
        return token(email);
    }

    private String token(String email) throws Exception {
        String body = json.writeValueAsString(Map.of("email", email, "password", SCHOOL_PASSWORD));
        return "Bearer " + response(http.perform(post("/api/v1/auth/login").contentType(JSON).content(body))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).required("token").asText();
    }

    private JsonNode response(String body) throws Exception {
        return json.readTree(body);
    }
}
