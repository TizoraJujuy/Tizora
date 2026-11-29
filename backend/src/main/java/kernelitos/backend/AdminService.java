package kernelitos.backend;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import java.math.BigDecimal;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import static kernelitos.backend.ApiError.error;

@Service
@Transactional(readOnly = true)
class AdminService {
    enum VerificationDecision { VERIFIED, REJECTED }

    private final EntityManager entities;
    private final SchoolRepository schools;

    AdminService(EntityManager entities, SchoolRepository schools) {
        this.entities = entities;
        this.schools = schools;
    }

    List<UserSummary> users() {
        return entities.createQuery("""
            select u.id, u.email, u.name, u.role, s.id
            from AppUser u left join u.school s
            order by u.email, u.id
            """, UserSummary.class).getResultList();
    }

    List<SchoolController.SchoolSummary> schools() {
        return schools.findAllByOrderByNameAscIdAsc().stream().map(SchoolController.SchoolSummary::from).toList();
    }

    @Transactional
    SchoolController.SchoolSummary verify(UUID schoolId, VerificationDecision decision) {
        School school = entities.find(School.class, schoolId, LockModeType.PESSIMISTIC_WRITE);
        if (school == null) {
            throw error(HttpStatus.NOT_FOUND, "SCHOOL_NOT_FOUND", "Escuela inexistente");
        }
        if (!decision.name().equals(school.verificationStatus)) {
            if (!"PENDING".equals(school.verificationStatus)) {
                throw error(HttpStatus.CONFLICT, "INVALID_STATE", "La escuela debe estar pendiente de verificación");
            }
            school.verificationStatus = decision.name();
        }
        return SchoolController.SchoolSummary.from(school);
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    Stats stats() {
        Map<Campaign.Status, Long> counts = new EnumMap<>(Campaign.Status.class);
        for (Campaign.Status status : Campaign.Status.values()) {
            counts.put(status, 0L);
        }
        entities.createQuery("""
                select c.status, count(c) from Campaign c
                where c.publicationStatus is null or c.publicationStatus = :published
                group by c.status
                """, Object[].class)
            .setParameter("published", Campaign.PublicationStatus.PUBLISHED)
            .getResultList().forEach(row -> counts.put((Campaign.Status) row[0], (Long) row[1]));
        BigDecimal credited = entities.createQuery("""
            select sum(cast(d.netUsdMinor as BigDecimal)) from Donation d where d.status = 'CREDITED_DEMO'
            """, BigDecimal.class).getSingleResult();
        return new Stats(counts, credited == null ? "0" : credited.toBigIntegerExact().toString(), "USD");
    }

    record UserSummary(UUID id, String email, String name, AppUser.Role role, UUID schoolId) {}
    record Stats(Map<Campaign.Status, Long> campaignsByStatus, String totalCreditedMinor, String currency) {}
}
