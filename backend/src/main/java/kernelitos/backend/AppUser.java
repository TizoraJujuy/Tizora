package kernelitos.backend;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "users")
class AppUser {
    enum Role { ADMIN, SCHOOL, DONOR }

    @Id
    UUID id = UUID.randomUUID();
    @Column(nullable = false, unique = true)
    String email;
    @Column(nullable = false)
    String name;
    @Column(nullable = false)
    String passwordHash;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    Role role;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "school_id", foreignKey = @ForeignKey(name = "fk_user_school"))
    School school;
    @Column(nullable = false)
    Instant createdAt = Instant.now();

    protected AppUser() {}

    public UUID getId() {
        return id;
    }

    public Role getRole() {
        return role;
    }

    public School getSchool() {
        return school;
    }

    AppUser(String email, String name, String passwordHash, Role role, School school) {
        this.email = email;
        this.name = name;
        this.passwordHash = passwordHash;
        this.role = role;
        this.school = school;
    }
}
