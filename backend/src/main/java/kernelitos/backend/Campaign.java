package kernelitos.backend;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "campaigns")
class Campaign {
    enum Status { OPEN, FUNDED, PURCHASED, DELIVERED, REPORTED }
    enum PublicationStatus { DRAFT, PENDING_REVIEW, CHANGES_REQUESTED, PUBLISHED }

    @Id
    UUID id;
    @ManyToOne(optional = false)
    School school;
    String title;
    @Column(length = 2000)
    String description;
    @Column(length = 16)
    String templateKey;
    @Column(length = 240)
    String summary;
    @Column(length = 3000)
    String expectedImpact;
    @Column(length = 1500)
    String closingMessage;
    @Column(length = 1500)
    String reviewNote;
    @Enumerated(EnumType.STRING)
    PublicationStatus publicationStatus;
    Long editorialVersion;
    @OneToMany(mappedBy = "campaign", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder, id")
    List<CampaignResource> resources = new ArrayList<>();
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by", foreignKey = @ForeignKey(name = "fk_campaign_creator"))
    AppUser createdBy;
    Instant createdAt;
    Instant updatedAt;
    long goalMinor;
    @Enumerated(EnumType.STRING)
    Status status;
    Instant deliveryConfirmedAt;
    String deliveryConfirmedBy;

    protected Campaign() {}

    boolean isPublic() {
        return publicationStatus == null || publicationStatus == PublicationStatus.PUBLISHED;
    }

    Campaign(UUID id, School school) {
        this(id, school, "30 libros para una escuela rural",
            "Adquisición y entrega de 30 libros para una escuela rural de Jujuy. Escenario de evaluación con datos de ejemplo.",
            50_000, null);
    }

    Campaign(UUID id, School school, String title, String description, long goalMinor, AppUser createdBy) {
        this.id = id;
        this.school = school;
        this.title = title;
        this.description = description;
        this.goalMinor = goalMinor;
        this.createdBy = createdBy;
        this.createdAt = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.MICROS);
        this.updatedAt = createdAt;
        this.status = Status.OPEN;
    }
}
