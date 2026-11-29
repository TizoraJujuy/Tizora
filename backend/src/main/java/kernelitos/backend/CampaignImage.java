package kernelitos.backend;

import jakarta.persistence.*;
import java.util.UUID;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

@Entity
@Table(name = "campaign_images", uniqueConstraints = @UniqueConstraint(columnNames = {"campaign_id", "position"}))
class CampaignImage {
    enum Slot { BANNER, DESCRIPTION, GALLERY, CLOSING }
    @Id
    @GeneratedValue
    UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "campaign_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    Campaign campaign;

    @Column(nullable = false)
    long position;
    @Enumerated(EnumType.STRING)
    Slot slot;
    @Column(length = 180)
    String altText;
    @Column(length = 240)
    String caption;
    @Column(nullable = false, length = 10)
    String mediaType;
    @Column(nullable = false, columnDefinition = "bytea")
    byte[] content;

    protected CampaignImage() {}

    CampaignImage(Campaign campaign, long position) {
        this.campaign = campaign;
        this.position = position;
    }
}
