package kernelitos.backend;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
class WaitlistController {
    private final WaitlistService waitlist;

    WaitlistController(WaitlistService waitlist) {
        this.waitlist = waitlist;
    }

    @GetMapping("/campaigns/availability")
    WaitlistService.Availability availability() {
        return waitlist.availability();
    }

    @PostMapping("/donations/waitlist")
    ResponseEntity<WaitlistService.Receipt> waitlist(@AuthenticationPrincipal Jwt donor,
        @RequestHeader(value = "Idempotency-Key", defaultValue = "") String key,
        @Valid @RequestBody WaitlistRequest request) {
        if (!key.matches("[A-Za-z0-9._-]{1,100}")) {
            throw ApiError.error(HttpStatus.BAD_REQUEST, "INVALID_KEY", "Indicá una sola clave de idempotencia válida");
        }
        var result = waitlist.submit(UUID.fromString(donor.getSubject()), key,
            request.netUsdMinor(), request.fiatCurrency(), request.accept());
        return ResponseEntity.status(result.created() ? 201 : 200).body(result.receipt());
    }

    @GetMapping("/me/donations")
    List<WaitlistService.DonationView> donations(@AuthenticationPrincipal Jwt donor) {
        return waitlist.donations(UUID.fromString(donor.getSubject()));
    }

    record WaitlistRequest(@NotBlank String netUsdMinor, @NotBlank String fiatCurrency, @NotNull Boolean accept) {}
}
