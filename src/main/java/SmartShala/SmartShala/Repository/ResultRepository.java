package SmartShala.SmartShala.Repository;

import SmartShala.SmartShala.Entities.Result;
import SmartShala.SmartShala.Entities.Test;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@EnableJpaRepositories
public interface ResultRepository extends JpaRepository<Result, Integer> {

    Optional<Result> findByStudentIdAndTest(int studentId, Test test);


    Optional<Result> findByStudentIdAndTest_Id(int studentId, int testId);


    List<Result> findByTest_Id(int testId);


    List<Result> findAllByStudentIdAndTest_Id(int studentId, int testId);


    @Modifying
    @Transactional
    @Query("DELETE FROM Result r WHERE r.id NOT IN " +
           "(SELECT MIN(r2.id) FROM Result r2 WHERE r2.test.id = :testId GROUP BY r2.studentId) " +
           "AND r.test.id = :testId")
    void deleteDuplicateResultsForTest(@Param("testId") int testId);
}
