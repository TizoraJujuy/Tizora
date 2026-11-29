package kernelitos.backend;

import java.util.Map;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/campaigns/{id}/images")
class CampaignImageController {
    private final CampaignImageService images;
    private final CampaignService campaigns;

    CampaignImageController(CampaignImageService images, CampaignService campaigns) {
        this.images = images;
        this.campaigns = campaigns;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> add(@PathVariable UUID id, @AuthenticationPrincipal Jwt token,
        @RequestParam("file") MultipartFile file) {
        images.add(id, schoolId(token), file);
        return campaigns.detail(id);
    }

    @PutMapping(path = "/{imageId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    Map<String, Object> replace(@PathVariable UUID id, @PathVariable UUID imageId,
        @AuthenticationPrincipal Jwt token, @RequestParam("file") MultipartFile file) {
        images.replace(id, imageId, schoolId(token), file);
        return campaigns.detail(id);
    }

    @DeleteMapping("/{imageId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable UUID id, @PathVariable UUID imageId, @AuthenticationPrincipal Jwt token) {
        images.delete(id, imageId, schoolId(token));
    }

    @GetMapping("/{imageId}")
    ResponseEntity<byte[]> get(@PathVariable UUID id, @PathVariable UUID imageId) {
        CampaignImage image = images.get(id, imageId);
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(image.mediaType))
            .cacheControl(CacheControl.noCache()).body(image.content);
    }

    private UUID schoolId(Jwt token) {
        return UUID.fromString(token.getClaimAsString("schoolId"));
    }
}
