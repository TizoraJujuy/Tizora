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
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "donor_id")
    AppUser donor;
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

    static Donation credit(Campaign campaign, AppUser donor, long net, CampaignService.Quote quote,
        String key, long previousCredit) {
        var donation = new Donation(campaign, net, Long.parseLong(quote.platformFeeMinor()),
            Long.parseLong(quote.processingFeeMinor()), key);
        donation.donor = donor;
        donation.creditedMinorAfter = previousCredit + net;
        if (donation.creditedMinorAfter == campaign.goalMinor) {
            campaign.status = Campaign.Status.FUNDED;
        }
        donation.campaignStatusAfter = campaign.status;
        return donation;
    }

    UUID campaignId() {
        return campaign.id;
    }

    long totalMinor() {
        return netUsdMinor + platformFeeMinor + processingFeeMinor;
    }
}
