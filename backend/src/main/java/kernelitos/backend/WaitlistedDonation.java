package kernelitos.backend;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "donation_waitlist", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"donor_id", "idempotency_key"}),
    @UniqueConstraint(columnNames = "queue_position")
}, indexes = @Index(columnList = "status, queue_position"))
class WaitlistedDonation {
    enum Status { WAITING, ASSIGNED }

    @Id
    @GeneratedValue
    UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "donor_id", nullable = false)
    AppUser donor;
    @Column(name = "queue_position", nullable = false)
    long queuePosition;
    @Column(name = "idempotency_key", nullable = false, length = 100)
    String idempotencyKey;
    @Column(nullable = false)
    long netUsdMinor;
    @Column(nullable = false, length = 3)
    String fiatCurrency;
    @Column(nullable = false)
    Instant createdAt;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    Status status = Status.WAITING;
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_donation_id", unique = true)
    Donation assignedDonation;

    protected WaitlistedDonation() {}

    WaitlistedDonation(AppUser donor, long queuePosition, String key, long amount, String currency) {
        this.donor = donor;
        this.queuePosition = queuePosition;
        this.idempotencyKey = key;
        this.netUsdMinor = amount;
        this.fiatCurrency = currency;
        this.createdAt = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.MICROS);
    }

    void assign(Donation donation) {
        this.assignedDonation = donation;
        this.status = Status.ASSIGNED;
    }
}
