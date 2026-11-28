package kernelitos.backend;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "campaigns")
class Campaign {
    enum Status { OPEN, FUNDED, PURCHASED, DELIVERED, REPORTED }

    @Id
    UUID id;
    @ManyToOne(optional = false)
    School school;
    String title;
    String description;
    long goalMinor;
    @Enumerated(EnumType.STRING)
    Status status;
    Instant deliveryConfirmedAt;
    String deliveryConfirmedBy;

    protected Campaign() {}

    Campaign(UUID id, School school) {
        this.id = id;
        this.school = school;
        this.title = "30 libros para una escuela rural";
        this.description = "Adquisición y entrega de 30 libros para una escuela rural de Jujuy. Escenario de evaluación con datos de ejemplo.";
        this.goalMinor = 50_000;
        this.status = Status.OPEN;
    }
}
