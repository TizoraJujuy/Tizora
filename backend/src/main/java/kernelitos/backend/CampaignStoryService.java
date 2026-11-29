package kernelitos.backend;

import jakarta.persistence.EntityManager;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import static kernelitos.backend.ApiError.error;
import static kernelitos.backend.Campaign.PublicationStatus.*;

@Service
@Transactional
class CampaignStoryService {
    private static final long MAX_BUDGET = 999_999_999_999_999_999L;
    private final CampaignRepository campaigns;
    private final EntityManager entities;
    private final CampaignImageService images;
    private final WaitlistService waitlist;

    CampaignStoryService(CampaignRepository campaigns, EntityManager entities, CampaignImageService images,
        WaitlistService waitlist) {
        this.campaigns = campaigns;
        this.entities = entities;
        this.images = images;
        this.waitlist = waitlist;
    }

    Campaign create(UUID actorId, String title) {
        AppUser owner = schoolActor(actorId);
        Campaign campaign = new Campaign(UUID.randomUUID(), owner.getSchool(), text(title, 3, 80),
            null, 0, owner);
        campaign.templateKey = "STORY";
        campaign.publicationStatus = DRAFT;
        campaign.editorialVersion = 0L;
        entities.persist(campaign);
        return campaign;
    }

    @Transactional(readOnly = true)
    List<StorySummary> list(UUID actorId, boolean admin, Campaign.PublicationStatus status) {
        if (admin) {
            requireAdmin(actorId);
        } else {
            schoolActor(actorId);
        }
        var query = entities.createQuery("""
            select c from Campaign c where c.templateKey = 'STORY'
            and (:admin = true or c.createdBy.id = :actor)
            and (:filterStatus = false or c.publicationStatus = :status)
            order by c.updatedAt desc, c.id
            """, Campaign.class);
        return query.setParameter("admin", admin).setParameter("actor", actorId)
            .setParameter("filterStatus", status != null)
            .setParameter("status", Objects.requireNonNullElse(status, DRAFT))
            .getResultList().stream().map(this::summary).toList();
    }

    @Transactional(readOnly = true)
    StoryDetail detail(UUID id, UUID actorId, boolean admin) {
        Campaign campaign = readable(id, actorId, admin);
        String base = admin ? "/api/v1/admin/campaigns/" : "/api/v1/school/campaigns/";
        return new StoryDetail(campaign.id, campaign.templateKey, campaign.title, campaign.description,
            campaign.summary, campaign.expectedImpact, campaign.closingMessage, Long.toString(campaign.goalMinor),
            campaign.publicationStatus, campaign.editorialVersion, campaign.reviewNote, resources(campaign),
            images.storyLinks(id, base));
    }

    @Transactional(readOnly = true)
    CampaignImage image(UUID id, UUID actorId, boolean admin, UUID imageId) {
        readable(id, actorId, admin);
        return images.find(id, imageId);
    }

    static List<ResourceView> resources(Campaign campaign) {
        return campaign.resources.stream().map(resource -> new ResourceView(resource.id, resource.name,
            resource.description, resource.quantity, resource.unitLabel, Long.toString(resource.unitCostMinor),
            Long.toString(resource.subtotalMinor()), resource.sortOrder)).toList();
    }

    private Campaign readable(UUID id, UUID actorId, boolean admin) {
        if (admin) {
            requireAdmin(actorId);
        }
        Campaign campaign = campaigns.findById(id).filter(found -> "STORY".equals(found.templateKey))
            .orElseThrow(() -> error(HttpStatus.NOT_FOUND, "CAMPAIGN_NOT_FOUND", "Campaña inexistente"));
        if (!admin) {
            requireOwner(campaign, schoolActor(actorId));
        }
        return campaign;
    }

    private StorySummary summary(Campaign campaign) {
        return new StorySummary(campaign.id, campaign.title, campaign.publicationStatus,
            Long.toString(campaign.goalMinor));
    }

