package kernelitos.backend;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "schools")
class School {
    @Id
    UUID id;
    String name;
    String region;
    String verificationStatus;

    protected School() {}

    public UUID getId() {
        return id;
    }

    public boolean isVerified() {
        return "VERIFIED".equals(verificationStatus) || "VERIFIED_DEMO".equals(verificationStatus);
    }

    School(UUID id, String name, String region) {
        this.id = id;
        this.name = name;
        this.region = region;
        this.verificationStatus = "VERIFIED_DEMO";
    }
}
