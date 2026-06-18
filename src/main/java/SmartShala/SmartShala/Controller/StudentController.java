package SmartShala.SmartShala.Controller;

import SmartShala.SmartShala.Entities.*;
import SmartShala.SmartShala.Repository.AnswerRepository;
import SmartShala.SmartShala.Repository.ResultRepository;
import SmartShala.SmartShala.Service.StudentService;
import SmartShala.SmartShala.Service.TestService;
import SmartShala.SmartShala.Service.JwtUtil;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/student")
@CrossOrigin
public class StudentController {

    @Autowired
    TestService testService;

    @Autowired
    StudentService studentService;

    @Autowired
    JwtUtil jwtUtil;

    @Autowired
    ResultRepository resultRepository;

    @Autowired
    AnswerRepository answerRepository;

    // GET active test question paper by testId
    @GetMapping("getTest")
    public ResponseEntity<?> getTest(@RequestParam int tesTid) {
        try {
            Test test = testService.getTest(tesTid);
            if (test == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("error", "Test not found", "testId", tesTid));
            }
            if (!test.getStatus().equals("active")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("error", "Test is not active", "status", test.getStatus()));
            }
            QuetionPaper quetionPaper = test.getQuetionPaper();
            quetionPaper.setTestId(tesTid);
            return ResponseEntity.ok(quetionPaper);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to fetch test", "message", e.getMessage()));
        }
    }

    // GET check if student has already submitted this test
    @GetMapping("hasSubmitted")
    public ResponseEntity<?> hasSubmitted(@RequestParam int testId, @RequestParam int studentId) {
        try {
            boolean submitted = answerRepository.findByStudentIdAndTest_Id(studentId, testId).isPresent();
            return ResponseEntity.ok(Map.of("submitted", submitted));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to check submission status", "message", e.getMessage()));
        }
    }

    // POST submit answer
    @PostMapping("submit")
    public ResponseEntity<?> submitAnswer(@RequestParam int testId, @RequestBody Answer answer) {
        try {
            Answer saved = testService.submitAnswer(testId, answer);
            if (saved == null) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("error", "Cannot submit: Test is not active or answer already submitted for this student"));
            }
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to submit answer", "message", e.getMessage()));
        }
    }

    // POST upload scanned handwritten answer sheets from the student side
    @PostMapping(value = "uploadTestPaper", consumes = "multipart/form-data")
    public ResponseEntity<?> uploadTestPaper(
            @RequestParam int testId,
            @RequestParam MultipartFile[] images,
            @RequestParam int studentId) {

        if (images == null || images.length == 0) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "No images provided. Please upload at least one image."));
        }

        for (int i = 0; i < images.length; i++) {
            MultipartFile img = images[i];
            if (img == null || img.isEmpty()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("error", "Image at index " + i + " is empty or invalid."));
            }
            String contentType = img.getContentType();
            if (contentType == null ||
                    (!contentType.startsWith("image/jpeg") &&
                            !contentType.startsWith("image/png") &&
                            !contentType.startsWith("image/jpg"))) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of(
                                "error", "Invalid file type at index " + i + ": " + contentType,
                                "message", "Only JPEG and PNG images are allowed."
                        ));
            }
        }

        try {
            Map<String, Object> response = testService.processScannedAnswerSheet(studentId, testId, images);
            return ResponseEntity.ok(response);
        } catch (Exception ocrEx) {
            Map<String, Object> response = new HashMap<>();
            response.put("error", "Failed to process images via OCR");
            response.put("message", ocrEx.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @GetMapping("/getAiOverview")
    public ResponseEntity<?> getAiOverview(
            @RequestParam int testId,
            @RequestParam int quetionIndex,
            @RequestParam String answer) {

        try {
            AiOverviewResponse overview = testService.getAiOverview(answer, testId, quetionIndex);
            return ResponseEntity.ok(overview);
        } catch (Exception e) {
            Map<String, Object> error = new HashMap<>();
            error.put("error", "AI overview failed");
            error.put("message", e.getMessage() != null ? e.getMessage() : "Unknown error");
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(error);
        }
    }

    public static class AiOverviewRequest {
        public int testId;
        public int quetionIndex;
        public String answer;
    }

    @PostMapping("/getAiOverview")
    public ResponseEntity<?> getAiOverviewPost(@RequestBody AiOverviewRequest req) {
        try {
            AiOverviewResponse overview = testService.getAiOverview(req.answer, req.testId, req.quetionIndex);
            return ResponseEntity.ok(overview);
        } catch (Exception e) {
            Map<String, Object> error = new HashMap<>();
            error.put("error", "AI overview failed");
            error.put("message", e.getMessage() != null ? e.getMessage() : "Unknown error");
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(error);
        }
    }

    // GET view answer sheet (question paper + submitted answers)
    @GetMapping("viewAnswers")
    public ResponseEntity<?> viewAnswerSheet(@RequestParam int studentId, @RequestParam int testId) {
        try {
            AnswerSheetDto dto = testService.getAnswerSheetDto(studentId, testId);
            return ResponseEntity.ok(dto);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "Answer sheet not found", "message", e.getMessage()));
        }
    }

    // GET scanned handwritten answer sheet photos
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

    private int extractStudentId(HttpServletRequest request, int fallback) {
        try {
            String authHeader = request.getHeader("Authorization");
            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                String token = authHeader.substring(7);
                Object userIdClaim = jwtUtil.extractAllClaims(token).get("userId");
                if (userIdClaim != null) {
                    return ((Number) userIdClaim).intValue();
                }
            }
        } catch (Exception ignored) {}
        return fallback;
    }

    // GET student home page data
    @GetMapping("home")
    public ResponseEntity<?> getStudentData(
            HttpServletRequest request,
            @RequestParam(defaultValue = "1") int studentId) {
        try {
            int resolvedStudentId = extractStudentId(request, studentId);
            StudentDto dto = studentService.getStudentDto(resolvedStudentId);
            return ResponseEntity.ok(dto);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "Student not found", "message", e.getMessage()));
        }
    }

    // GET all tests for a subject grouped by status
    @GetMapping("viewTests")
    public ResponseEntity<?> getTestDtos(
            HttpServletRequest request,
            @RequestParam int subCode,
            @RequestParam(required = false, defaultValue = "0") int studentId) {
        try {
            int resolvedStudentId = extractStudentId(request, studentId);
            Map<String, List<TestDto>> result = testService.getTestBySubjectIdMapForStudent(subCode, resolvedStudentId);
            java.util.Optional<SmartShala.SmartShala.Entities.Subject> subjectOpt =
                    testService.getSubjectById(subCode);
            if (subjectOpt.isPresent()) {
                Map<String, Object> response = new java.util.HashMap<>(result);
                response.put("name", subjectOpt.get().getName());
                return ResponseEntity.ok(response);
            }
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to fetch tests", "message", e.getMessage()));
        }
    }

    // GET result for a student on a specific test
    @GetMapping("getResult")
    public ResponseEntity<?> getResult(@RequestParam int studentId, @RequestParam int testId) {
        try {
            Result result = testService.getResult(testId, studentId);
            if (result == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("error", "Result not available yet. Test may not be in 'checked' status."));
            }
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to fetch result", "message", e.getMessage()));
        }
    }

    @PostMapping("sendResultEmail")
    public ResponseEntity<?> sendResultEmail(
            @RequestParam int studentId,
            @RequestParam int testId) {
        try {
            Map<String, Object> response = testService.generateAndSendStudentPerformanceEmail(studentId, testId);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Failed to send result email", "message", e.getMessage()));
        }
    }

    @PostMapping("cleanDuplicateResults")
    public ResponseEntity<?> cleanDuplicateResults(@RequestParam int testId) {
        try {
            resultRepository.deleteDuplicateResultsForTest(testId);
            List<Result> remaining = resultRepository.findByTest_Id(testId);
            return ResponseEntity.ok(Map.of(
                "message", "Duplicate results cleaned successfully",
                "testId", testId,
                "remainingResults", remaining.size()
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to clean duplicates", "message", e.getMessage()));
        }
    }
}
