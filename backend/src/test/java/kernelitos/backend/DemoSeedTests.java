package kernelitos.backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
    "spring.datasource.url=${TEST_DB_URL:jdbc:h2:mem:demoseed;MODE=PostgreSQL}",
    "spring.datasource.username=${TEST_DB_USER:sa}",
    "spring.datasource.password=${TEST_DB_PASSWORD:}",
    "TIZORA_DEMO_CAMPAIGN_ID=22222222-2222-4222-8222-222222222222",
    "SOLANA_IDL_PATH="
})
@AutoConfigureMockMvc
class DemoSeedTests extends AuthTestProperties {
    @Autowired MockMvc http;
    @Autowired ObjectMapper json;
    @Autowired DemoSeed seed;

    @DynamicPropertySource
    static void schools(DynamicPropertyRegistry registry) {
        for (int number = 1; number <= 3; number++) {
            String prefix = "TIZORA_DEMO_SCHOOL" + number;
            String email = email(number);
            registry.add(prefix + "_USERNAME", () -> email);
            registry.add(prefix + "_PASSWORD", () -> SCHOOL_PASSWORD);
        }
    }

    @Test
    void seedsDistinctCampaignsAndAccountsWithoutDuplicatingThem() throws Exception {
        String path = "/api/v1/campaigns";
        var before = json.readTree(http.perform(get(path)).andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(10))
            .andExpect(jsonPath("$[?(@.school.region == 'Jujuy')]").value(org.hamcrest.Matchers.hasSize(4)))
            .andExpect(jsonPath("$[?(@.school.region == 'Salta')]").value(org.hamcrest.Matchers.hasSize(3)))
            .andExpect(jsonPath("$[?(@.school.region == 'Tucumán')]").value(org.hamcrest.Matchers.hasSize(3)))
            .andReturn().getResponse().getContentAsString());

        http.perform(get(path + "/" + DemoSeed.CAMPAIGN_ID)).andExpect(jsonPath("$.creditedMinor").value("45000"))
            .andExpect(jsonPath("$.school.id").value(DemoSeed.SCHOOL_ID.toString()));
        var funded = json.readTree(http.perform(get(path).param("status", "FUNDED"))
            .andExpect(jsonPath("$.length()").value(1))
            .andReturn().getResponse().getContentAsString()).get(0);
        assertThat(funded.required("creditedMinor").asText()).isEqualTo(funded.required("goalMinor").asText());
        http.perform(get(path + "/" + funded.required("id").asText()))
            .andExpect(jsonPath("$.timeline[0].type").value("OPENED"))
            .andExpect(jsonPath("$.timeline[1].type").value("FUNDED"));

        seed.run(null);
        assertThat(json.readTree(http.perform(get(path)).andReturn().getResponse().getContentAsString()))
            .isEqualTo(before);
        for (int number = 1; number <= 3; number++) {
            String body = json.writeValueAsString(Map.of("email", email(number), "password", SCHOOL_PASSWORD));
            String expectedId = "11111111-1111-4111-8111-11111111111" + number;
            http.perform(post("/api/v1/auth/login").contentType("application/json").content(body))
                .andExpect(status().isOk()).andExpect(jsonPath("$.user.role").value("SCHOOL"))
                .andExpect(jsonPath("$.user.schoolId").value(expectedId));
        }
        String adminBody = json.writeValueAsString(Map.of("email", "admin", "password", ADMIN_PASSWORD));
        http.perform(post("/api/v1/auth/login").contentType("application/json").content(adminBody))
            .andExpect(status().isOk()).andExpect(jsonPath("$.user.role").value("ADMIN"));
        String donorBody = json.writeValueAsString(Map.of("email", "donor", "password", "donor1234"));
        http.perform(post("/api/v1/auth/login").contentType("application/json").content(donorBody))
            .andExpect(status().isOk()).andExpect(jsonPath("$.user.role").value("DONOR"));
    }

    private static String email(int number) {
        return "seed-school-" + number + "@example.test";
    }
}
