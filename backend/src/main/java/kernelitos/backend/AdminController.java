package kernelitos.backend;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin")
class AdminController {
    private final AdminService admin;

    AdminController(AdminService admin) {
        this.admin = admin;
    }

    @GetMapping("/users")
    ResponseEntity<List<AdminService.UserSummary>> users() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(admin.users());
    }

    @GetMapping("/schools")
    List<SchoolController.SchoolSummary> schools() {
        return admin.schools();
    }

    @PatchMapping("/schools/{id}/verification")
    SchoolController.SchoolSummary verify(@PathVariable UUID id, @Valid @RequestBody VerificationRequest request) {
        return admin.verify(id, request.verificationStatus());
    }

    @GetMapping("/stats")
    AdminService.Stats stats() {
        return admin.stats();
    }

    record VerificationRequest(@NotNull AdminService.VerificationDecision verificationStatus) {}
}
