package SmartShala.SmartShala.Service;

import jakarta.annotation.PostConstruct;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class AnswerSchemaMigrationService {

    private final JdbcTemplate jdbcTemplate;

    public AnswerSchemaMigrationService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostConstruct
    public void widenAnswerTextColumns() {
        alterColumnIfNeeded("answer_theory_answers", "theory_answers");
        alterColumnIfNeeded("answer_mcq_answers", "mcq_answers");
        alterColumnIfNeeded("answer_raw_theory_answers", "raw_theory_answers");
    }

    private void alterColumnIfNeeded(String tableName, String columnName) {
        try {
            jdbcTemplate.execute(String.format(
                    "ALTER TABLE IF EXISTS %s ALTER COLUMN %s TYPE TEXT",
                    tableName, columnName
            ));
            System.out.println("Adjusted schema: " + tableName + "." + columnName + " -> TEXT");
        } catch (Exception ex) {
            System.out.println("Schema check skipped for " + tableName + "." + columnName + ": " + ex.getMessage());
        }
    }
}
