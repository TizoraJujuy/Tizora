package kernelitos.backend;

import jakarta.persistence.EntityManager;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import javax.imageio.ImageIO;
import javax.imageio.stream.MemoryCacheImageInputStream;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import static kernelitos.backend.ApiError.error;

@Service
@Transactional(readOnly = true)
class CampaignImageService {
    static final int MAX_BYTES = 2 * 1024 * 1024;
    private static final long MAX_PIXELS = 25_000_000;
    private final CampaignRepository campaigns;
    private final EntityManager entities;

    CampaignImageService(CampaignRepository campaigns, EntityManager entities) {
        this.campaigns = campaigns;
        this.entities = entities;
    }

    List<ImageLink> list(UUID campaignId) {
        return entities.createQuery(
                "select i.id from CampaignImage i where i.campaign.id = :campaignId order by i.position", UUID.class)
            .setParameter("campaignId", campaignId).getResultList().stream()
            .map(id -> new ImageLink(id, "/api/v1/campaigns/" + campaignId + "/images/" + id))
            .toList();
    }

    CampaignImage get(UUID campaignId, UUID imageId) {
        return entities.createQuery(
                "select i from CampaignImage i where i.id = :id and i.campaign.id = :campaignId", CampaignImage.class)
            .setParameter("id", imageId).setParameter("campaignId", campaignId)
            .getResultList().stream().findFirst()
            .orElseThrow(() -> error(HttpStatus.NOT_FOUND, "IMAGE_NOT_FOUND", "Imagen inexistente"));
    }

    @Transactional
    void add(UUID campaignId, UUID schoolId, MultipartFile file) {
        Campaign campaign = own(campaignId, schoolId);
        List<Long> positions = entities.createQuery(
                "select i.position from CampaignImage i where i.campaign.id = :id order by i.position", Long.class)
            .setParameter("id", campaignId).getResultList();
        if (positions.size() >= 3) {
            throw error(HttpStatus.CONFLICT, "IMAGE_LIMIT_REACHED", "La campaña ya tiene tres imágenes");
        }
        long position = positions.isEmpty() ? 0 : positions.get(positions.size() - 1) + 1;
        var image = new CampaignImage(campaign, position);
        readUpload(image, file);
        entities.persist(image);
    }

    @Transactional
    void replace(UUID campaignId, UUID imageId, UUID schoolId, MultipartFile file) {
        own(campaignId, schoolId);
        readUpload(get(campaignId, imageId), file);
    }

    @Transactional
    void delete(UUID campaignId, UUID imageId, UUID schoolId) {
        own(campaignId, schoolId);
        entities.remove(get(campaignId, imageId));
    }

    private Campaign own(UUID campaignId, UUID schoolId) {
        Campaign campaign = campaigns.lock(campaignId)
            .orElseThrow(() -> error(HttpStatus.NOT_FOUND, "CAMPAIGN_NOT_FOUND", "Campaña inexistente"));
        if (!campaign.school.getId().equals(schoolId)) {
            throw error(HttpStatus.FORBIDDEN, "FORBIDDEN", "Permisos insuficientes");
        }
        return campaign;
    }

    private void readUpload(CampaignImage image, MultipartFile file) {
        if (file.getSize() > MAX_BYTES) {
            throw error(HttpStatus.PAYLOAD_TOO_LARGE, "IMAGE_TOO_LARGE", "La imagen supera 2 MB");
        }
        try {
            byte[] bytes = file.getBytes();
            image.mediaType = verifiedMediaType(bytes);
            image.content = bytes;
        } catch (IOException | IllegalArgumentException exception) {
            throw invalidImage();
        }
    }

    private static String verifiedMediaType(byte[] bytes) throws IOException {
        try (var input = new MemoryCacheImageInputStream(new ByteArrayInputStream(bytes))) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                throw invalidImage();
            }
            var reader = readers.next();
            try {
                String mediaType = switch (reader.getFormatName().toLowerCase(Locale.ROOT)) {
                    case "png" -> "image/png";
                    case "jpeg" -> "image/jpeg";
                    case "webp" -> "image/webp";
                    default -> throw invalidImage();
                };
                reader.setInput(input, true, true);
                if ((long) reader.getWidth(0) * reader.getHeight(0) > MAX_PIXELS) {
                    throw error(HttpStatus.BAD_REQUEST, "INVALID_IMAGE", "La imagen supera 25 megapíxeles");
                }
                reader.read(0);
                return mediaType;
            } finally {
                reader.dispose();
            }
        }
    }

    private static ApiError invalidImage() {
        return error(HttpStatus.BAD_REQUEST, "INVALID_IMAGE", "Subí una imagen PNG, JPEG o WebP válida");
    }

    record ImageLink(UUID id, String url) {}
}
