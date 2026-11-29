package kernelitos.backend;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.dao.DataAccessException;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.HashMap;

@RestController
@RequestMapping("/api/v1")
class CampaignController {
    private final CampaignService service;
    private final JdbcTemplate database;
    private final Map<String, Integer> donationRequests = new HashMap<>();
    private long donationWindow;

    CampaignController(CampaignService service, JdbcTemplate database) {
        this.service = service;
        this.database = database;
    }

    @GetMapping("/health")
    Map<String, String> health() {
        try {
            if (Boolean.TRUE.equals(database.execute((ConnectionCallback<Boolean>) connection -> connection.isValid(2)))) {
                return Map.of("status", "UP");
            }
        } catch (DataAccessException unavailable) {
            // Return the same limited response for an invalid connection and an unavailable pool.
        }
        throw ApiError.error(HttpStatus.SERVICE_UNAVAILABLE, "DATABASE_UNAVAILABLE", "PostgreSQL no está disponible");
    }

    @GetMapping("/campaigns")
    List<Map<String, Object>> campaigns(@RequestParam(required = false) String q,
        @RequestParam(required = false) Campaign.Status status) {
        return service.list(q, status);
    }

    @PostMapping(path = "/campaigns", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> create(@AuthenticationPrincipal Jwt token, @Valid @RequestBody CreateRequest request) {
        return service.create(UUID.fromString(token.getClaimAsString("schoolId")),
            UUID.fromString(token.getSubject()), request);
    }

    @PatchMapping(path = "/campaigns/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    Map<String, Object> update(@PathVariable UUID id, @AuthenticationPrincipal Jwt token,
        @Valid @RequestBody UpdateRequest request) {
        return service.update(id, UUID.fromString(token.getClaimAsString("schoolId")), request);
    }

    @DeleteMapping("/campaigns/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable UUID id, @AuthenticationPrincipal Jwt token) {
        boolean admin = "ADMIN".equals(token.getClaimAsString("role"));
        service.delete(id, admin ? null : UUID.fromString(token.getClaimAsString("schoolId")), admin);
    }

    @GetMapping("/campaigns/{id}")
    Map<String, Object> campaign(@PathVariable UUID id) {
        return service.detail(id);
    }

    @PostMapping(path = "/campaigns/{id}/donations/quote", consumes = MediaType.APPLICATION_JSON_VALUE)
    CampaignService.Quote quote(@PathVariable UUID id, @Valid @RequestBody QuoteRequest request,
        HttpServletRequest http) {
        limitDonations(http.getRemoteAddr());
        return service.quote(id, request.fiatCurrency(), request.netUsdMinor());
    }

    @PostMapping(path = "/campaigns/{id}/donations", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<Map<String, Object>> donate(@PathVariable UUID id, @Valid @RequestBody DonationRequest request,
        @RequestHeader(value = "Idempotency-Key", defaultValue = "") String key, HttpServletRequest http,
        @AuthenticationPrincipal Jwt donor) {
        limitDonations(http.getRemoteAddr());
        if (!key.matches("[A-Za-z0-9._-]{1,100}")) {
            throw ApiError.error(HttpStatus.BAD_REQUEST, "INVALID_KEY",
                "Indicá una sola clave de idempotencia válida");
        }
        if (donor != null && !"DONOR".equals(donor.getClaimAsString("role"))) {
            throw ApiError.error(HttpStatus.FORBIDDEN, "FORBIDDEN",
                "Solo los donantes pueden registrar aportes identificados");
        }
        UUID donorId = donor != null ? UUID.fromString(donor.getSubject()) : null;
        return response(service.donate(id, donorId, request.fiatCurrency(),
            request.netUsdMinor(), request.acceptedTotalMinor(), key));
    }

    @PostMapping(path = "/campaigns/{id}/expenses", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<Map<String, Object>> purchase(@PathVariable UUID id, @Valid @RequestBody ExpenseRequest request) {
        return ResponseEntity.status(201).body(service.purchase(id, request.description(), request.amountUsdMinor(), request.receiptRef()));
    }

    @PostMapping("/campaigns/{id}/delivery")
    Map<String, Object> deliver(@PathVariable UUID id, Authentication authentication) {
        var token = (org.springframework.security.oauth2.jwt.Jwt) authentication.getPrincipal();
        return service.deliver(id, UUID.fromString(token.getClaimAsString("schoolId")), token.getSubject());
    }

    @PostMapping("/campaigns/{id}/reports")
    ResponseEntity<Map<String, Object>> generate(@PathVariable UUID id) {
        return response(service.generate(id));
    }

    @PostMapping(path = "/campaigns/{id}/reports/{v}/confirm", consumes = MediaType.APPLICATION_JSON_VALUE)
    Map<String, Object> confirm(@PathVariable UUID id, @PathVariable int v, @Valid @RequestBody ConfirmRequest request) {
        return service.confirm(id, v, request.signature());
    }

    @GetMapping("/campaigns/{id}/reports/{v}")
    ResponseEntity<Map<String, Object>> report(@PathVariable UUID id, @PathVariable int v, Authentication auth) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .body(service.metadata(service.report(id, v, isAdmin(auth))));
    }

    @GetMapping("/campaigns/{id}/reports/{v}/document")
    ResponseEntity<byte[]> document(@PathVariable UUID id, @PathVariable int v, Authentication auth) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .contentType(MediaType.parseMediaType("application/json; charset=utf-8"))
            .body(service.report(id, v, isAdmin(auth)).documentBytes);
    }

    private boolean isAdmin(Authentication auth) {
        return auth != null && auth.getAuthorities().stream().anyMatch(role -> role.getAuthority().equals("ROLE_ADMIN"));
    }

    private ResponseEntity<Map<String, Object>> response(CampaignService.WriteResult result) {
        return ResponseEntity.status(result.created() ? 201 : 200).body(result.body());
    }

    private synchronized void limitDonations(String address) {
        long minute = System.currentTimeMillis() / 60_000;
        if (donationWindow != minute) {
            donationRequests.clear();
            donationWindow = minute;
        }
        int count = donationRequests.getOrDefault(address, 0);
        if (count >= 60 || (count == 0 && donationRequests.size() >= 10_000)) {
            throw ApiError.error(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED", "Reintentá el aporte en un minuto");
        }
        donationRequests.put(address, count + 1);
    }

    record CreateRequest(@NotBlank @Size(max = 80) String title, @Size(max = 2000) String description,
                         @NotBlank String goalMinor) {}
    record UpdateRequest(@Size(max = 80) String title, @Size(max = 2000) String description, String goalMinor) {}
    record QuoteRequest(@NotBlank String fiatCurrency, @NotBlank String netUsdMinor) {}
    record DonationRequest(@NotBlank String fiatCurrency, @NotBlank String netUsdMinor,
                           @NotBlank String acceptedTotalMinor) {}
    record ExpenseRequest(@NotBlank @Size(max = 200) String description, @NotBlank String amountUsdMinor,
                          @NotBlank @Pattern(regexp = "DEMO-[A-Za-z0-9_-]{1,100}") String receiptRef) {}
    record ConfirmRequest(@NotBlank @Pattern(regexp = "[1-9A-HJ-NP-Za-km-z]{64,88}") String signature) {}
}
