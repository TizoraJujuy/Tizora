package kernelitos.backend;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityManager;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Objects;
import org.springframework.data.domain.Sort;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.Set;
import static kernelitos.backend.ApiError.error;

@Service
@Transactional(readOnly = true)
class CampaignService {
    private static final Pattern MARKS = Pattern.compile("\\p{M}+");
    private final CampaignRepository campaigns;
    private final SchoolRepository schools;
    private final CampaignImageService images;
    private final WaitlistService waitlist;
    private final EntityManager entities;
    private final ObjectMapper json;
    private final DevnetVerifier devnet;
    private final Set<String> receiptRefs;

    CampaignService(CampaignRepository campaigns, SchoolRepository schools, CampaignImageService images, WaitlistService waitlist, EntityManager entities, ObjectMapper json, DevnetVerifier devnet,
        @Value("${DEMO_RECEIPT_REFS:DEMO-001}") Set<String> receiptRefs) {
        this.campaigns = campaigns;
        this.schools = schools;
        this.images = images;
        this.waitlist = waitlist;
        this.entities = entities;
        this.json = json;
        this.devnet = devnet;
        this.receiptRefs = receiptRefs;
    }

    List<Map<String, Object>> list(String query, Campaign.Status status) {
        String[] words = query == null || query.isBlank() ? new String[0] : normalized(query).strip().split("(?U)\\s+");
        return campaigns.findAll(Sort.by("id")).stream()
            .filter(Campaign::isPublic)
            .filter(campaign -> status == null || campaign.status == status)
            .filter(campaign -> matches(campaign, words))
            .map(this::summary).toList();
    }

    private boolean matches(Campaign campaign, String[] words) {
        if (words.length == 0) {
            return true;
        }
        String searchable = normalized(campaign.title + " " +
            Objects.toString(campaign.description, "") + " " + campaign.school.name);
        return Arrays.stream(words).allMatch(searchable::contains);
    }

    private String normalized(String value) {
        return MARKS.matcher(Normalizer.normalize(value, Normalizer.Form.NFD)).replaceAll("").toLowerCase(Locale.ROOT);
    }

    @Transactional
    Map<String, Object> create(UUID schoolId, UUID authorId, CampaignController.CreateRequest input) {
        School school = schools.findById(schoolId).orElseThrow(this::forbidden);
        if (!school.isVerified()) {
            throw error(HttpStatus.FORBIDDEN, "FORBIDDEN", "La escuela debe estar verificada");
        }
        Campaign campaign = new Campaign(UUID.randomUUID(), school, title(input.title()),
            description(input.description()), minor(input.goalMinor()), entities.getReference(AppUser.class, authorId));
        waitlist.lockQueue();
        entities.persist(campaign);
        waitlist.assign(campaign);
        return detail(campaign.id);
    }

