package SmartShala.SmartShala.Controller;

import SmartShala.SmartShala.Entities.*;
import SmartShala.SmartShala.Service.MeetingService;
import SmartShala.SmartShala.Service.PhotoEncoder;
import SmartShala.SmartShala.Service.TeacherService;
import SmartShala.SmartShala.Service.TestService;
import SmartShala.SmartShala.Service.JwtUtil;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.time.temporal.ChronoField;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/teacher")
@CrossOrigin
public class TeacherController {

    @Autowired
    TeacherService teacherService;

    @Autowired
    TestService testService;

    @Autowired
    MeetingService meetingService;

    @Autowired
    JwtUtil jwtUtil;

    private int extractTeacherId(HttpServletRequest request, int fallback) {
        try {
            String authHeader = request.getHeader("Authorization");
            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                String token = authHeader.substring(7);
                Object userIdClaim = jwtUtil.extractAllClaims(token).get("userId");
                if (userIdClaim != null) {
                    return ((Number) userIdClaim).intValue();
                }
            }
        } catch (Exception e) {
            System.out.println("[TeacherController] extractTeacherId failed: " + e.getMessage());
        }
        System.out.println("[TeacherController] Using fallback teacherId: " + fallback);
        return fallback;
    }

    private List<String> parseEmails(String emails) {
        if (emails == null || emails.isBlank()) return Collections.emptyList();
        return Arrays.stream(emails.split(","))
                .map(String::trim)
                .filter(email -> !email.isBlank())
                .collect(Collectors.toList());
    }

    // POST generate a new test with question paper and answer key
    @PostMapping("/generateTest")
    public ResponseEntity<?> generateTest(@RequestBody Test test, @RequestParam int subCode) {
        try {
            String result = testService.generateTest(
                    test.getQuetionPaper(),
                    test.getAnswerKey(),
                    subCode,
                    test.getName()
            );
            if (result != null && !result.startsWith("error")) {
                return ResponseEntity.ok(Map.of(
                        "status", "success",
                        "message", "Test generated successfully",
                        "testUrl", result
                ));
            } else {
                // Extract clean error message for frontend display
                String errorMsg = result != null ? result.replace("error: ", "") : "Unknown error";
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("error", errorMsg));
            }
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to create Drive folders", "message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to generate test", "message", e.getMessage()));
        }
    }

    // GET full test data including answers and results
    @GetMapping("/getTestData")
    public ResponseEntity<?> getAllAnswerSheets(@RequestParam int testId) {
        try {
            Test test = testService.getTest(testId);
            if (test == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("error", "Test not found", "testId", testId));
            }
            return ResponseEntity.ok(test);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to fetch test data", "message", e.getMessage()));
        }
    }

    // GET end test and trigger MCQ evaluation
    @GetMapping("/endTest")
    public ResponseEntity<?> endTest(@RequestParam int testId) {
        try {
            List<Result> results = testService.evaluate(testId);
            return ResponseEntity.ok(results);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to end/evaluate test", "message", e.getMessage()));
        }
    }

    // GET publish result
    @GetMapping("publishResult")
    public ResponseEntity<?> publish(@RequestParam int testId) {
        try {
            String result = testService.publish(testId);
            return ResponseEntity.ok(Map.of("status", result));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to publish result", "message", e.getMessage()));
        }
    }

    // GET manually add theory marks for a student
    @GetMapping("/addTheoryMarks")
    public ResponseEntity<?> enterTheoryMarks(
            @RequestParam int studentId,
            @RequestParam int testId,
            @RequestParam int marks) {
        try {
            Result result = testService.enterTheoryMarks(studentId, testId, marks);
            if (result == null) {
                String status = "unknown";
                try { status = testService.getTest(testId).getStatus(); } catch (Exception ignored) {}
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of(
                                "error", "Cannot add theory marks",
                                "reason", "Test status is '" + status + "'. Must be 'complete' or 'checked'.",
                                "testId", testId,
                                "studentId", studentId
                        ));
            }
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to enter theory marks", "message",
                            e.getMessage() != null ? e.getMessage() : "null exception"));
        }
    }

    public static class TeacherAiOverviewRequest {
        public int testId;
        public int quetionIndex;
        public String answer;
    }

    @PostMapping("/getAiOverview")
    public ResponseEntity<?> getAiOverviewForTeacher(@RequestBody TeacherAiOverviewRequest req) {
        try {
            if (req.answer == null || req.answer.isBlank()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("error", "Student answer cannot be empty"));
            }
            AiOverviewResponse overview = testService.getAiOverview(req.answer, req.testId, req.quetionIndex);
            return ResponseEntity.ok(overview);
        } catch (IndexOutOfBoundsException e) {
            Map<String, Object> error = new HashMap<>();
            error.put("error", "Question index out of range");
            error.put("message", "quetionIndex " + req.quetionIndex + " does not exist in answer key");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(error);
        } catch (Exception e) {
            Map<String, Object> error = new HashMap<>();
            error.put("error", "AI overview failed");
            error.put("message", e.getMessage() != null ? e.getMessage() : "Unknown error");
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(error);
        }
    }

    // GET notify students about a meeting (manual emails)
    @GetMapping("/notifyMeeting")
    public ResponseEntity<?> notifyMeeting(
            @RequestParam String meetingId,
            @RequestParam String emails) {
        try {
            List<String> recipientEmails = parseEmails(emails);
            if (recipientEmails.isEmpty()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("error", "At least one recipient email is required"));
            }
            String result = meetingService.notifyMeetingService(meetingId, recipientEmails);
            return ResponseEntity.ok(Map.of("status", result));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to send meeting notification", "message", e.getMessage()));
        }
    }

    // GET notify ALL students of teacher's classrooms
    @GetMapping("/notifyMeetingAllStudents")
    public ResponseEntity<?> notifyMeetingAllStudents(
            HttpServletRequest request,
            @RequestParam String meetingId,
            @RequestParam(defaultValue = "1") int teacherId) {
        try {
            int resolvedTeacherId = extractTeacherId(request, teacherId);
            String result = meetingService.notifyMeetingAllStudents(resolvedTeacherId, meetingId);
            return ResponseEntity.ok(Map.of("status", result));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to send meeting notification", "message", e.getMessage()));
        }
    }

    // GET schedule a future meeting (manual emails)
    @GetMapping("/schedule")
    public ResponseEntity<?> scheduleMeeting(
            @RequestParam String datetime,
            @RequestParam String meetingId,
            @RequestParam String emails) {
        try {
            DateTimeFormatter formatter = new DateTimeFormatterBuilder()
                    .appendPattern("d MMM h:mm a")
                    .parseDefaulting(ChronoField.YEAR, LocalDateTime.now().getYear())
                    .toFormatter(Locale.ENGLISH);
            LocalDateTime dateTime = LocalDateTime.parse(datetime, formatter);
            List<String> recipientEmails = parseEmails(emails);
            if (recipientEmails.isEmpty()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("error", "At least one recipient email is required"));
            }
            meetingService.scheduleTask(dateTime, meetingId, recipientEmails);
            return ResponseEntity.ok(Map.of("status", "success", "scheduledFor", dateTime.toString()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Failed to schedule meeting. Use format: 'd MMM h:mm a' e.g. '4 Jun 11:30 AM'",
                            "message", e.getMessage()));
        }
    }

    // GET schedule a future meeting for ALL students of teacher's classrooms
    @GetMapping("/scheduleAllStudents")
    public ResponseEntity<?> scheduleMeetingAllStudents(
            HttpServletRequest request,
            @RequestParam String datetime,
            @RequestParam String meetingId,
            @RequestParam(defaultValue = "1") int teacherId) {
        try {
            DateTimeFormatter formatter = new DateTimeFormatterBuilder()
                    .appendPattern("d MMM h:mm a")
                    .parseDefaulting(ChronoField.YEAR, LocalDateTime.now().getYear())
                    .toFormatter(Locale.ENGLISH);
            LocalDateTime dateTime = LocalDateTime.parse(datetime, formatter);
            int resolvedTeacherId = extractTeacherId(request, teacherId);
            meetingService.scheduleTaskAllStudents(resolvedTeacherId, dateTime, meetingId);
            return ResponseEntity.ok(Map.of("status", "success", "scheduledFor", dateTime.toString()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Failed to schedule meeting.", "message", e.getMessage()));
        }
    }

    // GET view scanned answer sheet photos for a student's test from Google Drive
    @GetMapping("viewAnswerSheetPhotos")
    public ResponseEntity<?> viewAnswerSheetPhotos(@RequestParam int studentId, @RequestParam int testId) {
        try {
            List<Photo> photos = testService.getAnswerSheetImages(studentId, testId);
            return ResponseEntity.ok(photos);
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to fetch photos from Drive", "message", e.getMessage()));
        }
    }

    // GET teacher home page — subjects fetched directly from DB (fixes LAZY loading issue)
    @GetMapping("home")
    public ResponseEntity<?> home(
            HttpServletRequest request,
            @RequestParam(defaultValue = "1") int teacherId) {
        try {
            int resolvedTeacherId = extractTeacherId(request, teacherId);
            Teacher teacher = teacherService.getTeacher(resolvedTeacherId);
            if (teacher == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("error", "Teacher not found", "teacherId", resolvedTeacherId));
            }

            Map<String, Object> response = new HashMap<>();
            response.put("teacherId", teacher.getTeacherId());
            response.put("name", teacher.getName());
            response.put("email", teacher.getEmail() != null ? teacher.getEmail() : "");
            response.put("age", teacher.getAge());
            response.put("address", teacher.getAddress() != null ? teacher.getAddress() : "");
            response.put("gender", String.valueOf(teacher.getGender()));

            // Photo
            if (teacher.getPhoto() != null && teacher.getPhoto().getBase64EncodedString() != null) {
                response.put("photo", teacher.getPhoto().getBase64EncodedString());
            } else {
                response.put("photo", null);
            }

            //  Subjects — direct DB query (fixes LAZY loading empty list bug)
            List<Subject> subjects = teacherService.getSubjectsByTeacherId(resolvedTeacherId);
            List<Map<String, Object>> subjectList = subjects.stream().map(sub -> {
                Map<String, Object> s = new HashMap<>();
                s.put("subCode", sub.getSubCode());
                s.put("name", sub.getName());
                return s;
            }).collect(Collectors.toList());
            response.put("subjects", subjectList);

            // Classrooms — from @Transactional loaded teacher (already initialized)
            List<Map<String, Object>> classroomList = teacher.getClassrooms().stream().map(classroom -> {
                Map<String, Object> c = new HashMap<>();
                c.put("classId", classroom.getClassId());
                c.put("name", classroom.getName());
                return c;
            }).collect(Collectors.toList());
            response.put("classrooms", classroomList);

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to load teacher home", "message",
                            e.getMessage() != null ? e.getMessage() : "Unknown error"));
        }
    }

    // GET all tests for a subject by subject code
    @GetMapping("/getTests")
    public ResponseEntity<?> getTestBySubject(@RequestParam int subCode) {
        try {
            List<Test> tests = testService.getByTestsSubjectId(subCode);
            return ResponseEntity.ok(tests);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to fetch tests", "message", e.getMessage()));
        }
    }
}
