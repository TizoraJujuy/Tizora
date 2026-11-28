package kernelitos.backend;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "expenses")
class Expense {
    @Id
    @GeneratedValue
    UUID id;
    @OneToOne(optional = false)
    Campaign campaign;
    String description;
    long amountUsdMinor;
    String receiptRef;
    Instant createdAt;

    protected Expense() {}

    Expense(Campaign campaign, String description, long amount, String receiptRef) {
        this.campaign = campaign;
        this.description = description;
        this.amountUsdMinor = amount;
        this.receiptRef = receiptRef;
        this.createdAt = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.MICROS);
    }
}
