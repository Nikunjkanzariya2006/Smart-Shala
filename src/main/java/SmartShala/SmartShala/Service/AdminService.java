package SmartShala.SmartShala.Service;

import SmartShala.SmartShala.Entities.Classroom;
import SmartShala.SmartShala.Entities.Student;
import SmartShala.SmartShala.Entities.Subject;
import SmartShala.SmartShala.Entities.Teacher;
import SmartShala.SmartShala.Repository.ClassRepo;
import SmartShala.SmartShala.Repository.StudentRepository;
import SmartShala.SmartShala.Repository.SubjectRepository;
import SmartShala.SmartShala.Repository.TeacherRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.List;

@Service
public class AdminService {

    @Autowired
    StudentRepository studentRepository;

    @Autowired
    SubjectRepository subjectRepository;

    @Autowired
    ClassRepo classRepo;

    @Autowired
    TeacherRepository teacherRepository;

    @Autowired
    ClassroomService classroomService;

    @Autowired
    PasswordEncoder passwordEncoder;

    @Autowired
    MailService mailService;

    // ── Password generator ─────────────────────────────────────────────────
    private static final String PASSWORD_CHARS =
            "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$!";
    private static final int PASSWORD_LENGTH = 10;

    private String generateRandomPassword() {
        SecureRandom rng = new SecureRandom();
        StringBuilder sb = new StringBuilder(PASSWORD_LENGTH);
        for (int i = 0; i < PASSWORD_LENGTH; i++) {
            sb.append(PASSWORD_CHARS.charAt(rng.nextInt(PASSWORD_CHARS.length())));
        }
        return sb.toString();
    }

    // ── Single Teacher registration ────────────────────────────────────────
    public Teacher registerTeacher(Teacher teacher) {
        String rawPassword = generateRandomPassword();
        teacher.setPassword(passwordEncoder.encode(rawPassword));

        Teacher saved = teacherRepository.save(teacher);

        // Send credentials mail if email is available
        if (saved.getEmail() != null && !saved.getEmail().isEmpty()) {
            try {
                mailService.sendCredentials(
                        saved.getEmail(),
                        saved.getName(),
                        "Teacher",
                        String.valueOf(saved.getTeacherId()),
                        rawPassword
                );
            } catch (Exception e) {
                System.out.println("Warning: Could not send credentials mail to teacher "
                        + saved.getTeacherId() + ": " + e.getMessage());
            }
        }

        return saved;
    }

    // ── Single Student registration ────────────────────────────────────────
    public Student registerStudent(Student student) {
        String rawPassword = generateRandomPassword();
        student.setPassword(passwordEncoder.encode(rawPassword));

        Student saved = studentRepository.save(student);

        // Send credentials mail if email is available
        if (saved.getEmail() != null && !saved.getEmail().isEmpty()) {
            try {
                mailService.sendCredentials(
                        saved.getEmail(),
                        saved.getName(),
                        "Student",
                        String.valueOf(saved.getStudentId()),
                        rawPassword
                );
            } catch (Exception e) {
                System.out.println("Warning: Could not send credentials mail to student "
                        + saved.getStudentId() + ": " + e.getMessage());
            }
        }

        return saved;
    }

    // ── Bulk Teacher registration ─────────────────────────────────────────
    public List<Teacher> registerTeachers(List<Teacher> teachers) {
        List<Teacher> savedList = new ArrayList<>();
        for (Teacher teacher : teachers) {
            try {
                savedList.add(registerTeacher(teacher));
            } catch (Exception e) {
                System.out.println("Error saving teacher " + teacher.getTeacherId() + ": " + e.getMessage());
            }
        }
        return savedList;
    }

    // ── Bulk Student registration ─────────────────────────────────────────
    public List<Student> registerStudents(List<Student> students) {
        List<Student> savedList = new ArrayList<>();
        for (Student student : students) {
            try {
                savedList.add(registerStudent(student));
            } catch (Exception e) {
                System.out.println("Error saving student " + student.getStudentId() + ": " + e.getMessage());
            }
        }
        return savedList;
    }

    public String sendMail() {
        return "";
    }

    // ── Subject assignment ────────────────────────────────────────────────
    public Subject assign(int subCode, int teacherId, String className) {

        Teacher teacher = teacherRepository.findById(teacherId)
                .orElseThrow(() -> new RuntimeException("Teacher not found"));

        Classroom classroom = classRepo.findByName(className)
                .orElseThrow(() -> new RuntimeException("Classroom not found"));

        if (!classroom.getTeachers().contains(teacher)) {
            classroom.getTeachers().add(teacher);
            classRepo.save(classroom);
        }

        Subject subject = subjectRepository.findById(subCode)
                .orElseThrow(() -> new RuntimeException("Subject not found"));

        subject.setTeacher(teacher);

        Subject saved = subjectRepository.save(subject);

        // Detach heavy relations to avoid circular JSON
        saved.setTeacher(null);
        saved.setClassroom(null);

        return saved;
    }

    public List<Teacher> getAllTeachers() {
        return teacherRepository.findAll();
    }

    public List<Subject> addSubject(Subject subject, String className) throws IOException {
        Classroom classroom = classroomService.getClassRoomByName(className);
        Subject subject1 = new Subject();
        subject1.setName(subject.getName());
        subject1.setSubCode(subject.getSubCode());

        boolean subjectExists = classroom.getSubjects().stream()
                .anyMatch(existingSubject -> existingSubject.getSubCode() == subject1.getSubCode());

        subject1.setClassroom(classroom);

        if (!subjectExists) {
            classroom.getSubjects().add(subject1);
        }

        classroomService.updateClassroom(classroom);
        GoogleDriveService.createSubjectFolder(className, subject1.getName());
        return classroomService.getClassRoomByName(classroom.getName()).getSubjects();
    }
}
