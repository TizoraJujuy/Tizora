package kernelitos.backend;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Component;

@Component
class JwtService {
    private static final String ISSUER = "tizora-api";
    private final JwtEncoder encoder;
    private final JwtDecoder decoder;

    JwtService(@Value("${TIZORA_JWT_SECRET}") String secret) {
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) {
            throw new IllegalArgumentException("TIZORA_JWT_SECRET requiere al menos 32 bytes");
        }
        var key = new SecretKeySpec(bytes, "HmacSHA256");
        encoder = new NimbusJwtEncoder(new ImmutableSecret<>(key));
        var nimbus = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
        nimbus.setJwtValidator(JwtValidators.createDefaultWithIssuer(ISSUER));
        decoder = nimbus;
    }

    JwtDecoder decoder() {
        return decoder;
    }

    String issue(AuthController.UserView user) {
        Instant now = Instant.now();
        var claims = JwtClaimsSet.builder().issuer(ISSUER).subject(user.id().toString())
            .issuedAt(now).expiresAt(now.plusSeconds(900)).claim("role", user.role().name());
        if (user.schoolId() != null) {
            claims.claim("schoolId", user.schoolId().toString());
        }
        return encoder.encode(JwtEncoderParameters.from(
            JwsHeader.with(MacAlgorithm.HS256).build(), claims.build())).getTokenValue();
    }
}
