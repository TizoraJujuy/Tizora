package kernelitos.backend;

import jakarta.persistence.EntityManager;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;

@Component
class DemoSeed implements ApplicationRunner {
    private static final String DEFAULT_CAMPAIGN_ID = "22222222-2222-4222-8222-222222222222";
    static final UUID SCHOOL_ID = UUID.fromString("11111111-1111-4111-8111-111111111111");
    static final UUID CAMPAIGN_ID = UUID.fromString(DEFAULT_CAMPAIGN_ID);

    private final EntityManager entities;
    private final UUID campaignId;

    DemoSeed(EntityManager entities,
        @Value("${TIZORA_DEMO_CAMPAIGN_ID:" + DEFAULT_CAMPAIGN_ID + "}") UUID campaignId) {
        this.entities = entities;
        this.campaignId = campaignId;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (entities.find(Campaign.class, campaignId) != null) {
            return;
        }
        School school = entities.find(School.class, SCHOOL_ID);
        if (school == null) {
            school = new School(SCHOOL_ID, "Escuela Rural de Ejemplo", "Jujuy");
            entities.persist(school);
        }
        Campaign campaign = new Campaign(campaignId, school);
        entities.persist(campaign);
        entities.persist(new Donation(campaign, 45_000, 0, 0, "seed"));
    }
}
