package kernelitos.backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.util.List;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
    "spring.datasource.url=${STORY_TEST_DB_URL:jdbc:h2:mem:campaign-story;MODE=PostgreSQL}",
    "spring.datasource.username=${STORY_TEST_DB_USER:sa}",
    "spring.datasource.password=",
    "SOLANA_IDL_PATH="
})
@AutoConfigureMockMvc
class CampaignStoryTests extends AuthTestProperties {
    @Autowired CampaignStoryService stories;
    @Autowired CampaignService publicCampaigns;
    @Autowired CampaignImageService images;
    @Autowired CampaignRepository campaigns;
    @Autowired UserRepository users;
    @Autowired WaitlistService waitlist;
    @Autowired MockMvc http;
    @Autowired ObjectMapper json;
    @Autowired JwtService jwt;

    @Test
    void exposesStoryOnlyAfterAuthenticatedReview() throws Exception {
        String school = authorization("school");
        String admin = authorization("admin");
        String drafts = "/api/v1/school/campaigns";
        http.perform(get(drafts)).andExpect(status().isUnauthorized());
        http.perform(get(drafts).header("Authorization", admin)).andExpect(status().isForbidden());
        var created = http.perform(post(drafts).header("Authorization", school)
            .contentType("application/json").content("""
                {"title":"Ventanas para el aula STORY"}
                """)).andExpect(status().isCreated()).andExpect(jsonPath("$.publicationStatus").value("DRAFT"))
            .andReturn().getResponse();
        String id = json.readTree(created.getContentAsString()).required("id").asText();
        String draft = drafts + "/" + id;
        String published = "/api/v1/campaigns/" + id;
        String review = "/api/v1/admin/campaigns/" + id;
        http.perform(get(published)).andExpect(status().isNotFound());
        http.perform(put(draft).header("Authorization", school).contentType("application/json").content("""
            {"rowVersion":0,"title":"Ventanas para el aula STORY","summary":"Resumen",
            "description":"Historia","expectedImpact":"Mejor iluminación",
            "resources":[{"name":"Reparación","quantity":2,"unitLabel":"servicio","unitCostMinor":"10000","sortOrder":0}]}
            """)).andExpect(status().isOk()).andExpect(jsonPath("$.goalMinor").value("20000"));
        var uploaded = http.perform(multipart(org.springframework.http.HttpMethod.PUT, draft + "/images/BANNER")
            .file(upload()).param("rowVersion", "1").param("altText", "Ventanas").header("Authorization", school))
            .andExpect(status().isOk()).andReturn().getResponse();
        String imageId = json.readTree(uploaded.getContentAsString()).required("images").get(0).required("id").asText();
        http.perform(get(published + "/images/" + imageId)).andExpect(status().isNotFound());
        http.perform(get(draft + "/images/" + imageId).header("Authorization", school))
            .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"));
        http.perform(post(draft + "/submit").header("Authorization", school)
            .contentType("application/json").content("{\"rowVersion\":2}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.publicationStatus").value("PENDING_REVIEW"));
        http.perform(get("/api/v1/admin/campaigns").param("publicationStatus", "PENDING_REVIEW")
            .header("Authorization", admin)).andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(id));
        http.perform(post(review + "/review").header("Authorization", admin)
            .contentType("application/json").content("{\"rowVersion\":3,\"decision\":\"APPROVE\"}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.publicationStatus").value("PUBLISHED"));
        http.perform(get(published)).andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("OPEN")).andExpect(jsonPath("$.resources[0].subtotalMinor").value("20000"))
            .andExpect(jsonPath("$.reviewNote").doesNotExist());
        http.perform(get(published + "/images/" + imageId)).andExpect(status().isOk());
    }

    private String authorization(String email) {
        AppUser user = users.findByEmail(email).orElseThrow();
        UUID schoolId = "school".equals(email) ? DemoSeed.SCHOOL_ID : null;
        return "Bearer " + jwt.issue(new AuthController.UserView(user.id, user.email, user.name, user.role, schoolId));
    }

    @Test
    void validatesAndPublishesStoryWithoutChangingLegacySeed() throws Exception {
        AppUser owner = users.findByEmail("school").orElseThrow();
        AppUser admin = users.findByEmail("admin").orElseThrow();
        AppUser other = users.save(new AppUser("other@example.test", "Otra persona", "test-hash",
            AppUser.Role.SCHOOL, owner.school));
        assertStatus(HttpStatus.FORBIDDEN, () -> stories.create(admin.id, "Campaña inválida"));
        long openBefore = waitlist.availability().openCampaigns();
        UUID id = stories.create(owner.id, "Un aula mejor").id;

        assertStatus(HttpStatus.NOT_FOUND, () -> publicCampaigns.detail(id));
        assertStatus(HttpStatus.NOT_FOUND, () -> publicCampaigns.quote(id, "USD", "1"));
        assertStatus(HttpStatus.NOT_FOUND, () -> publicCampaigns.donate(id, admin.id, "USD", "1", "151", "draft"));
        assertEquals(openBefore, waitlist.availability().openCampaigns());
        assertStatus(HttpStatus.FORBIDDEN, () -> stories.update(id, other.id, 0, content("10000", 2)));
        assertStatus(HttpStatus.BAD_REQUEST, () -> stories.update(id, owner.id, 0, content("999999999999999999", 50)));
        stories.update(id, owner.id, 0, content("10000", 2));
        assertEquals(20_000L, campaigns.findById(id).orElseThrow().goalMinor);

        assertStatus(HttpStatus.CONFLICT, () -> stories.update(id, owner.id, 0, content("10000", 2)));
        assertStatus(HttpStatus.BAD_REQUEST, () -> stories.submit(id, owner.id, 1));
        stories.putImage(id, owner.id, 1, CampaignImage.Slot.BANNER, upload(), "Ventanas", null);
        var imageId = images.list(id).get(0).id();
        assertStatus(HttpStatus.NOT_FOUND, () -> images.get(id, imageId));
        var invalid = new MockMultipartFile("file", "invalid.png", "image/png", new byte[]{1, 2});
        assertStatus(HttpStatus.BAD_REQUEST, () ->
            stories.putImage(id, owner.id, 2, CampaignImage.Slot.BANNER, invalid, "Ventanas", null));
        stories.submit(id, owner.id, 2);
        assertStatus(HttpStatus.FORBIDDEN, () -> stories.review(id, owner.id, 3, true, null));
        assertStatus(HttpStatus.CONFLICT, () -> stories.update(id, owner.id, 3, content("10000", 2)));
        stories.review(id, admin.id, 3, false, "Detallar la reparación");
        stories.submit(id, owner.id, 4);
        stories.review(id, admin.id, 5, true, null);

        var description = publicCampaigns.detail(id);
        assertEquals("20000", description.get("goalMinor"));
        assertEquals("0", description.get("creditedMinor"));
        assertEquals(openBefore + 1, waitlist.availability().openCampaigns());
        assertEquals(1920, ImageIO.read(new ByteArrayInputStream(images.get(id, imageId).content)).getWidth());
        assertEquals("5350", publicCampaigns.quote(DemoSeed.CAMPAIGN_ID, "USD", "5000").totalMinor());
        var seed = publicCampaigns.detail(DemoSeed.CAMPAIGN_ID);
        assertEquals("50000", seed.get("goalMinor"));
        assertEquals("45000", seed.get("creditedMinor"));
    }

    private CampaignStoryService.StoryContent content(String price, int quantity) {
        var resource = new CampaignStoryService.ResourceInput("Reparación de ventanas", null,
            quantity, "servicio", price, 0);
        return new CampaignStoryService.StoryContent("Un aula mejor", "Resumen", "Historia",
            "Un aula adecuada", "Gracias", List.of(resource));
    }

    private MockMultipartFile upload() throws Exception {
        var bytes = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(2000, 30, BufferedImage.TYPE_INT_RGB), "png", bytes);
        return new MockMultipartFile("file", "photo.png", "image/png", bytes.toByteArray());
    }

    private void assertStatus(HttpStatus expected, org.junit.jupiter.api.function.Executable action) {
        assertEquals(expected, assertThrows(ApiError.class, action).status);
    }
}
