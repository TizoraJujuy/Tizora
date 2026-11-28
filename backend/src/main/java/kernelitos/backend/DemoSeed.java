package kernelitos.backend;

import jakarta.persistence.EntityManager;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;

@Component
class DemoSeed implements ApplicationRunner {
    static final UUID SCHOOL_ID = UUID.fromString("11111111-1111-4111-8111-111111111111");
    static final UUID CAMPAIGN_ID = UUID.fromString("22222222-2222-4222-8222-222222222222");

    private final EntityManager entities;

    DemoSeed(EntityManager entities) {
        this.entities = entities;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (entities.find(Campaign.class, CAMPAIGN_ID) != null) {
            return;
        }
        School school = entities.find(School.class, SCHOOL_ID);
        if (school == null) {
            school = new School(SCHOOL_ID, "Escuela Rural de Demostración", "Jujuy");
            entities.persist(school);
        }
        Campaign campaign = new Campaign(CAMPAIGN_ID, school);
        entities.persist(campaign);
        entities.persist(new Donation(campaign, 45_000, 0, 0, "seed"));
    }
}
