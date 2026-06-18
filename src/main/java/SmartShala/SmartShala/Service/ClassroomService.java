package SmartShala.SmartShala.Service;

import SmartShala.SmartShala.Entities.Classroom;
import SmartShala.SmartShala.Repository.ClassRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.List;

@Service
public class ClassroomService {

    @Autowired
    ClassRepo classRepo;

    public Classroom getClassRoomById(int id) {
        return classRepo.findById(id).orElse(null);
    }

    public Classroom getClassRoomByName(String name) {
        return classRepo.findByName(name).orElse(null);
    }

    public Classroom addClassroom(Classroom classroom) throws IOException {
        GoogleDriveService.createClassFolder(classroom.getName());
        return classRepo.save(classroom);
    }

    public Classroom updateClassroom(Classroom classroom) throws IOException {
        return classRepo.save(classroom);
    }

    public List<Classroom> getAllClassrooms() {
        return classRepo.findAll();
    }
}
