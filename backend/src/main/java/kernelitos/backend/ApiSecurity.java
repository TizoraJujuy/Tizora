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
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import java.io.IOException;
import java.util.List;

@Configuration
class ApiSecurity {
    private static final String CAMPAIGNS = "/api/v1/campaigns";

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    SecurityFilterChain apiFilterChain(HttpSecurity http, ObjectMapper json, JwtService jwt,
        @Value("${TIZORA_CORS_ALLOWED_ORIGIN:${FRONTEND_ORIGIN:http://localhost:3000}}") String origin) throws Exception {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(List.of(origin));
        cors.setAllowedMethods(List.of("GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of("Authorization", "Content-Type", "Idempotency-Key"));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/v1/**", cors);

        var roles = new JwtGrantedAuthoritiesConverter();
        roles.setAuthoritiesClaimName("role");
        roles.setAuthorityPrefix("ROLE_");
        var authentication = new JwtAuthenticationConverter();
        authentication.setJwtGrantedAuthoritiesConverter(roles);

        return http
            .cors(config -> config.configurationSource(source))
            .csrf(config -> config.disable())
            .sessionManagement(config -> config.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .oauth2ResourceServer(config -> config
                .authenticationEntryPoint((request, response, exception) -> unauthorized(response, json))
                .jwt(tokens -> tokens.decoder(jwt.decoder()).jwtAuthenticationConverter(authentication)))
            .exceptionHandling(config -> config
                .authenticationEntryPoint((request, response, exception) -> unauthorized(response, json))
                .accessDeniedHandler((request, response, exception) ->
                    writeError(response, json, 403, "FORBIDDEN", "Permisos insuficientes")))
            .authorizeHttpRequests(rules -> rules
                .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/v1/school/campaigns", "/api/v1/school/campaigns/**").hasRole("SCHOOL")
                .requestMatchers(HttpMethod.GET, "/api/v1/health", CAMPAIGNS, CAMPAIGNS + "/**").permitAll()
                .requestMatchers(HttpMethod.POST, CAMPAIGNS + "/*/donations/quote",
                    CAMPAIGNS + "/*/donations",
                    "/api/v1/auth/login", "/api/v1/auth/register").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/auth/me").authenticated()
                .requestMatchers(HttpMethod.GET, "/api/v1/schools").hasAnyRole("ADMIN", "SCHOOL")
                .requestMatchers(HttpMethod.POST, CAMPAIGNS, CAMPAIGNS + "/*/images").hasRole("SCHOOL")
                .requestMatchers(HttpMethod.PUT, CAMPAIGNS + "/*/images/*").hasRole("SCHOOL")
                .requestMatchers(HttpMethod.DELETE, CAMPAIGNS + "/*/images/*").hasRole("SCHOOL")
                .requestMatchers(HttpMethod.PATCH, CAMPAIGNS + "/*").hasRole("SCHOOL")
                .requestMatchers(HttpMethod.DELETE, CAMPAIGNS + "/*").hasAnyRole("ADMIN", "SCHOOL")
                .requestMatchers(HttpMethod.POST, "/api/v1/donations/waitlist").hasRole("DONOR")
                .requestMatchers(HttpMethod.GET, "/api/v1/me/donations").hasRole("DONOR")
                .requestMatchers(HttpMethod.POST, CAMPAIGNS + "/*/delivery").hasRole("SCHOOL")
                .requestMatchers(HttpMethod.POST, CAMPAIGNS + "/*/expenses", CAMPAIGNS + "/*/reports",
                    CAMPAIGNS + "/*/reports/*/confirm").hasRole("ADMIN")
                .anyRequest().denyAll())
            .build();
    }

    private void unauthorized(HttpServletResponse response, ObjectMapper json) throws IOException {
        response.setHeader("WWW-Authenticate", "Bearer");
        writeError(response, json, 401, "UNAUTHORIZED", "Credenciales requeridas o inválidas");
    }

    private void writeError(HttpServletResponse response, ObjectMapper json, int status, String code, String message)
        throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        json.writeValue(response.getOutputStream(), ApiErrors.body(code, message));
    }

}
