package kernelitos.backend;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "donations", uniqueConstraints = @UniqueConstraint(columnNames = {"campaign_id", "idempotency_key"}))
class Donation {
    @Id
    @GeneratedValue
    UUID id;
    @ManyToOne(optional = false)
    Campaign campaign;
    long netUsdMinor;
    long platformFeeMinor;
    long processingFeeMinor;
    @Column(name = "idempotency_key", nullable = false)
    String idempotencyKey;
    Instant creditedAt;
    String status = "CREDITED_DEMO";
    long creditedMinorAfter;
    @Enumerated(EnumType.STRING)
    Campaign.Status campaignStatusAfter;

    protected Donation() {}

    Donation(Campaign campaign, long net, long platformFee, long processingFee, String key) {
        this.campaign = campaign;
        this.netUsdMinor = net;
        this.platformFeeMinor = platformFee;
        this.processingFeeMinor = processingFee;
        this.idempotencyKey = key;
        this.creditedAt = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.MICROS);
    }

    long totalMinor() {
        return netUsdMinor + platformFeeMinor + processingFeeMinor;
    }
}
