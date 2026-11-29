package kernelitos.backend;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.util.List;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import static kernelitos.backend.CampaignStoryService.StoryDetail;
import static kernelitos.backend.CampaignStoryService.StorySummary;

@RestController
@RequestMapping("/api/v1")
class CampaignStoryController {
    private final CampaignStoryService stories;

    CampaignStoryController(CampaignStoryService stories) {
        this.stories = stories;
    }

    @PostMapping("/school/campaigns")
    @ResponseStatus(HttpStatus.CREATED)
    StoryDetail create(@AuthenticationPrincipal Jwt token, @RequestBody CreateStory request) {
        UUID actor = actor(token);
        if (request.templateKey() != null && !"STORY".equals(request.templateKey())) {
            throw ApiError.error(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "La plantilla disponible es STORY");
        }
        return stories.detail(stories.create(actor, request.title()).id, actor, false);
    }

    @GetMapping("/school/campaigns")
    List<StorySummary> own(@AuthenticationPrincipal Jwt token) {
        return stories.list(actor(token), false, null);
    }

    @GetMapping("/school/campaigns/{id}")
    StoryDetail ownStory(@AuthenticationPrincipal Jwt token, @PathVariable UUID id) {
        return stories.detail(id, actor(token), false);
    }

    @PutMapping("/school/campaigns/{id}")
    StoryDetail update(@AuthenticationPrincipal Jwt token, @PathVariable UUID id, @Valid @RequestBody UpdateStory request) {
        UUID actor = actor(token);
        if (request.templateKey() != null && !"STORY".equals(request.templateKey())) {
            throw ApiError.error(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "La plantilla disponible es STORY");
        }
        stories.update(id, actor, request.rowVersion(), new CampaignStoryService.StoryContent(
            request.title(), request.summary(), request.description(), request.expectedImpact(),
            request.closingMessage(), request.resources()));
        return stories.detail(id, actor, false);
    }

    @PostMapping("/school/campaigns/{id}/submit")
    StoryDetail submit(@AuthenticationPrincipal Jwt token, @PathVariable UUID id, @Valid @RequestBody Version request) {
        UUID actor = actor(token);
        stories.submit(id, actor, request.rowVersion());
        return stories.detail(id, actor, false);
    }

    @PutMapping(path = "/school/campaigns/{id}/images/{slot}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    StoryDetail putImage(@AuthenticationPrincipal Jwt token, @PathVariable UUID id, @PathVariable CampaignImage.Slot slot,
        @RequestParam MultipartFile file, @RequestParam String altText, @RequestParam(required = false) String caption,
        @RequestParam long rowVersion) {
        if (slot == CampaignImage.Slot.GALLERY) {
            throw ApiError.error(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "Agregá imágenes de galería con POST");
        }
        return saveImage(token, id, slot, file, altText, caption, rowVersion);
    }

    @PostMapping(path = "/school/campaigns/{id}/images/gallery", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    StoryDetail addGallery(@AuthenticationPrincipal Jwt token, @PathVariable UUID id,
        @RequestParam MultipartFile file, @RequestParam String altText, @RequestParam(required = false) String caption,
        @RequestParam long rowVersion) {
        return saveImage(token, id, CampaignImage.Slot.GALLERY, file, altText, caption, rowVersion);
    }

    @DeleteMapping("/school/campaigns/{id}/images/{imageId}")
    StoryDetail deleteImage(@AuthenticationPrincipal Jwt token, @PathVariable UUID id,
        @PathVariable UUID imageId, @RequestParam long rowVersion) {
        UUID actor = actor(token);
        stories.removeImage(id, actor, rowVersion, imageId);
        return stories.detail(id, actor, false);
    }

    @GetMapping("/school/campaigns/{id}/images/{imageId}")
    ResponseEntity<byte[]> ownImage(@AuthenticationPrincipal Jwt token, @PathVariable UUID id, @PathVariable UUID imageId) {
        return image(stories.image(id, actor(token), false, imageId));
    }

    @GetMapping("/admin/campaigns")
    List<StorySummary> queue(@AuthenticationPrincipal Jwt token,
        @RequestParam(required = false) Campaign.PublicationStatus publicationStatus) {
        return stories.list(actor(token), true, publicationStatus);
    }

    @GetMapping("/admin/campaigns/{id}")
    StoryDetail reviewStory(@AuthenticationPrincipal Jwt token, @PathVariable UUID id) {
        return stories.detail(id, actor(token), true);
    }

    @GetMapping("/admin/campaigns/{id}/images/{imageId}")
    ResponseEntity<byte[]> reviewImage(@AuthenticationPrincipal Jwt token, @PathVariable UUID id, @PathVariable UUID imageId) {
        return image(stories.image(id, actor(token), true, imageId));
    }

    @PostMapping("/admin/campaigns/{id}/review")
    StoryDetail review(@AuthenticationPrincipal Jwt token, @PathVariable UUID id, @Valid @RequestBody Review request) {
        UUID actor = actor(token);
        stories.review(id, actor, request.rowVersion(), request.decision() == Decision.APPROVE, request.note());
        return stories.detail(id, actor, true);
    }

    private StoryDetail saveImage(Jwt token, UUID id, CampaignImage.Slot slot, MultipartFile file, String altText,
        String caption, long rowVersion) {
        UUID actor = actor(token);
        stories.putImage(id, actor, rowVersion, slot, file, altText, caption);
        return stories.detail(id, actor, false);
    }

    private ResponseEntity<byte[]> image(CampaignImage image) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .contentType(MediaType.parseMediaType(image.mediaType)).body(image.content);
    }

    private UUID actor(Jwt token) {
        return UUID.fromString(token.getSubject());
    }

    record CreateStory(String templateKey, String title) {}
    record UpdateStory(@NotNull @PositiveOrZero Long rowVersion, String templateKey, String title, String summary,
                       String description, String expectedImpact, String closingMessage,
                       List<CampaignStoryService.ResourceInput> resources) {}
    record Version(@NotNull @PositiveOrZero Long rowVersion) {}
    enum Decision { APPROVE, REQUEST_CHANGES }
    record Review(@NotNull @PositiveOrZero Long rowVersion, @NotNull Decision decision, String note) {}
}
