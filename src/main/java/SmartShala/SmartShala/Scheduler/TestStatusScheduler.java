package SmartShala.SmartShala.Scheduler;

import SmartShala.SmartShala.Entities.Test;
import SmartShala.SmartShala.Repository.TestRepository;
import SmartShala.SmartShala.Service.TestService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class TestStatusScheduler {

    @Autowired
    private TestRepository testRepository;

    @Autowired
    private TestService testService;


    @Scheduled(cron = "0 * * * * *")
    @Transactional
    public void reconcileStatuses() {
        List<Test> tests = testRepository.findAll();
        Instant now = Instant.now();
        for (Test t : tests) {
            try {
                String computed = testService.computeStatus(t);
                String persisted = t.getStatus() == null ? "upcoming" : t.getStatus();
                if ("complete".equalsIgnoreCase(computed) && !"complete".equalsIgnoreCase(persisted) && !"checked".equalsIgnoreCase(persisted)) {
                    try { testService.changeStatusComplete(t.getId()); } catch (Exception e) { e.printStackTrace(); }
                } else if ("active".equalsIgnoreCase(computed) && !"active".equalsIgnoreCase(persisted)) {
                    testService.changeStatusActive(t.getId());
                }
            } catch (Exception e) {
                e.printStackTrace();
            }
        }
    }
}

