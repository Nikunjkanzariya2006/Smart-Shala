package SmartShala.SmartShala;

import SmartShala.SmartShala.Entities.Admin;
import SmartShala.SmartShala.Entities.Classroom;
import SmartShala.SmartShala.Entities.Student;
import SmartShala.SmartShala.Entities.Subject;
import SmartShala.SmartShala.Entities.Teacher;
import SmartShala.SmartShala.Repository.AdminRepo;
import SmartShala.SmartShala.Repository.ClassRepo;
import SmartShala.SmartShala.Repository.StudentRepository;
import SmartShala.SmartShala.Repository.SubjectRepository;
import SmartShala.SmartShala.Repository.TeacherRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
public class DataSeeder implements CommandLineRunner {

    @Autowired
    private AdminRepo adminRepo;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {

        Optional<Admin> adminOpt = adminRepo.findByUsername("admin");
        if (adminOpt.isEmpty()) {
            Admin admin = new Admin();
            admin.setId(1);
            admin.setName("Administrator");
            admin.setUsername("admin");
            admin.setPassword(passwordEncoder.encode("admin123"));
            adminRepo.save(admin);
            System.out.println("=================================================");
            System.out.println("Default admin created:");
            System.out.println("  Username : admin");
            System.out.println("  Password : admin123");
            System.out.println("  IMPORTANT: Change password after first login!");
            System.out.println("=================================================");
        }

    }

}
