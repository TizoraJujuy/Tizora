package kernelitos.backend;

import jakarta.persistence.EntityManager;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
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

    List<StoryImage> storyLinks(UUID campaignId, String base) {
        return entities.createQuery("""
            select i.id, i.slot, i.position, i.altText, i.caption from CampaignImage i
            where i.campaign.id = :id order by i.position
            """, Object[].class).setParameter("id", campaignId).getResultList().stream()
            .map(row -> new StoryImage((UUID) row[0], (CampaignImage.Slot) row[1], (long) row[2],
                (String) row[3], (String) row[4], base + campaignId + "/images/" + row[0])).toList();
    }

    CampaignImage get(UUID campaignId, UUID imageId) {
        if (campaigns.findById(campaignId).filter(Campaign::isPublic).isEmpty()) {
            throw imageNotFound();
        }
        return find(campaignId, imageId);
    }

    CampaignImage find(UUID campaignId, UUID imageId) {
        return entities.createQuery(
                "select i from CampaignImage i where i.id = :id and i.campaign.id = :campaignId", CampaignImage.class)
            .setParameter("id", imageId).setParameter("campaignId", campaignId)
            .getResultList().stream().findFirst()
            .orElseThrow(this::imageNotFound);
    }

    private ApiError imageNotFound() {
        return error(HttpStatus.NOT_FOUND, "IMAGE_NOT_FOUND", "Imagen inexistente");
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
        Campaign campaign = campaigns.lock(campaignId).filter(Campaign::isPublic)
            .orElseThrow(() -> error(HttpStatus.NOT_FOUND, "CAMPAIGN_NOT_FOUND", "Campaña inexistente"));
        if (!campaign.school.getId().equals(schoolId)) {
            throw error(HttpStatus.FORBIDDEN, "FORBIDDEN", "Permisos insuficientes");
        }
        if (campaign.templateKey != null) {
            throw error(HttpStatus.CONFLICT, "INVALID_STATE", "Las imágenes se gestionan durante la edición");
        }
        return campaign;
    }

    void readUpload(CampaignImage image, MultipartFile file) {
        if (file.getSize() > MAX_BYTES) {
            throw error(HttpStatus.PAYLOAD_TOO_LARGE, "IMAGE_TOO_LARGE", "La imagen supera 2 MB");
        }
        try {
            byte[] bytes = file.getBytes();
            verifyUpload(image, bytes);
        } catch (IOException | IllegalArgumentException exception) {
            throw invalidImage();
        }
    }

    private static void verifyUpload(CampaignImage image, byte[] bytes) throws IOException {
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
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                boolean story = image.slot != null;
                if (story && ("image/webp".equals(mediaType) || width > 6000 || height > 6000 ||
                    (long) width * height > 20_000_000)) {
                    throw error(HttpStatus.BAD_REQUEST, "INVALID_IMAGE", "Usá PNG o JPEG de hasta 6000 px por lado y 20 megapíxeles");
                }
                if ((long) width * height > MAX_PIXELS) {
                    throw error(HttpStatus.BAD_REQUEST, "INVALID_IMAGE", "La imagen supera 25 megapíxeles");
                }
                BufferedImage decoded = reader.read(0);
                image.content = story ? normalizeStoryImage(decoded, mediaType) : bytes;
                image.mediaType = mediaType;
            } finally {
                reader.dispose();
            }
        }
    }

    private static byte[] normalizeStoryImage(BufferedImage decoded, String mediaType) throws IOException {
        boolean png = "image/png".equals(mediaType);
        double scale = Math.min(1, 1920d / Math.max(decoded.getWidth(), decoded.getHeight()));
        int width = Math.max(1, (int) Math.round(decoded.getWidth() * scale));
        int height = Math.max(1, (int) Math.round(decoded.getHeight() * scale));
        BufferedImage normalized = new BufferedImage(width, height,
            png ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB);
        var graphics = normalized.createGraphics();
        try {
            graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            graphics.drawImage(decoded, 0, 0, width, height, null);
        } finally {
            graphics.dispose();
        }
        var output = new ByteArrayOutputStream();
        if (!ImageIO.write(normalized, png ? "png" : "jpeg", output)) {
            throw invalidImage();
        }
        if (output.size() > MAX_BYTES) {
            throw error(HttpStatus.PAYLOAD_TOO_LARGE, "IMAGE_TOO_LARGE", "La imagen procesada supera 2 MB");
        }
        return output.toByteArray();
    }

    private static ApiError invalidImage() {
        return error(HttpStatus.BAD_REQUEST, "INVALID_IMAGE", "Subí una imagen PNG, JPEG o WebP válida");
    }

    record ImageLink(UUID id, String url) {}
    record StoryImage(UUID id, CampaignImage.Slot slot, long sortOrder, String altText, String caption, String url) {}
}
