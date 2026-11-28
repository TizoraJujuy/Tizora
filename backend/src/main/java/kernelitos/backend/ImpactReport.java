package kernelitos.backend;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "impact_reports", uniqueConstraints = @UniqueConstraint(columnNames = {"campaign_id", "version"}))
class ImpactReport {
    enum Status { PENDING_CHAIN, PUBLISHED }

    @Id
    @GeneratedValue
    UUID id;
    @ManyToOne(optional = false)
    Campaign campaign;
    int version;
    @Column(nullable = false, columnDefinition = "bytea")
    byte[] documentBytes;
    @Column(nullable = false, length = 64)
    String hashHex;
    @Enumerated(EnumType.STRING)
    Status status;
    Instant createdAt;
    Instant publishedAt;
    String programId;
    String pda;
    String txSignature;

    protected ImpactReport() {}

    ImpactReport(Campaign campaign, byte[] documentBytes, String hashHex) {
        this.campaign = campaign;
        this.version = 1;
        this.documentBytes = documentBytes;
        this.hashHex = hashHex;
        this.status = Status.PENDING_CHAIN;
        this.createdAt = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.MICROS);
    }
}
