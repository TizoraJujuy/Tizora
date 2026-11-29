package kernelitos.backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
    "spring.datasource.url=${TEST_DB_URL:jdbc:h2:mem:management;MODE=PostgreSQL}",
    "spring.datasource.username=${TEST_DB_USER:sa}",
    "spring.datasource.password=${TEST_DB_PASSWORD:}",
    "SOLANA_IDL_PATH="
})
@AutoConfigureMockMvc
class CampaignManagementTests extends AuthTestProperties {
    private static final String CAMPAIGNS = "/api/v1/campaigns";
    private static final String SCHOOLS = "/api/v1/schools";
    private static final String JSON = "application/json";

    @Autowired MockMvc http;
    @Autowired ObjectMapper json;

    @Test
    void verifiesOwnershipSearchAndStateRestrictions() throws Exception {
        String owner = token("school", SCHOOL_PASSWORD);
        String admin = token("admin", ADMIN_PASSWORD);
        register("SCHOOL", "pending@example.test");
        register("DONOR", "donor@example.test");
        String pending = token("pending@example.test", SCHOOL_PASSWORD);
        String donor = token("donor@example.test", SCHOOL_PASSWORD);
        String campaign = """
            {"title":"Útiles para segundo","description":"Papel para matemática","goalMinor":"1000"}
            """;

        http.perform(get(SCHOOLS)).andExpect(status().isUnauthorized());
        http.perform(get(SCHOOLS).header("Authorization", donor)).andExpect(status().isForbidden());
        http.perform(get(SCHOOLS).header("Authorization", owner)).andExpect(status().isOk())
            .andExpect(jsonPath("$[?(@.verificationStatus == 'VERIFIED_DEMO')]").value(org.hamcrest.Matchers.hasSize(3)));
        http.perform(get(SCHOOLS).header("Authorization", admin)).andExpect(status().isOk());
        http.perform(post(CAMPAIGNS).contentType(JSON).content(campaign)).andExpect(status().isUnauthorized());
        for (String forbidden : new String[]{admin, pending, donor}) {
            http.perform(post(CAMPAIGNS).header("Authorization", forbidden).contentType(JSON).content(campaign))
                .andExpect(status().isForbidden());
        }

        String id = json.readTree(http.perform(post(CAMPAIGNS).header("Authorization", owner)
                .contentType(JSON).content(campaign)).andExpect(status().isCreated())
            .andExpect(jsonPath("$.creditedMinor").value("0"))
            .andExpect(jsonPath("$.school.id").value(DemoSeed.SCHOOL_ID.toString()))
            .andExpect(jsonPath("$.timeline[0].type").value("OPENED"))
            .andReturn().getResponse().getContentAsString()).required("id").asText();
        String path = CAMPAIGNS + "/" + id;

        http.perform(get(CAMPAIGNS).param("q", "UTILES\tmatemática rural").param("status", "OPEN"))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(id))
            .andExpect(jsonPath("$.length()").value(1));
        http.perform(get(CAMPAIGNS).param("q", "útiles inexistente")).andExpect(jsonPath("$.length()").value(0));
        http.perform(get(CAMPAIGNS).param("status", "FUNDED")).andExpect(jsonPath("$.length()").value(1));
        http.perform(get(CAMPAIGNS)).andExpect(jsonPath("$.length()").value(11));

        String changes = """
            {"title":"Material para el aula","description":"","goalMinor":"2000"}
            """;
        http.perform(patch(path).contentType(JSON).content(changes)).andExpect(status().isUnauthorized());
        http.perform(patch(path).header("Authorization", pending).contentType(JSON).content(changes))
            .andExpect(status().isForbidden());
        http.perform(patch(path).header("Authorization", owner).contentType(JSON).content(changes))
            .andExpect(status().isOk()).andExpect(jsonPath("$.goalMinor").value("2000"))
            .andExpect(jsonPath("$.description").isEmpty());
        http.perform(delete(path).header("Authorization", pending)).andExpect(status().isForbidden());

        http.perform(post(path + "/donations").header("Authorization", donor).header("Idempotency-Key", "partial")
            .contentType(JSON).content("""
                {"netUsdMinor":"500","fiatCurrency":"USD","acceptedTotalMinor":"670"}
                """)).andExpect(status().isCreated());
        http.perform(patch(path).header("Authorization", owner).contentType(JSON).content("""
                {"goalMinor":"2500"}
                """)).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("INVALID_STATE"));
        http.perform(delete(path).header("Authorization", owner)).andExpect(status().isConflict());
        http.perform(delete(CAMPAIGNS + "/" + DemoSeed.CAMPAIGN_ID).header("Authorization", admin))
            .andExpect(status().isConflict());

        String emptyId = json.readTree(http.perform(post(CAMPAIGNS).header("Authorization", owner)
            .contentType(JSON).content(campaign)).andExpect(status().isCreated())
            .andReturn().getResponse().getContentAsString()).required("id").asText();
        http.perform(delete(CAMPAIGNS + "/" + emptyId).header("Authorization", admin))
            .andExpect(status().isNoContent());
        http.perform(get(CAMPAIGNS + "/" + emptyId)).andExpect(status().isNotFound());
    }

    private void register(String role, String email) throws Exception {
        String body = json.writeValueAsString(Map.of("role", role, "email", email, "name", "Persona de prueba",
            "password", SCHOOL_PASSWORD, "schoolName", "Escuela pendiente", "region", "Jujuy"));
        http.perform(post("/api/v1/auth/register").contentType(JSON).content(body)).andExpect(status().isCreated());
    }

    private String token(String email, String password) throws Exception {
        String body = json.writeValueAsString(Map.of("email", email, "password", password));
        var response = http.perform(post("/api/v1/auth/login").contentType(JSON).content(body))
            .andExpect(status().isOk()).andReturn().getResponse();
        return "Bearer " + json.readTree(response.getContentAsString()).required("token").asText();
    }
}