    void update(UUID id, UUID actorId, long version, StoryContent content) {
        Campaign campaign = editable(id, actorId, version);
        if (content.resources() == null || content.resources().size() > 30 ||
            content.resources().stream().anyMatch(Objects::isNull)) {
            throw invalid("El presupuesto admite hasta 30 recursos");
        }
        var resources = content.resources().stream().map(input -> resource(campaign, input)).toList();
        campaign.goalMinor = total(resources);
        campaign.title = text(content.title(), 3, 80);
        campaign.summary = text(content.summary(), 0, 240);
        campaign.description = text(content.description(), 0, 2000);
        campaign.expectedImpact = text(content.expectedImpact(), 0, 3000);
        campaign.closingMessage = text(content.closingMessage(), 0, 1500);
        campaign.resources.clear();
        campaign.resources.addAll(resources);
        touch(campaign);
    }

    void putImage(UUID id, UUID actorId, long version, CampaignImage.Slot slot, MultipartFile file,
        String altText, String caption) {
        if (slot == null) {
            throw invalid("Indicá la posición de la imagen");
        }
        Campaign campaign = editable(id, actorId, version);
        var current = entities.createQuery(
            "select i from CampaignImage i where i.campaign.id = :id order by i.position", CampaignImage.class)
            .setParameter("id", id).getResultList();
        var inSlot = current.stream().filter(image -> image.slot == slot).toList();
        if (slot == CampaignImage.Slot.GALLERY && inSlot.size() >= 4) {
            throw error(HttpStatus.CONFLICT, "IMAGE_LIMIT_REACHED", "La galería admite hasta cuatro imágenes");
        }
        CampaignImage image = slot != CampaignImage.Slot.GALLERY && !inSlot.isEmpty() ? inSlot.get(0)
            : new CampaignImage(campaign, current.isEmpty() ? 0 : current.get(current.size() - 1).position + 1);
        image.slot = slot;
        image.altText = text(altText, 1, 180);
        image.caption = text(caption, 0, 240);
        images.readUpload(image, file);
        if (image.id == null) {
            entities.persist(image);
        }
        touch(campaign);
    }

    void removeImage(UUID id, UUID actorId, long version, UUID imageId) {
        Campaign campaign = editable(id, actorId, version);
        entities.remove(images.find(id, imageId));
        touch(campaign);
    }

    void submit(UUID id, UUID actorId, long version) {
        Campaign campaign = editable(id, actorId, version);
        boolean banner = !entities.createQuery(
                "select i.id from CampaignImage i where i.campaign.id = :id and i.slot = :slot", UUID.class)
            .setParameter("id", id).setParameter("slot", CampaignImage.Slot.BANNER)
            .setMaxResults(1).getResultList().isEmpty();
        if (!banner || campaign.summary == null || campaign.description == null ||
            campaign.expectedImpact == null || campaign.goalMinor == 0) {
            throw invalid("Completá el banner, resumen, descripción, impacto y presupuesto");
        }
        campaign.publicationStatus = PENDING_REVIEW;
        campaign.reviewNote = null;
        touch(campaign);
    }

    void review(UUID id, UUID actorId, long version, boolean approve, String note) {
        requireAdmin(actorId);
        Campaign campaign = story(id, version);
        if (campaign.publicationStatus != PENDING_REVIEW) {
            throw stateConflict();
        }
        if (approve) {
            waitlist.lockQueue();
            campaign.publicationStatus = PUBLISHED;
            waitlist.assign(campaign);
        } else {
            campaign.reviewNote = text(note, 1, 1500);
            campaign.publicationStatus = CHANGES_REQUESTED;
        }
        touch(campaign);
    }

    private void requireAdmin(UUID actorId) {
        AppUser actor = entities.find(AppUser.class, actorId);
        if (actor == null || actor.getRole() != AppUser.Role.ADMIN) {
            throw forbidden();
        }
    }

