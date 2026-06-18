package SmartShala.SmartShala.Controller;

import SmartShala.SmartShala.Entities.*;
import SmartShala.SmartShala.Service.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import SmartShala.SmartShala.Repository.StudentRepository;

@RestController
@RequestMapping("admin")
@CrossOrigin
public class AdminController {

    @Autowired
    AdminService adminService;

    @Autowired
    TestService testService;

    @Autowired
    ClassroomService classroomService;

    @Autowired
    StudentService studentService;

    @Autowired
    ExcelDataExtractorStudent excelDataExtractorStudent;

    @Autowired
    DTOtraforms dtOtraforms;

    @Autowired
    MailService mailService;

    @Autowired
    StudentRepository studentRepository;


    @PostMapping(value = "register/teacher", consumes = "multipart/form-data")
    public ResponseEntity<?> registerTeacher(
            @RequestParam("id") int id,
            @RequestParam("name") String name,
            @RequestPart("photo") MultipartFile photo,
            @RequestParam("address") String address,
            @RequestParam("gender") String gender,
            @RequestParam("age") int age,
            @RequestParam("email") String email) {
        try {
            if (gender == null || gender.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Gender cannot be empty"));
            }
            Teacher teacher = new Teacher();
            teacher.setTeacherId(id);
            teacher.setName(name);
            teacher.setAge(age);
            teacher.setGender(gender.charAt(0));
            teacher.setPhoto(PhotoEncoder.encodePhotoToBase64(photo));
            teacher.setAddress(address);
            teacher.setEmail(email);
            Teacher saved = adminService.registerTeacher(teacher);
            saved.setPhoto(null);
            return ResponseEntity.ok(saved);
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Photo processing failed", "message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to register teacher", "message", e.getMessage()));
        }
    }


    @PostMapping(value = "register/student", consumes = "multipart/form-data")
    public ResponseEntity<?> registerStudent(
            @RequestParam("photo") MultipartFile photo,
            @RequestParam("name") String name,
            @RequestParam("enrollmentNumber") int enrollmentNumber,
            @RequestParam("class") int Class,
            @RequestParam("gender") String gender,
            @RequestParam("age") int age,
            @RequestParam("address") String address,
            @RequestParam("email") String email) {
        try {
            // Validation
            if (gender == null || gender.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Gender cannot be empty"));
            }
            if (photo == null || photo.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Profile photo is required"));
            }
            String enrollStr = String.valueOf(enrollmentNumber);
            if (enrollStr.length() != 7) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Enrollment number must be exactly 7 digits. Got: " + enrollStr));
            }

            // Classroom lookup — name format "class1", "class2", etc.
            String classroomName = "class" + Class;
            Classroom classroom = classroomService.getClassRoomByName(classroomName);
            if (classroom == null) {
                // Try capitalized variant
                classroom = classroomService.getClassRoomByName("Class" + Class);
            }
            if (classroom == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of(
                            "error", "Classroom '" + classroomName + "' not found in database.",
                            "hint", "Please create classroom '" + classroomName + "' first via 'Add Classroom'."
                        ));
            }

