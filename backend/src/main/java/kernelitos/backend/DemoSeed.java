package kernelitos.backend;

import jakarta.persistence.EntityManager;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.util.UUID;

@Component
class DemoSeed implements ApplicationRunner {
    private static final String DEFAULT_CAMPAIGN_ID = "22222222-2222-4222-8222-222222222222";
    static final UUID SCHOOL_ID = UUID.fromString("11111111-1111-4111-8111-111111111111");
    static final UUID CAMPAIGN_ID = UUID.fromString(DEFAULT_CAMPAIGN_ID);

    private final EntityManager entities;
    private final UUID campaignId;
    private final UserRepository users;
    private final Environment environment;
    private final PasswordEncoder passwords;

    DemoSeed(EntityManager entities, UserRepository users, Environment environment, PasswordEncoder passwords,
        @Value("${TIZORA_DEMO_CAMPAIGN_ID:" + DEFAULT_CAMPAIGN_ID + "}") UUID campaignId) {
        this.entities = entities;
        this.campaignId = campaignId;
        this.users = users;
        this.environment = environment;
        this.passwords = passwords;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        School school = entities.find(School.class, SCHOOL_ID);
        if (school == null) {
            school = new School(SCHOOL_ID, "Escuela Rural de Ejemplo", "Jujuy");
            entities.persist(school);
        }
        if (entities.find(Campaign.class, campaignId) == null) {
            Campaign campaign = new Campaign(campaignId, school);
            entities.persist(campaign);
            entities.persist(new Donation(campaign, 45_000, 0, 0, "seed"));
        }
        seedSchool(UUID.fromString("11111111-1111-4111-8111-111111111112"), "Escuela del Valle", "Salta");
        seedSchool(UUID.fromString("11111111-1111-4111-8111-111111111113"), "Escuela del Monte", "Tucumán");
        seedUser(AppUser.Role.ADMIN, "Administración de demo", null);
        seedUser(AppUser.Role.SCHOOL, school.name, school);
    }

    private void seedSchool(UUID id, String name, String region) {
        if (entities.find(School.class, id) == null) {
            entities.persist(new School(id, name, region));
        }
    }

    private void seedUser(AppUser.Role role, String name, School school) {
        String prefix = "TIZORA_DEMO_" + role.name();
        String username = environment.getProperty(prefix + "_USERNAME", role.name().toLowerCase(java.util.Locale.ROOT));
        String password = environment.getProperty(prefix + "_PASSWORD", environment.getProperty("DEMO_" + role.name() + "_PASSWORD", ""));
        if (username.isBlank() || password.isBlank()) {
            return;
        }
        String email = AuthController.normalizeEmail(username);
        AppUser existing = users.findByEmail(email).orElse(null);
        if (existing == null) {
            entities.persist(new AppUser(email, name, passwords.encode(password), role, school));
        } else if (existing.role != role || (school != null && !school.id.equals(existing.school.getId()))) {
            throw new IllegalStateException("Usuario de demo en conflicto: " + prefix + "_USERNAME");
        }
    }
}
