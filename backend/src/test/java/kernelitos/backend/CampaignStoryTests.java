package kernelitos.backend;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.util.List;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = {
    "spring.datasource.url=${STORY_TEST_DB_URL:jdbc:h2:mem:campaign-story;MODE=PostgreSQL}",
    "spring.datasource.username=${STORY_TEST_DB_USER:sa}",
    "spring.datasource.password=",
    "SOLANA_IDL_PATH="
})
class CampaignStoryTests extends AuthTestProperties {
    @Autowired CampaignStoryService stories;
    @Autowired CampaignService publicCampaigns;
    @Autowired CampaignImageService images;
    @Autowired CampaignRepository campaigns;
    @Autowired UserRepository users;
    @Autowired WaitlistService waitlist;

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
