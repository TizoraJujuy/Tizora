package kernelitos.backend;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface SchoolRepository extends JpaRepository<School, UUID> {
    List<School> findAllByOrderByNameAscIdAsc();
}
