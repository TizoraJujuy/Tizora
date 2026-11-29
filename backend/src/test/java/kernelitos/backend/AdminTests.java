package kernelitos.backend;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
    "spring.datasource.url=${TEST_DB_URL:jdbc:h2:mem:admin;MODE=PostgreSQL}",
    "spring.datasource.username=${TEST_DB_USER:sa}",
    "spring.datasource.password=${TEST_DB_PASSWORD:}",
    "SOLANA_IDL_PATH="
})
@AutoConfigureMockMvc
class AdminTests extends AuthTestProperties {
    private static final String ROOT = "/api/v1/admin";
    private static final String CAMPAIGNS = "/api/v1/campaigns";
    private static final String JSON = "application/json";
    private static final String APPROVE = "{\"verificationStatus\":\"VERIFIED\"}";
    private static final String REJECT = "{\"verificationStatus\":\"REJECTED\"}";

    @Autowired MockMvc http;
    @Autowired ObjectMapper json;

    @Test
    void onlyAdminCanListAndDecideAndOnlyApprovedSchoolsCanCreateCampaigns() throws Exception {
        String admin = login("admin", ADMIN_PASSWORD);
        String approvedId = register("SCHOOL", "approve@example.test");
        String rejectedId = register("SCHOOL", "reject@example.test");
        register("DONOR", "donor-admin-test@example.test");
        String school = login("approve@example.test", SCHOOL_PASSWORD);
        String rejected = login("reject@example.test", SCHOOL_PASSWORD);
        String donor = login("donor-admin-test@example.test", SCHOOL_PASSWORD);
        String decision = ROOT + "/schools/" + approvedId + "/verification";

        for (String path : new String[]{ROOT + "/users", ROOT + "/schools", ROOT + "/stats"}) {
            http.perform(get(path)).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
            for (String forbidden : new String[]{school, donor}) {
                http.perform(get(path).header("Authorization", forbidden)).andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.code").value("FORBIDDEN"));
            }
        }
        http.perform(patch(decision).contentType(JSON).content(APPROVE)).andExpect(status().isUnauthorized());
        verify(decision, school, APPROVE, 403);
        verify(decision, donor, APPROVE, 403);

        var users = json.readTree(http.perform(get(ROOT + "/users").header("Authorization", admin))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        assertThat(users).anySatisfy(user -> {
            assertThat(user.required("email").asText()).isEqualTo("approve@example.test");
            assertThat(user.required("role").asText()).isEqualTo("SCHOOL");
            assertThat(user.required("schoolId").asText()).isEqualTo(approvedId);
        });
        for (JsonNode user : users) {
            assertThat(user.has("passwordHash")).isFalse();
            assertThat(user.has("password")).isFalse();
        }
        http.perform(get(ROOT + "/schools").header("Authorization", admin)).andExpect(status().isOk())
            .andExpect(jsonPath("$[?(@.verificationStatus == 'PENDING')]").value(org.hamcrest.Matchers.hasSize(2)));
        var before = stats(admin);
        assertThat(before.required("totalCreditedMinor").asLong()).isGreaterThanOrEqualTo(45_000);
        assertThat(before.required("currency").asText()).isEqualTo("USD");

        create(school, 403);
        assertThat(verify(decision, admin, APPROVE, 200).required("verificationStatus").asText()).isEqualTo("VERIFIED");
        verify(decision, admin, APPROVE, 200);
        assertThat(verify(decision, admin, REJECT, 409).required("code").asText()).isEqualTo("INVALID_STATE");
        verify(decision, admin, "{\"verificationStatus\":\"PENDING\"}", 400);
        String nonexistent = ROOT + "/schools/" + UUID.randomUUID() + "/verification";
        assertThat(verify(nonexistent, admin, APPROVE, 404).required("code").asText()).isEqualTo("SCHOOL_NOT_FOUND");
        verify(ROOT + "/schools/" + DemoSeed.SCHOOL_ID + "/verification", admin, REJECT, 409);

        String rejectPath = ROOT + "/schools/" + rejectedId + "/verification";
        assertThat(verify(rejectPath, admin, REJECT, 200).required("verificationStatus").asText()).isEqualTo("REJECTED");
        create(rejected, 403);
        create(school, 201);
        var after = stats(admin);
        assertThat(after.required("campaignsByStatus").required("OPEN").asLong())
            .isEqualTo(before.required("campaignsByStatus").required("OPEN").asLong() + 1);
        assertThat(after.required("totalCreditedMinor")).isEqualTo(before.required("totalCreditedMinor"));
    }

    private JsonNode stats(String token) throws Exception {
        return json.readTree(http.perform(get(ROOT + "/stats").header("Authorization", token))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private void create(String token, int expected) throws Exception {
        http.perform(post(CAMPAIGNS).header("Authorization", token).contentType(JSON)
            .content("{\"title\":\"Material para el aula\",\"goalMinor\":\"1000\"}"))
            .andExpect(status().is(expected));
    }

    private JsonNode verify(String path, String token, String body, int expected) throws Exception {
        return json.readTree(http.perform(patch(path).header("Authorization", token).contentType(JSON).content(body))
            .andExpect(status().is(expected)).andReturn().getResponse().getContentAsString());
    }

    private String register(String role, String email) throws Exception {
        String body = json.writeValueAsString(Map.of("role", role, "email", email, "name", "Persona de prueba",
            "password", SCHOOL_PASSWORD, "schoolName", "Escuela de prueba " + email, "region", "Jujuy"));
        return json.readTree(http.perform(post("/api/v1/auth/register").contentType(JSON).content(body))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).required("schoolId").asText();
    }

    private String login(String email, String password) throws Exception {
        String body = json.writeValueAsString(Map.of("email", email, "password", password));
        return "Bearer " + json.readTree(http.perform(post("/api/v1/auth/login").contentType(JSON).content(body))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).required("token").asText();
    }
}
