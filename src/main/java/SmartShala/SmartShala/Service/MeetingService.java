package SmartShala.SmartShala.Service;

import SmartShala.SmartShala.Entities.Classroom;
import SmartShala.SmartShala.Entities.Student;
import SmartShala.SmartShala.Entities.Teacher;
import SmartShala.SmartShala.Repository.TeacherRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class MeetingService {

    @Autowired
    MailService mailService;

    @Autowired
    TeacherRepository teacherRepository;

    private final ThreadPoolTaskScheduler taskScheduler;

    public MeetingService() {
        this.taskScheduler = new ThreadPoolTaskScheduler();
        this.taskScheduler.setPoolSize(10);
        this.taskScheduler.setThreadNamePrefix("TaskScheduler-");
        this.taskScheduler.initialize();
    }

    public String notifyMeetingService(String meetingId, List<String> recipientEmails) {
        if (recipientEmails == null || recipientEmails.isEmpty()) {
            throw new IllegalArgumentException("At least one recipient email is required for meeting notification.");
        }

        recipientEmails.forEach(email -> mailService.sendMeetingInvite(email, meetingId));
        return "success";
    }

    public void scheduleTask(LocalDateTime scheduledTime, String meetingId, List<String> recipientEmails) {
        Date date = Date.from(scheduledTime.atZone(ZoneId.systemDefault()).toInstant());
        taskScheduler.schedule(() -> {
            if (recipientEmails != null) {
                recipientEmails.forEach(email -> mailService.sendMeetingReminder(email, meetingId, scheduledTime));
            }
        }, date);
    }

    // Fetch all student emails from all classrooms of a teacher
    public List<String> getAllStudentEmailsByTeacher(int teacherId) {
        Teacher teacher = teacherRepository.findById(teacherId).orElse(null);
        if (teacher == null) {
            throw new IllegalArgumentException("Teacher not found with id: " + teacherId);
        }

        List<String> emails = new ArrayList<>();
        for (Classroom classroom : teacher.getClassrooms()) {
            for (Student student : classroom.getStudents()) {
                if (student.getEmail() != null && !student.getEmail().isBlank()) {
                    emails.add(student.getEmail().trim());
                }
            }
        }
        return emails.stream().distinct().collect(Collectors.toList());
    }

    public String notifyMeetingAllStudents(int teacherId, String meetingId) {
        List<String> emails = getAllStudentEmailsByTeacher(teacherId);
        if (emails.isEmpty()) {
            throw new IllegalArgumentException("No students found for this teacher.");
        }
        emails.forEach(email -> mailService.sendMeetingInvite(email, meetingId));
        return "success";
    }

    public void scheduleTaskAllStudents(int teacherId, LocalDateTime scheduledTime, String meetingId) {
        List<String> emails = getAllStudentEmailsByTeacher(teacherId);
        if (emails.isEmpty()) {
            throw new IllegalArgumentException("No students found for this teacher.");
        }
        Date date = Date.from(scheduledTime.atZone(ZoneId.systemDefault()).toInstant());
        taskScheduler.schedule(() -> {
            emails.forEach(email -> mailService.sendMeetingReminder(email, meetingId, scheduledTime));
        }, date);
    }
}
