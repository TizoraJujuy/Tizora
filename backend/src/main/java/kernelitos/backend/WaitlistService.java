package kernelitos.backend;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static kernelitos.backend.ApiError.error;

@Service
@Transactional(readOnly = true)
class WaitlistService {
    static final String ASSIGNMENT_KEY_PREFIX = "waitlist-";
    private static final String WAITING_MESSAGE = "aporte registrado, en espera de una nueva campaña";
    private final EntityManager entities;

    WaitlistService(EntityManager entities) {
        this.entities = entities;
    }

    Availability availability() {
        Object[] counts = entities.createQuery("""
            select count(c), coalesce(sum(case when c.status = :open then 1L else 0L end), 0L)
            from Campaign c where c.publicationStatus is null or c.publicationStatus = :published
            """, Object[].class).setParameter("open", Campaign.Status.OPEN)
            .setParameter("published", Campaign.PublicationStatus.PUBLISHED).getSingleResult();
        long openCampaigns = (Long) counts[1];
        return new Availability(openCampaigns, (Long) counts[0] > 0 && openCampaigns == 0);
    }

    @Transactional
    Submission submit(UUID donorId, String key, String amount, String currency, boolean accept) {
        var quote = CampaignService.price(currency, amount);
        if (!accept) {
            return new Submission(false, new Receipt(null, "DECLINED", null));
        }

        long net = CampaignService.minor(amount);
        lockQueue();
        var existing = entities.createQuery("""
            select w from WaitlistedDonation w left join fetch w.assignedDonation
            where w.donor.id = :donorId and w.idempotencyKey = :key
            """, WaitlistedDonation.class).setParameter("donorId", donorId).setParameter("key", key)
            .getResultList().stream().findFirst().orElse(null);
        if (existing != null) {
            if (net != existing.netUsdMinor || !quote.fiatCurrency().equals(existing.fiatCurrency)) {
                throw error(HttpStatus.CONFLICT, "IDEMPOTENCY_CONFLICT", "La clave ya se usó con otro aporte");
            }
            return new Submission(false, receipt(existing));
        }

        if (!availability().allFunded()) {
            throw error(HttpStatus.CONFLICT, "WAITLIST_UNAVAILABLE", "La lista de espera requiere que todas las campañas estén financiadas");
        }
        long position = entities.createQuery(
                "select coalesce(max(w.queuePosition), 0L) from WaitlistedDonation w", Long.class).getSingleResult() + 1;
        var waiting = new WaitlistedDonation(entities.getReference(AppUser.class, donorId),
            position, key, net, quote.fiatCurrency());
        entities.persist(waiting);
        return new Submission(true, receipt(waiting));
    }

    void lockQueue() {
        // The original seed school provides a stable row shared by every application instance.
        if (entities.find(School.class, DemoSeed.SCHOOL_ID, LockModeType.PESSIMISTIC_WRITE) == null) {
            throw error(HttpStatus.SERVICE_UNAVAILABLE, "WAITLIST_UNAVAILABLE", "La lista de espera no está disponible");
        }
    }

    void assign(Campaign campaign) {
        long credited = 0;
        try (var rows = entities.createQuery("""
            select w from WaitlistedDonation w where w.status = :waiting order by w.queuePosition
            """, WaitlistedDonation.class).setParameter("waiting", WaitlistedDonation.Status.WAITING)
            .setHint("org.hibernate.fetchSize", 50).getResultStream()) {
            var pending = rows.iterator();
            while (credited < campaign.goalMinor && pending.hasNext()) {
                WaitlistedDonation row = pending.next();
                if (row.netUsdMinor > campaign.goalMinor - credited) {
                    break;
                }
                var quote = CampaignService.price(row.fiatCurrency, Long.toString(row.netUsdMinor));
                Donation donation = Donation.credit(campaign, row.donor, row.netUsdMinor, quote,
                    ASSIGNMENT_KEY_PREFIX + row.id, credited);
                entities.persist(donation);
                row.assign(donation);
                credited = donation.creditedMinorAfter;
            }
        }
    }

    List<DonationView> donations(UUID donorId) {
        List<DonationView> direct = entities.createQuery("""
            select d from Donation d where d.donor.id = :donorId
            and not exists (select w.id from WaitlistedDonation w where w.assignedDonation.id = d.id)
            """, Donation.class).setParameter("donorId", donorId).getResultList().stream()
            .map(d -> new DonationView(d.id, d.status, d.campaignId(), Long.toString(d.netUsdMinor),
                "USD", d.creditedAt, null)).toList();
        List<DonationView> queued = entities.createQuery("""
            select w from WaitlistedDonation w left join fetch w.assignedDonation where w.donor.id = :donorId
            """, WaitlistedDonation.class).setParameter("donorId", donorId).getResultList().stream()
            .map(w -> new DonationView(w.id, w.status.name(), assignedCampaign(w), Long.toString(w.netUsdMinor),
                w.fiatCurrency, w.createdAt, w.status == WaitlistedDonation.Status.WAITING ? WAITING_MESSAGE : null))
            .toList();
        return Stream.concat(direct.stream(), queued.stream())
            .sorted(Comparator.comparing(DonationView::createdAt).reversed().thenComparing(DonationView::id))
            .toList();
    }

    private Receipt receipt(WaitlistedDonation row) {
        return new Receipt(row.id, row.status.name(), row.status == WaitlistedDonation.Status.WAITING ? WAITING_MESSAGE : null);
    }

    private UUID assignedCampaign(WaitlistedDonation row) {
        return row.assignedDonation == null ? null : row.assignedDonation.campaignId();
    }

    record Availability(long openCampaigns, boolean allFunded) {}
    record Receipt(UUID id, String status, String message) {}
    record Submission(boolean created, Receipt receipt) {}
    record DonationView(UUID id, String status, UUID campaignId, String netUsdMinor, String fiatCurrency,
                       Instant createdAt, String message) {}
}
