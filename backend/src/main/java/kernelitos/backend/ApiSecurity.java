package kernelitos.backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Configuration
class ApiSecurity {
    private static final String CAMPAIGNS = "/api/v1/campaigns";

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    UserDetailsService demoUsers(PasswordEncoder passwords,
        @Value("${TIZORA_DEMO_ADMIN_USERNAME:admin}") String adminUsername,
        @Value("${TIZORA_DEMO_ADMIN_PASSWORD:${DEMO_ADMIN_PASSWORD:}}") String adminPassword,
        @Value("${TIZORA_DEMO_SCHOOL_USERNAME:school}") String schoolUsername,
        @Value("${TIZORA_DEMO_SCHOOL_PASSWORD:${DEMO_SCHOOL_PASSWORD:}}") String schoolPassword) {
        Map<String, UserDetails> users = new HashMap<>();
        if (!adminPassword.isBlank()) {
            users.put(adminUsername, User.withUsername(adminUsername)
                .password(passwords.encode(adminPassword)).roles("ADMIN").build());
        }
        if (!schoolPassword.isBlank()) {
            if (users.containsKey(schoolUsername)) {
                throw new IllegalArgumentException("ADMIN y SCHOOL necesitan nombres de usuario distintos");
            }
            users.put(schoolUsername, new SchoolUser(schoolUsername, passwords.encode(schoolPassword), DemoSeed.SCHOOL_ID));
        }
        return username -> {
            UserDetails user = users.get(username);
            if (user == null) {
                throw new UsernameNotFoundException(username);
            }
            if (user instanceof SchoolUser school) {
                return new SchoolUser(school.getUsername(), school.getPassword(), school.schoolId);
            }
            return User.withUserDetails(user).build();
        };
    }

    @Bean
    SecurityFilterChain apiFilterChain(HttpSecurity http, ObjectMapper json,
        @Value("${TIZORA_CORS_ALLOWED_ORIGIN:${FRONTEND_ORIGIN:http://localhost:3000}}") String origin) throws Exception {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(List.of(origin));
        cors.setAllowedMethods(List.of("GET", "POST", "OPTIONS"));
        cors.setAllowedHeaders(List.of("Authorization", "Content-Type", "Idempotency-Key"));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/v1/**", cors);

        return http
            .cors(config -> config.configurationSource(source))
            // The CORS filter rejects foreign browser origins before Basic-authenticated writes.
            .csrf(config -> config.disable())
            .sessionManagement(config -> config.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .httpBasic(config -> config.authenticationEntryPoint((request, response, exception) ->
                unauthorized(response, json)))
            .exceptionHandling(config -> config
                .authenticationEntryPoint((request, response, exception) -> unauthorized(response, json))
                .accessDeniedHandler((request, response, exception) ->
                    writeError(response, json, 403, "FORBIDDEN", "Permisos insuficientes")))
            .authorizeHttpRequests(rules -> rules
                .requestMatchers(HttpMethod.GET, "/api/v1/health", CAMPAIGNS, CAMPAIGNS + "/**").permitAll()
                .requestMatchers(HttpMethod.POST, CAMPAIGNS + "/*/donations", CAMPAIGNS + "/*/donations/quote").permitAll()
                .requestMatchers(HttpMethod.POST, CAMPAIGNS + "/*/delivery").hasRole("SCHOOL")
                .requestMatchers(HttpMethod.POST, CAMPAIGNS + "/*/expenses", CAMPAIGNS + "/*/reports",
                    CAMPAIGNS + "/*/reports/*/confirm").hasRole("ADMIN")
                .anyRequest().denyAll())
            .build();
    }

    private void unauthorized(HttpServletResponse response, ObjectMapper json) throws IOException {
        response.setHeader("WWW-Authenticate", "Basic realm=\"Tizora\"");
        writeError(response, json, 401, "UNAUTHORIZED", "Credenciales requeridas o inválidas");
    }

    private void writeError(HttpServletResponse response, ObjectMapper json, int status, String code, String message)
        throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        json.writeValue(response.getOutputStream(), ApiErrors.body(code, message));
    }

    static final class SchoolUser extends User {
        final UUID schoolId;

        SchoolUser(String username, String password, UUID schoolId) {
            super(username, password, AuthorityUtils.createAuthorityList("ROLE_SCHOOL"));
            this.schoolId = schoolId;
        }
    }
}
