package kernelitos.backend;

import jakarta.persistence.EntityManager;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import static kernelitos.backend.ApiError.error;

@RestController
@RequestMapping("/api/v1/auth")
class AuthController {
    private final UserRepository users;
    private final EntityManager entities;
    private final PasswordEncoder passwords;
    private final JwtService jwt;
    private final String missingUserHash;

    AuthController(UserRepository users, EntityManager entities, PasswordEncoder passwords, JwtService jwt) {
        this.users = users;
        this.entities = entities;
        this.passwords = passwords;
        this.jwt = jwt;
        missingUserHash = passwords.encode(UUID.randomUUID().toString());
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    UserView register(@Valid @RequestBody Registration input) {
        if (input.role() == AppUser.Role.ADMIN) {
            throw error(HttpStatus.FORBIDDEN, "FORBIDDEN", "No se permite registrar administradores");
        }

        validatePassword(input.password());
        String email = normalizeEmail(input.email());
        School school = null;
        if (input.role() == AppUser.Role.SCHOOL) {
            if (input.schoolName() == null || input.schoolName().isBlank()
                || input.region() == null || input.region().isBlank()) {
                throw error(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "Completá el nombre y la región de la escuela");
            }
            school = new School(UUID.randomUUID(), input.schoolName().strip(), input.region().strip());
            school.verificationStatus = "PENDING";
            entities.persist(school);
        }
        try {
            AppUser user = new AppUser(email, input.name().strip(), passwords.encode(input.password()), input.role(), school);
            return view(users.saveAndFlush(user));
        } catch (DataIntegrityViolationException exception) {
            throw error(HttpStatus.CONFLICT, "EMAIL_ALREADY_REGISTERED", "El correo ya está registrado");
        }
    }

    @PostMapping("/login")
    @Transactional(readOnly = true)
    LoginResult login(@Valid @RequestBody Login input) {
        validatePassword(input.password());
        AppUser user = users.findByEmail(normalizeEmail(input.email())).orElse(null);
        if (!passwords.matches(input.password(), user == null ? missingUserHash : user.passwordHash) || user == null) {
            throw unauthorized();
        }
        UserView view = view(user);
        return new LoginResult(jwt.issue(view), view);
    }

    @GetMapping("/me")
    @Transactional(readOnly = true)
    UserView me(@AuthenticationPrincipal Jwt token) {
        return users.findById(UUID.fromString(token.getSubject()))
            .map(AuthController::view).orElseThrow(AuthController::unauthorized);
    }

    static String normalizeEmail(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    private static void validatePassword(String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw error(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "La contraseña supera 72 bytes");
        }
    }

    private static ApiError unauthorized() {
        return error(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Credenciales requeridas o inválidas");
    }

    private static UserView view(AppUser user) {
        return new UserView(user.id, user.email, user.name, user.role,
            user.school == null ? null : user.school.getId());
    }

    record Registration(@NotNull AppUser.Role role, @NotBlank @Email @Size(max = 254) String email,
        @NotBlank @Size(max = 120) String name, @NotBlank @Size(min = 8, max = 72) String password,
        @Size(max = 120) String schoolName, @Size(max = 120) String region) {}
    record Login(@NotBlank @Size(max = 254) String email, @NotBlank @Size(max = 72) String password) {}
    record LoginResult(String token, UserView user) {}
    record UserView(UUID id, String email, String name, AppUser.Role role, UUID schoolId) {}
}
