package SmartShala.SmartShala.Repository;

import SmartShala.SmartShala.Entities.Subject;
import jakarta.transaction.Transactional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.data.repository.query.Param;

import java.util.List;

@EnableJpaRepositories
public interface SubjectRepository extends JpaRepository<Subject, Integer> {


    @Query("SELECT s FROM Subject s WHERE s.teacher.teacherId = :teacherId")
    List<Subject> findByTeacherId(@Param("teacherId") int teacherId);

}
