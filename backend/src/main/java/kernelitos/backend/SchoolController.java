package kernelitos.backend;

import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class SchoolController {
    private final SchoolRepository schools;

    SchoolController(SchoolRepository schools) {
        this.schools = schools;
    }

    @GetMapping("/api/v1/schools")
    List<SchoolSummary> schools() {
        return schools.findAllByOrderByNameAscIdAsc().stream()
            .map(SchoolSummary::from)
            .toList();
    }

    record SchoolSummary(UUID id, String name, String region, String verificationStatus) {
        static SchoolSummary from(School school) {
            return new SchoolSummary(school.id, school.name, school.region, school.verificationStatus);
        }
    }
}
