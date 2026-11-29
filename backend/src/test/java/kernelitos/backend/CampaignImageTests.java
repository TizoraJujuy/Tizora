package kernelitos.backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.Base64;
import java.util.Map;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
    "spring.datasource.url=${TEST_DB_URL:jdbc:h2:mem:images;MODE=PostgreSQL}",
    "spring.datasource.username=${TEST_DB_USER:sa}",
    "spring.datasource.password=${TEST_DB_PASSWORD:}",
    "SOLANA_IDL_PATH="
})
@AutoConfigureMockMvc
class CampaignImageTests extends AuthTestProperties {
    private static final String CAMPAIGNS = "/api/v1/campaigns";
    private static final String JSON = "application/json";

    @Autowired MockMvc http;
    @Autowired ObjectMapper json;

    @Test
    void validatesContentAndPreservesOrderThroughReplacementAndRemoval() throws Exception {
        String owner = token("school", SCHOOL_PASSWORD);
        String admin = token("admin", ADMIN_PASSWORD);
        String otherEmail = "other-images@example.test";
        http.perform(post("/api/v1/auth/register").contentType(JSON)
            .content(json.writeValueAsString(Map.of("email", otherEmail, "password", SCHOOL_PASSWORD,
                "role", "SCHOOL", "name", "Otra persona", "schoolName", "Otra escuela", "region", "Jujuy"))))
            .andExpect(status().isCreated());
        String other = token(otherEmail, SCHOOL_PASSWORD);
        String id = json.readTree(http.perform(post(CAMPAIGNS).header("Authorization", owner).contentType(JSON)
            .content("{\"title\":\"Material de aula\",\"goalMinor\":\"1000\"}")).andExpect(status().isCreated())
            .andReturn().getResponse().getContentAsString()).required("id").asText();
        String path = CAMPAIGNS + "/" + id;
        String images = path + "/images";
        byte[] png = image("png");
        byte[] jpeg = image("jpeg");
        byte[] webp = Base64.getDecoder().decode("UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==");

        http.perform(get(path)).andExpect(jsonPath("$.images.length()").value(0));
        http.perform(multipart(images).file(upload(png))).andExpect(status().isUnauthorized());
        for (String denied : new String[]{admin, other}) {
            http.perform(multipart(images).file(upload(png)).header("Authorization", denied))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("FORBIDDEN"));
        }
        http.perform(multipart(images).file(upload(new byte[]{1, 2, 3})).header("Authorization", owner))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_IMAGE"));
        http.perform(multipart(images).file(upload(new byte[CampaignImageService.MAX_BYTES + 1]))
            .header("Authorization", owner)).andExpect(status().isPayloadTooLarge())
            .andExpect(jsonPath("$.code").value("IMAGE_TOO_LARGE"));

        String first = add(images, owner, png, 0);
        String second = add(images, owner, jpeg, 1);
        String third = add(images, owner, webp, 2);
        http.perform(get(first)).andExpect(status().isOk()).andExpect(content().contentType("image/png"))
            .andExpect(content().bytes(png));
        http.perform(get(third)).andExpect(status().isOk()).andExpect(content().contentType("image/webp"))
            .andExpect(content().bytes(webp));
        http.perform(multipart(images).file(upload(png)).header("Authorization", owner))
            .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("IMAGE_LIMIT_REACHED"));

        http.perform(multipart(HttpMethod.PUT, first).file(upload(jpeg)).header("Authorization", other))
            .andExpect(status().isForbidden());
        http.perform(multipart(HttpMethod.PUT, first).file(upload(jpeg)).header("Authorization", owner))
            .andExpect(status().isOk()).andExpect(jsonPath("$.images[0].url").value(first))
            .andExpect(jsonPath("$.images[1].url").value(second));
        http.perform(get(first)).andExpect(content().contentType("image/jpeg")).andExpect(content().bytes(jpeg));
        http.perform(delete(second).header("Authorization", owner)).andExpect(status().isNoContent());
        http.perform(get(second)).andExpect(status().isNotFound());
        String last = add(images, owner, png, 2);
        http.perform(get(path)).andExpect(jsonPath("$.images[0].url").value(first))
            .andExpect(jsonPath("$.images[1].url").value(third)).andExpect(jsonPath("$.images[2].url").value(last));
        http.perform(delete(path).header("Authorization", owner)).andExpect(status().isNoContent());
        http.perform(get(first)).andExpect(status().isNotFound());
    }

    private String add(String path, String token, byte[] bytes, int index) throws Exception {
        return json.readTree(http.perform(multipart(path).file(upload(bytes)).header("Authorization", token))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString())
            .required("images").get(index).required("url").asText();
    }

    private MockMultipartFile upload(byte[] bytes) {
        return new MockMultipartFile("file", "foto.png", "image/png", bytes);
    }

    private byte[] image(String format) throws Exception {
        var bytes = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB), format, bytes);
        return bytes.toByteArray();
    }

    private String token(String email, String password) throws Exception {
        String body = json.writeValueAsString(Map.of("email", email, "password", password));
        var response = http.perform(post("/api/v1/auth/login").contentType(JSON).content(body))
            .andExpect(status().isOk()).andReturn().getResponse();
        return "Bearer " + json.readTree(response.getContentAsString()).required("token").asText();
    }
}
