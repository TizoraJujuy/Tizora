package kernelitos.backend;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "campaign_resources", indexes = @Index(columnList = "campaign_id"))
class CampaignResource {
    @Id
    @GeneratedValue
    UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "campaign_id", nullable = false)
    Campaign campaign;

    @Column(nullable = false, length = 160)
    String name;
    @Column(length = 1000)
    String description;
    int quantity;
    @Column(nullable = false, length = 40)
    String unitLabel;
    long unitCostMinor;
    int sortOrder;

    protected CampaignResource() {}

    CampaignResource(Campaign campaign, String name, String description, int quantity, String unitLabel,
        long unitCostMinor, int sortOrder) {
        this.campaign = campaign;
        this.name = name;
        this.description = description;
        this.quantity = quantity;
        this.unitLabel = unitLabel;
        this.unitCostMinor = unitCostMinor;
        this.sortOrder = sortOrder;
    }

    long subtotalMinor() {
        return Math.multiplyExact(quantity, unitCostMinor);
    }
}
