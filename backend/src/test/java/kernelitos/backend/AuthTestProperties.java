package kernelitos.backend;

import java.util.UUID;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

abstract class AuthTestProperties {
    static final String ADMIN_PASSWORD = UUID.randomUUID().toString();
    static final String SCHOOL_PASSWORD = UUID.randomUUID().toString();
    private static final String JWT_SECRET = UUID.randomUUID().toString() + UUID.randomUUID();

    @DynamicPropertySource
    static void authProperties(DynamicPropertyRegistry registry) {
        registry.add("TIZORA_JWT_SECRET", () -> JWT_SECRET);
        registry.add("TIZORA_DEMO_ADMIN_PASSWORD", () -> ADMIN_PASSWORD);
        registry.add("TIZORA_DEMO_SCHOOL_USERNAME", () -> "school");
        registry.add("TIZORA_DEMO_SCHOOL_PASSWORD", () -> SCHOOL_PASSWORD);
    }
}
