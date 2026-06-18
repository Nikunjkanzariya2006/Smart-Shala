package SmartShala.SmartShala.Service;

import SmartShala.SmartShala.Entities.Subject;
import SmartShala.SmartShala.Entities.Teacher;
import SmartShala.SmartShala.Repository.SubjectRepository;
import SmartShala.SmartShala.Repository.TeacherRepository;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TeacherService {

    @Autowired
    TeacherRepository teacherRepository;

    @Autowired
    SubjectRepository subjectRepository;

    // @Transactional ensures LAZY collections (subjects, classrooms) load within the session
    @Transactional
    public Teacher getTeacher(int id) {
        Teacher teacher = teacherRepository.findById(id).orElse(null);
        if (teacher == null) return null;

        // Force-initialize lazy collections while still in transaction
        teacher.getSubjects().size();
        teacher.getClassrooms().size();

        return teacher;
    }

    // Direct DB query — guaranteed to return subjects regardless of lazy loading
    public List<Subject> getSubjectsByTeacherId(int teacherId) {
        return subjectRepository.findByTeacherId(teacherId);
    }
}