    private Campaign editable(UUID id, UUID actorId, long version) {
        AppUser actor = schoolActor(actorId);
        Campaign campaign = story(id, version);
        requireOwner(campaign, actor);
        if (campaign.publicationStatus != DRAFT && campaign.publicationStatus != CHANGES_REQUESTED) {
            throw stateConflict();
        }
        return campaign;
    }

    private void requireOwner(Campaign campaign, AppUser actor) {
        if (!campaign.school.getId().equals(actor.getSchool().getId()) ||
            !campaign.createdBy.getId().equals(actor.getId())) {
            throw forbidden();
        }
    }

    private Campaign story(UUID id, long version) {
        Campaign campaign = campaigns.lock(id).filter(found -> "STORY".equals(found.templateKey))
            .orElseThrow(() -> error(HttpStatus.NOT_FOUND, "CAMPAIGN_NOT_FOUND", "Campaña inexistente"));
        if (campaign.editorialVersion != version) {
            throw error(HttpStatus.CONFLICT, "VERSION_CONFLICT", "La campaña cambió. Volvé a cargarla");
        }
        return campaign;
    }

    private AppUser schoolActor(UUID actorId) {
        AppUser actor = entities.find(AppUser.class, actorId);
        if (actor == null || actor.getRole() != AppUser.Role.SCHOOL ||
            actor.getSchool() == null || !actor.getSchool().isVerified()) {
            throw forbidden();
        }
        return actor;
    }

    private CampaignResource resource(Campaign campaign, ResourceInput input) {
        if (input.quantity() < 1 || input.sortOrder() < 0) {
            throw invalid("La cantidad debe ser positiva y el orden no puede ser negativo");
        }
        return new CampaignResource(campaign, text(input.name(), 1, 160), text(input.description(), 0, 1000),
            input.quantity(), text(input.unitLabel(), 1, 40), CampaignService.minor(input.unitCostMinor()),
            input.sortOrder());
    }

    private long total(List<CampaignResource> resources) {
        long total = 0;
        try {
            for (CampaignResource resource : resources) {
                total = Math.addExact(total, resource.subtotalMinor());
            }
        } catch (ArithmeticException overflow) {
            throw invalid("El presupuesto excede el límite admitido");
        }
        if (total > MAX_BUDGET) {
            throw invalid("El presupuesto excede el límite admitido");
        }
        return total;
    }

    private String text(String value, int min, int max) {
        String trimmed = value == null ? "" : value.strip();
        if (trimmed.length() < min || trimmed.length() > max) {
            throw invalid("Longitud de texto inválida");
        }
        return trimmed.isEmpty() ? null : trimmed;
    }

    private void touch(Campaign campaign) {
        campaign.editorialVersion++;
        campaign.updatedAt = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.MICROS);
    }

    private ApiError invalid(String message) {
        return error(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", message);
    }

    private ApiError forbidden() {
        return error(HttpStatus.FORBIDDEN, "FORBIDDEN", "Permisos insuficientes");
    }

    private ApiError stateConflict() {
        return error(HttpStatus.CONFLICT, "INVALID_STATE", "La campaña no admite esta acción editorial");
    }

    record StoryContent(String title, String summary, String description, String expectedImpact, String closingMessage,
                        List<ResourceInput> resources) {}
    record ResourceInput(String name, String description, int quantity, String unitLabel, String unitCostMinor,
                         int sortOrder) {}
    record ResourceView(UUID id, String name, String description, int quantity, String unitLabel,
                        String unitCostMinor, String subtotalMinor, int sortOrder) {}
    record StorySummary(UUID id, String title, Campaign.PublicationStatus publicationStatus, String goalMinor) {}
    record StoryDetail(UUID id, String templateKey, String title, String description, String summary,
                       String expectedImpact, String closingMessage, String goalMinor,
                       Campaign.PublicationStatus publicationStatus, long rowVersion, String reviewNote,
                       List<ResourceView> resources, List<CampaignImageService.StoryImage> images) {}
}