            // Duplicate enrollment number check
            if (studentRepository.existsById(enrollmentNumber)) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("error", "Student with enrollment number " + enrollmentNumber + " already exists."));
            }

            Student student = new Student();
            student.setStudentId(enrollmentNumber);
            student.setAge(age);
            student.setAddress(address);
            student.setClassroom(classroom);
            student.setName(name);
            student.setEmail(email);
            student.setGender(gender.charAt(0));
            student.setPhoto(PhotoEncoder.encodePhotoToBase64(photo));

            Student saved = adminService.registerStudent(student);
            saved.setPhoto(null);
            return ResponseEntity.ok(Map.of(
                "status", "success",
                "message", "Student registered successfully. Credentials sent to " + email,
                "studentId", saved.getStudentId(),
                "name", saved.getName()
            ));
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Photo processing failed", "message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to register student", "message",
                            e.getMessage() != null ? e.getMessage() : "Unknown error"));
        }
    }

    // POST upload Excel sheet to bulk register teachers
    @PostMapping("/register/uploadTeachersExcelSheet")
    public ResponseEntity<?> uploadTeachersExcelSheet(@RequestParam("excel") MultipartFile multipartFile) {
        try {
            String filename = multipartFile.getOriginalFilename();
            if (filename == null || !filename.toLowerCase().endsWith(".xlsx")) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("error", "Only .xlsx file is allowed"));
            }
            List<Teacher> extractedTeachers = ExcelDataExtractorTeacher.getListOfTeachers(multipartFile);
            List<Teacher> teachers = adminService.registerTeachers(extractedTeachers);
            teachers.forEach(t -> t.setPhoto(null));
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "count", teachers.size(),
                    "data", teachers
            ));
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to process Excel file", "message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Something went wrong", "message", e.getMessage()));
        }
    }

    // POST upload Excel sheet to bulk register students
    @PostMapping("/register/uploadStudentsExcelSheet")
    public ResponseEntity<?> uploadStudentsExcelSheet(@RequestParam("excel") MultipartFile multipartFile) {
        try {
            String filename = multipartFile.getOriginalFilename();
            if (filename == null || !filename.toLowerCase().endsWith(".xlsx")) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Only .xlsx file allowed"));
            }
            List<Student> students = excelDataExtractorStudent.getListOfStudent(multipartFile);
            List<Student> saved = adminService.registerStudents(students);
            saved.forEach(s -> s.setPhoto(null));
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "count", saved.size(),
                    "data", saved
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    // POST create a new classroom
    @PostMapping("addClassroom")
    public ResponseEntity<?> addClassroom(@RequestBody Classroom classroom) {
        try {
            Classroom saved = classroomService.addClassroom(classroom);
            return ResponseEntity.ok(saved);
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to create classroom folder on Drive", "message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to add classroom", "message", e.getMessage()));
        }
    }

    // POST add a subject to a classroom
    @PostMapping("/addSubject")
    public ResponseEntity<?> addSubject(@RequestBody Subject subject, @RequestParam("class") String Class) {
        try {
            List<Subject> subjects = adminService.addSubject(subject, Class);
            return ResponseEntity.ok(subjects);
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to create subject folder on Drive", "message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to add subject", "message", e.getMessage()));
        }
    }

    // POST assign a teacher to a subject in a classroom
    @PostMapping("assignTeacher")
    public ResponseEntity<?> assignSubject(
            @RequestParam int teacherId,
            @RequestParam int subCode,
            @RequestParam String className) {
        try {
            Subject subject = adminService.assign(subCode, teacherId, className);
            Map<String, Object> resp = new HashMap<>();
            resp.put("subCode", subject.getSubCode());
            resp.put("name", subject.getName());
            resp.put("teacherId", teacherId);
            resp.put("className", className);
            return ResponseEntity.ok(resp);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    // GET admin home - admin info + list of classroom names
    @GetMapping("/home")
    public ResponseEntity<?> adminHome() {
        try {
            Admin admin = new Admin();
            admin.setName("admin1");
            List<Classroom> classrooms = classroomService.getAllClassrooms();
            List<String> classroomNames = classrooms.stream()
                    .map(Classroom::getName)
                    .toList();
            return ResponseEntity.ok(Map.of(
                    "admin", admin,
                    "classrooms", classroomNames
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to load admin home", "message", e.getMessage()));
        }
    }

    // GET classroom details: students and subjects
    @GetMapping("/getClassDetails")
    public ResponseEntity<?> getClassDto(@RequestParam("name") String name) {
        try {
            Classroom classroom = classroomService.getClassRoomByName(name);
            if (classroom == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("error", "Classroom not found", "name", name));
            }
            ClassDto classDto = new ClassDto();
            classDto.setStudentDtos(DTOtraforms.getStudentDto(classroom.getStudents()));
            classDto.setSubjectDtos(dtOtraforms.subjectDto(classroom.getSubjects()));
            return ResponseEntity.ok(classDto);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to fetch class details", "message", e.getMessage()));
        }
    }

    // GET list of all teachers (id + name only)
    @GetMapping("/getAllTeachers")
    public ResponseEntity<?> getAllTeacher() {
        try {
            return ResponseEntity.ok(DTOtraforms.getTeacherDtos(adminService.getAllTeachers()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to fetch teachers", "message", e.getMessage()));
        }
    }

    // POST send notification email to all students of a class
    @PostMapping("/sendToClass")
    public ResponseEntity<?> sendToClass(
            @RequestParam("classname") String className,
            @RequestBody Map<String, String> body) {
        try {
            String message = body.get("message");
            if (message == null || message.trim().isEmpty()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("error", "Message cannot be empty"));
            }
            Classroom classroom = classroomService.getClassRoomByName(className);
            if (classroom == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("error", "Classroom not found", "name", className));
            }
            int sent = 0;
            for (Student student : classroom.getStudents()) {
                if (student.getEmail() != null && !student.getEmail().isEmpty()) {
                    mailService.sendClassNotification(student.getEmail(), className, message);
                    sent++;
                }
            }
            return ResponseEntity.ok(Map.of("status", "success", "emailsSent", sent));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to send emails", "message", e.getMessage()));
        }
    }

    // POST send notification email to all teachers
    @PostMapping("/sendToTeachers")
    public ResponseEntity<?> sendToTeachers(@RequestBody Map<String, String> body) {
        try {
            String message = body.get("message");
            if (message == null || message.trim().isEmpty()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("error", "Message cannot be empty"));
            }
            List<Teacher> teachers = adminService.getAllTeachers();
            int sent = 0;
            for (Teacher teacher : teachers) {
                if (teacher.getEmail() != null && !teacher.getEmail().isEmpty()) {
                    mailService.sendTeacherNotification(teacher.getEmail(), teacher.getName(), message);
                    sent++;
                }
            }
            return ResponseEntity.ok(Map.of("status", "success", "emailsSent", sent));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to send emails", "message", e.getMessage()));
        }
    }

    // POST send notification email to all students across all classes
    @PostMapping("/sendToStudents")
    public ResponseEntity<?> sendToStudents(@RequestBody Map<String, String> body) {
        try {
            String message = body.get("message");
            if (message == null || message.trim().isEmpty()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("error", "Message cannot be empty"));
            }
            List<Student> students = studentRepository.findAll();
            int sent = 0;
            for (Student student : students) {
                if (student.getEmail() != null && !student.getEmail().isEmpty()) {
                    mailService.sendStudentNotification(student.getEmail(), student.getName(), message);
                    sent++;
                }
            }
            return ResponseEntity.ok(Map.of("status", "success", "emailsSent", sent));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to send emails", "message", e.getMessage()));
        }
    }
}
