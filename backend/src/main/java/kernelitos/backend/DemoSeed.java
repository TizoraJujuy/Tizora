package kernelitos.backend;

import jakarta.persistence.EntityManager;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
class DemoSeed implements ApplicationRunner {
    private static final String DEFAULT_CAMPAIGN_ID = "22222222-2222-4222-8222-222222222222";
    static final UUID SCHOOL_ID = UUID.fromString("11111111-1111-4111-8111-111111111111");
    static final UUID CAMPAIGN_ID = UUID.fromString(DEFAULT_CAMPAIGN_ID);
    private static final UUID VALLEY_SCHOOL_ID = UUID.fromString("11111111-1111-4111-8111-111111111112");
    private static final UUID FOREST_SCHOOL_ID = UUID.fromString("11111111-1111-4111-8111-111111111113");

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
        School rural = seedSchool(SCHOOL_ID, "Escuela Rural de Ejemplo", "Jujuy");
        School valley = seedSchool(VALLEY_SCHOOL_ID, "Escuela del Valle", "Salta");
        School forest = seedSchool(FOREST_SCHOOL_ID, "Escuela del Monte", "Tucumán");

        if (entities.find(Campaign.class, campaignId) == null) {
            Campaign campaign = new Campaign(campaignId, rural);
            entities.persist(campaign);
            entities.persist(new Donation(campaign, 45_000, 0, 0, "seed"));
        }
        seedCampaign(1, rural, "Mapas para el aula de geografía",
            "Mapas físicos y políticos para trabajar con los cursos de primaria.", 28_000, 7_000);
        seedCampaign(2, rural, "Materiales para la huerta escolar",
            "Semillas, herramientas de mano y almácigos para el patio.", 36_000, 18_000);
        seedCampaign(3, rural, "Biblioteca viajera para primer ciclo",
            "Cajas de traslado y libros ilustrados para lectura en casa.", 40_000, 30_000);
        seedCampaign(4, valley, "Instrumentos para el taller de música",
            "Instrumentos de percusión para las prácticas grupales.", 60_000, 6_000);
        seedCampaign(5, valley, "Kits para el laboratorio de ciencias",
            "Material de observación y recipientes para experimentos escolares.", 52_000, 31_200);
        seedCampaign(6, valley, "Cuadernos para el club de escritura",
            "Cuadernos y material de encuadernación para el taller semanal.", 30_000, 30_000);
        seedCampaign(7, forest, "Ajedrez para los recreos",
            "Tableros resistentes y juegos de piezas de repuesto.", 25_000, 5_000);
        seedCampaign(8, forest, "Material de plástica para el mural",
            "Pinceles, pintura al agua y soportes para el mural colectivo.", 50_000, 22_500);
        seedCampaign(9, forest, "Pelotas y redes para educación física",
            "Equipamiento deportivo para las clases al aire libre.", 45_000, 38_250);

        seedUser(AppUser.Role.ADMIN, "Administración de demo", null, "TIZORA_DEMO_ADMIN",
            "admin", firstNonBlank(environment.getProperty("DEMO_ADMIN_PASSWORD"), "admin1234"));
        seedUser(AppUser.Role.SCHOOL, rural.name, rural, "TIZORA_DEMO_SCHOOL1",
            firstNonBlank(environment.getProperty("TIZORA_DEMO_SCHOOL_USERNAME"), "school"),
            firstNonBlank(environment.getProperty("TIZORA_DEMO_SCHOOL_PASSWORD"),
                environment.getProperty("DEMO_SCHOOL_PASSWORD"), "school1234"));
        seedUser(AppUser.Role.SCHOOL, valley.name, valley, "TIZORA_DEMO_SCHOOL2", "", "");
        seedUser(AppUser.Role.SCHOOL, forest.name, forest, "TIZORA_DEMO_SCHOOL3", "", "");
        seedUser(AppUser.Role.DONOR, "Donante de demo", null, "TIZORA_DEMO_DONOR",
            "donor", firstNonBlank(environment.getProperty("DEMO_DONOR_PASSWORD"), "donor1234"));
    }

    private School seedSchool(UUID id, String name, String region) {
        School school = entities.find(School.class, id);
        if (school == null) {
            school = new School(id, name, region);
            entities.persist(school);
        }
        return school;
    }

    private void seedCampaign(int number, School school, String title, String description, long goal, long credit) {
        UUID id = UUID.fromString("22222222-2222-4222-8222-22222222223" + number);
        if (entities.find(Campaign.class, id) != null) {
            return;
        }
        Campaign campaign = new Campaign(id, school, title, description, goal, null);
        if (credit == goal) {
            campaign.status = Campaign.Status.FUNDED;
        }
        entities.persist(campaign);
        Donation donation = new Donation(campaign, credit, 0, 0, "seed");
        donation.creditedMinorAfter = credit;
        donation.campaignStatusAfter = campaign.status;
        entities.persist(donation);
    }

    private void seedUser(AppUser.Role role, String name, School school, String prefix,
        String defaultUsername, String defaultPassword) {
        String username = firstNonBlank(environment.getProperty(prefix + "_USERNAME"), defaultUsername);
        String password = firstNonBlank(environment.getProperty(prefix + "_PASSWORD"), defaultPassword);
        if (username.isBlank() || password.isBlank()) {
            return;
        }
        String email = AuthController.normalizeEmail(username);
        AppUser existing = users.findByEmail(email).orElse(null);
        if (existing == null) {
            entities.persist(new AppUser(email, name, passwords.encode(password), role, school));
        } else if (existing.role != role || (school != null
            && (existing.school == null || !school.id.equals(existing.school.getId())))) {
            throw new IllegalStateException("Usuario de demo en conflicto: " + prefix + "_USERNAME");
        }
    }

    private static String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value;
            }
        }
        return "";
    }
}