    @Transactional
    Map<String, Object> update(UUID id, UUID schoolId, CampaignController.UpdateRequest input) {
        Campaign campaign = lock(id);
        requireOwner(campaign, schoolId);
        requireLegacyEdit(campaign);
        requireStatus(campaign, Campaign.Status.OPEN);
        if (input.goalMinor() != null) {
            long goal = minor(input.goalMinor());
            if (goal != campaign.goalMinor && hasDonations(id)) {
                throw error(HttpStatus.CONFLICT, "INVALID_STATE", "La meta solo se puede cambiar antes del primer aporte");
            }
            campaign.goalMinor = goal;
        }
        if (input.title() != null) {
            campaign.title = title(input.title());
        }
        if (input.description() != null) {
            campaign.description = description(input.description());
        }
        campaign.updatedAt = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.MICROS);
        return detail(id);
    }

    @Transactional
    void delete(UUID id, UUID schoolId, boolean admin) {
        Campaign campaign = lock(id);
        if (!admin) {
            requireOwner(campaign, schoolId);
        }
        requireLegacyEdit(campaign);
        requireStatus(campaign, Campaign.Status.OPEN);
        if (hasDonations(id)) {
            throw error(HttpStatus.CONFLICT, "INVALID_STATE", "La campaña tiene aportes registrados");
        }
        entities.remove(campaign);
    }

    private boolean hasDonations(UUID id) {
        return !entities.createQuery("select d.id from Donation d where d.campaign.id = :id", UUID.class)
            .setParameter("id", id).setMaxResults(1).getResultList().isEmpty();
    }

    private void requireOwner(Campaign campaign, UUID schoolId) {
        if (!campaign.school.getId().equals(schoolId)) {
            throw forbidden();
        }
    }

    private void requireLegacyEdit(Campaign campaign) {
        if (campaign.templateKey != null) {
            throw error(HttpStatus.CONFLICT, "INVALID_STATE", "La campaña tiene un presupuesto editorial");
        }
    }

    private ApiError forbidden() {
        return error(HttpStatus.FORBIDDEN, "FORBIDDEN", "Permisos insuficientes");
    }

    private String title(String value) {
        String title = value.strip();
        if (title.length() < 3) {
            throw error(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "El título debe tener entre 3 y 80 caracteres");
        }
        return title;
    }

    private String description(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }

    Map<String, Object> detail(UUID id) {
        Campaign campaign = get(id);
        Map<String, Object> response = summary(campaign);
        response.put("description", campaign.description);
        response.put("images", campaign.templateKey == null
            ? images.list(id) : images.storyLinks(id, "/api/v1/campaigns/"));
        if (campaign.templateKey != null) {
            response.put("templateKey", campaign.templateKey);
            response.put("summary", campaign.summary);
            response.put("expectedImpact", campaign.expectedImpact);
            response.put("closingMessage", campaign.closingMessage);
            response.put("resources", CampaignStoryService.resources(campaign));
        }
        List<Event> timeline = new ArrayList<>();
        entities.createQuery("select d from Donation d where d.campaign.id = :id and (d.idempotencyKey = 'seed' or d.campaignStatusAfter = :funded)", Donation.class)
            .setParameter("id", id).setParameter("funded", Campaign.Status.FUNDED).getResultList()
            .forEach(d -> {
                if (d.idempotencyKey.equals("seed")) {
                    timeline.add(new Event("OPENED", d.creditedAt));
                }
                if (d.campaignStatusAfter == Campaign.Status.FUNDED) {
                    timeline.add(new Event("FUNDED", d.creditedAt));
                }
            });
        if (campaign.createdBy != null) {
            timeline.add(new Event("OPENED", campaign.createdAt));
        }
        expense(id).forEach(e -> timeline.add(new Event("PURCHASED", e.createdAt)));
        if (campaign.deliveryConfirmedAt != null) {
            timeline.add(new Event("DELIVERED", campaign.deliveryConfirmedAt));
        }
        ImpactReport report = findReport(id, 1);
        boolean published = report != null && report.status == ImpactReport.Status.PUBLISHED;
        if (published) {
            timeline.add(new Event("REPORTED", report.publishedAt));
        }
        response.put("report", published ? metadata(report) : null);
        response.put("timeline", timeline.stream().sorted(Comparator.comparing(Event::at)).toList());
        response.put("donorRanking", donorRanking(id));
        return response;
    }

    private List<DonorRank> donorRanking(UUID campaignId) {
        List<Object[]> rows = entities.createQuery(
                "select u.name, sum(d.netUsdMinor), max(d.creditedAt) " +
                "from Donation d join d.donor u " +
                "where d.campaign.id = :id and d.status = 'CREDITED_DEMO' " +
                "and d.idempotencyKey <> 'seed' and u.role = :role " +
                "group by u.id, u.name " +
                "order by sum(d.netUsdMinor) desc, max(d.creditedAt) desc",
                Object[].class)
            .setParameter("id", campaignId)
            .setParameter("role", AppUser.Role.DONOR)
            .getResultList();
        List<DonorRank> ranking = new ArrayList<>(rows.size());
        for (int i = 0; i < rows.size(); i++) {
            Object[] row = rows.get(i);
            ranking.add(new DonorRank(
                i + 1,
                (String) row[0],
                Long.toString(((Number) row[1]).longValue()),
                (Instant) row[2]
            ));
        }
        return ranking;
    }

    Quote quote(UUID id, String currency, String netMinor) {
        requireAvailable(get(id), minor(netMinor));
        return price(currency, netMinor);
    }

    @Transactional
    WriteResult donate(UUID id, UUID donorId, String currency, String netMinor, String acceptedTotal, String key) {
        Campaign campaign = lock(id);
        if (key.equals("seed") || key.startsWith(WaitlistService.ASSIGNMENT_KEY_PREFIX)) {
            throw error(HttpStatus.BAD_REQUEST, "INVALID_KEY", "Clave de idempotencia reservada");
        }
        long net = minor(netMinor);
        long total = minor(acceptedTotal);
        Donation existing = entities.createQuery(
                "select d from Donation d where d.campaign.id = :id and d.idempotencyKey = :key", Donation.class)
            .setParameter("id", id).setParameter("key", key).getResultStream().findFirst().orElse(null);
        if (existing != null) {
            boolean donorMatches = (donorId == null && existing.donor == null) ||
                (donorId != null && existing.donor != null && donorId.equals(existing.donor.getId()));
            if (!donorMatches ||
                !"USD".equals(currency) || existing.netUsdMinor != net || existing.totalMinor() != total) {
                throw error(HttpStatus.CONFLICT, "IDEMPOTENCY_CONFLICT", "La clave ya se usó con otro aporte");
            }
            return new WriteResult(false, donationResult(existing));
        }
        requireAvailable(campaign, net);
        Quote quote = price(currency, netMinor);
        if (Long.parseLong(quote.totalMinor()) != total) {
            throw error(HttpStatus.CONFLICT, "QUOTE_CHANGED", "El total aceptado no coincide con la cotización");
        }
        AppUser donorUser = donorId != null ? entities.getReference(AppUser.class, donorId) : null;
        Donation donation = Donation.credit(campaign, donorUser, net,
            quote, key, credited(id));
        entities.persist(donation);
        return new WriteResult(true, donationResult(donation));
    }

    @Transactional
    Map<String, Object> purchase(UUID id, String description, String amount, String receiptRef) {
        Campaign campaign = lock(id);
        requireStatus(campaign, Campaign.Status.FUNDED);
        if (!receiptRefs.contains(receiptRef)) {
            throw error(HttpStatus.BAD_REQUEST, "INVALID_RECEIPT", "El comprobante no está habilitado para esta evaluación");
        }
        long purchaseAmount = minor(amount);
        if (purchaseAmount > credited(id)) {
            throw error(HttpStatus.CONFLICT, "INSUFFICIENT_FUNDS", "La compra supera el saldo acreditado");
        }
        Expense expense = new Expense(campaign, description, purchaseAmount, receiptRef);
        entities.persist(expense);
        campaign.status = Campaign.Status.PURCHASED;
        return detail(id);
    }

    @Transactional
    Map<String, Object> deliver(UUID id, UUID schoolId, String username) {
        Campaign campaign = lock(id);
        if (!campaign.school.id.equals(schoolId)) {
            throw error(HttpStatus.FORBIDDEN, "SCHOOL_MISMATCH", "La escuela no pertenece a la campaña");
        }
        requireStatus(campaign, Campaign.Status.PURCHASED);
        campaign.deliveryConfirmedAt = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.MICROS);
        campaign.deliveryConfirmedBy = username;
        campaign.status = Campaign.Status.DELIVERED;
        return detail(id);
    }

    @Transactional
    WriteResult generate(UUID id) {
        Campaign campaign = lock(id);
        ImpactReport existing = findReport(id, 1);
        if (existing != null) {
            return new WriteResult(false, metadata(existing));
        }
        requireStatus(campaign, Campaign.Status.DELIVERED);
        Map<String, Object> document = new LinkedHashMap<>();
        document.put("schemaVersion", 1);
        document.put("campaignId", id);
        document.put("currency", "USD");
        document.put("goalMinor", Long.toString(campaign.goalMinor));
        document.put("creditedMinor", Long.toString(credited(id)));
        document.put("expenses", expense(id).stream().map(this::expenseDocument).toList());
        document.put("deliveryConfirmedAt", campaign.deliveryConfirmedAt.toString());
        document.put("version", 1);
        try {
            byte[] bytes = json.writeValueAsBytes(document);
            String hash = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
            ImpactReport report = new ImpactReport(campaign, bytes, hash);
            entities.persist(report);
            return new WriteResult(true, metadata(report));
        } catch (JsonProcessingException | NoSuchAlgorithmException ex) {
            throw new IllegalStateException("No se pudo generar la rendición", ex);
        }
    }

    ImpactReport report(UUID id, int version, boolean admin) {
        ImpactReport report = findReport(id, version);
        if (report == null || (!admin && report.status != ImpactReport.Status.PUBLISHED)) {
            throw error(HttpStatus.NOT_FOUND, "REPORT_NOT_FOUND", "Rendición inexistente");
        }
        return report;
    }

    @Transactional
    Map<String, Object> confirm(UUID id, int version, String signature) {
        Campaign campaign = lock(id);
        ImpactReport report = report(id, version, true);
        if (report.status == ImpactReport.Status.PUBLISHED) {
            if (!signature.equals(report.txSignature)) {
                throw error(HttpStatus.CONFLICT, "CHAIN_PROOF_INVALID", "La rendición ya tiene otra firma");
            }
            return metadata(report);
        }
        requireStatus(campaign, Campaign.Status.DELIVERED);
        DevnetVerifier.Proof proof = devnet.verify(id, version, report.hashHex, signature);
        report.pda = proof.pda();
        report.programId = proof.programId();
        report.txSignature = signature;
        report.publishedAt = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.MICROS);
        report.status = ImpactReport.Status.PUBLISHED;
        campaign.status = Campaign.Status.REPORTED;
        return metadata(report);
    }

    Map<String, Object> metadata(ImpactReport report) {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("campaignId", report.campaign.id);
        response.put("version", report.version);
        response.put("hashHex", report.hashHex);
        response.put("status", report.status);
        response.put("cluster", "devnet");
        response.put("pda", report.pda);
        response.put("signature", report.txSignature);
        response.put("programId", report.programId);
        response.put("createdAt", report.createdAt);
        return response;
    }

    private ImpactReport findReport(UUID id, int version) {
        return entities.createQuery("select r from ImpactReport r where r.campaign.id = :id and r.version = :version",
                ImpactReport.class)
            .setParameter("id", id).setParameter("version", version).getResultStream().findFirst().orElse(null);
    }

    private Map<String, Object> expenseDocument(Expense expense) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("description", expense.description);
        result.put("amountUsdMinor", Long.toString(expense.amountUsdMinor));
        result.put("receiptRef", expense.receiptRef);
        return result;
    }

    private List<Expense> expense(UUID id) {
        return entities.createQuery("select e from Expense e where e.campaign.id = :id order by e.createdAt, e.id",
                Expense.class)
            .setParameter("id", id).getResultList();
    }

    private void requireAvailable(Campaign campaign, long net) {
        requireStatus(campaign, Campaign.Status.OPEN);
        if (net > campaign.goalMinor - credited(campaign.id)) {
            throw error(HttpStatus.CONFLICT, "GOAL_EXCEEDED", "El aporte supera la meta pendiente");
        }
    }

    private void requireStatus(Campaign campaign, Campaign.Status expected) {
        if (campaign.status != expected) {
            throw error(HttpStatus.CONFLICT, "INVALID_STATE", "La campaña debe estar en " + expected);
        }
    }

    static Quote price(String currency, String netMinor) {
        if (!"USD".equals(currency)) {
            throw error(HttpStatus.BAD_REQUEST, "INVALID_CURRENCY", "La moneda admitida para los aportes simulados es USD");
        }
        BigDecimal net = BigDecimal.valueOf(minor(netMinor));
        BigDecimal platformFee = net.multiply(new BigDecimal("0.04")).setScale(0, RoundingMode.HALF_UP);
        BigDecimal processingFee = BigDecimal.valueOf(150);
        return new Quote(net.toPlainString(), currency, net.toPlainString(), platformFee.toPlainString(),
            processingFee.toPlainString(), net.add(platformFee).add(processingFee).toPlainString(), "1", "SIMULATED");
    }

    static long minor(String value) {
        if (value == null || !value.matches("[1-9][0-9]{0,17}")) {
            throw error(HttpStatus.BAD_REQUEST, "INVALID_AMOUNT", "Importe inválido en unidades mínimas");
        }
        return Long.parseLong(value);
    }

    private long credited(UUID id) {
        return entities.createQuery(
                "select coalesce(sum(d.netUsdMinor), 0) from Donation d where d.campaign.id = :id and d.status = 'CREDITED_DEMO'",
                Long.class)
            .setParameter("id", id).getSingleResult();
    }

    private Map<String, Object> donationResult(Donation donation) {
        String net = Long.toString(donation.netUsdMinor);
        Quote quote = new Quote(net, "USD", net, Long.toString(donation.platformFeeMinor),
            Long.toString(donation.processingFeeMinor), Long.toString(donation.totalMinor()), "1", "SIMULATED");
        return Map.of("id", donation.id, "status", donation.status, "creditedMinor",
            Long.toString(donation.creditedMinorAfter), "campaignStatus", donation.campaignStatusAfter, "quote", quote);
    }

    private Map<String, Object> summary(Campaign campaign) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", campaign.id);
        result.put("title", campaign.title);
        result.put("goalMinor", Long.toString(campaign.goalMinor));
        result.put("creditedMinor", Long.toString(credited(campaign.id)));
        result.put("currency", "USD");
        result.put("status", campaign.status);
        result.put("publicationStatus", campaign.publicationStatus == null
            ? Campaign.PublicationStatus.PUBLISHED : campaign.publicationStatus);
        result.put("demo", true);
        result.put("school", Map.of("id", campaign.school.id, "name", campaign.school.name, "region",
            campaign.school.region, "verificationStatus", campaign.school.verificationStatus));
        return result;
    }

    private Campaign get(UUID id) {
        return campaigns.findById(id).filter(Campaign::isPublic).orElseThrow(this::notFound);
    }

    private Campaign lock(UUID id) {
        return campaigns.lock(id).filter(Campaign::isPublic).orElseThrow(this::notFound);
    }

    private ApiError notFound() {
        return error(HttpStatus.NOT_FOUND, "CAMPAIGN_NOT_FOUND", "Campaña inexistente");
    }

    record Quote(String netUsdMinor, String fiatCurrency, String netFiatMinor, String platformFeeMinor,
                 String processingFeeMinor, String totalMinor, String quoteRate, String mode) {}
    record Event(String type, Instant at) {}
    record DonorRank(int rank, String donorName, String totalMinor, Instant donatedAt) {}
    record WriteResult(boolean created, Map<String, Object> body) {}
}
