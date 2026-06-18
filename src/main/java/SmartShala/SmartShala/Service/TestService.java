package SmartShala.SmartShala.Service;

import SmartShala.SmartShala.Entities.*;
import SmartShala.SmartShala.Repository.AnswerRepository;
import SmartShala.SmartShala.Repository.ResultRepository;
import SmartShala.SmartShala.Repository.SubjectRepository;
import SmartShala.SmartShala.Repository.StudentRepository;
import SmartShala.SmartShala.Repository.TestRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import jakarta.annotation.PostConstruct;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Instant;
import java.util.Date;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ScheduledFuture;

@Service
public class TestService {

    @Autowired
    TestRepository testRepository;

    @Autowired
    AnswerRepository answerRepository;

    @Autowired
    ResultRepository resultRepository;

    @Autowired
    AiService aiService;

    @Autowired
    SubjectRepository subjectRepository;

    @Autowired
    StudentRepository studentRepository;

    @Autowired
    MailService mailService;

    private final ThreadPoolTaskScheduler taskScheduler = new ThreadPoolTaskScheduler();

    private final ConcurrentMap<Integer, ScheduledFuture<?>> activationTasks  = new ConcurrentHashMap<>();
    private final ConcurrentMap<Integer, ScheduledFuture<?>> completionTasks  = new ConcurrentHashMap<>();

    // Race condition guard — track karo kaunse testIds abhi evaluate() me hain
    private final Set<Integer> evaluatingTests = ConcurrentHashMap.newKeySet();

    public TestService() {
        taskScheduler.initialize();
    }

    public ScheduledFuture<?> scheduleTestActivation(int testId, String activationTime) {
        System.out.println(activationTime + " set active");
        ScheduledFuture<?> prev = activationTasks.remove(testId);
        if (prev != null && !prev.isDone()) prev.cancel(false);
        Instant inst = TimeUtil.convertToInstant(activationTime);
        ScheduledFuture<?> f = taskScheduler.schedule(() -> changeStatusActive(testId), Date.from(inst));
        activationTasks.put(testId, f);
        return f;
    }

    public ScheduledFuture<?> scheduleTestCompletion(int testId, String completionTime) {
        System.out.println("set complete " + completionTime);
        ScheduledFuture<?> prev = completionTasks.remove(testId);
        if (prev != null && !prev.isDone()) prev.cancel(false);
        Instant inst = TimeUtil.convertToInstant(completionTime);
        ScheduledFuture<?> f = taskScheduler.schedule(() -> {
            try { changeStatusComplete(testId); }
            catch (Exception e) { e.printStackTrace(); }
        }, Date.from(inst));
        completionTasks.put(testId, f);
        return f;
    }

    @PostConstruct
    public void initScheduledTasksOnStartup() {
        try {
            List<Test> allTests = testRepository.findAll();
            for (Test t : allTests) {
                try {
                    String start            = t.getQuetionPaper().getStartTime();
                    int    durationWithBuf  = t.getQuetionPaper().getDuration() + 1;
                    String end              = TimeUtil.addMinutesToDateTime(start, durationWithBuf);
                    Instant now             = Instant.now();
                    Instant startInstant    = TimeUtil.convertToInstant(start);
                    Instant endInstant      = TimeUtil.convertToInstant(end);

                    if (now.isAfter(endInstant) || now.equals(endInstant)) {
                        if (!"complete".equalsIgnoreCase(t.getStatus()) && !"checked".equalsIgnoreCase(t.getStatus())) {
                            try { changeStatusComplete(t.getId()); } catch (Exception ex) { ex.printStackTrace(); }
                        }
                    } else {
                        if ((now.isAfter(startInstant) || now.equals(startInstant)) && !"active".equalsIgnoreCase(t.getStatus())) {
                            changeStatusActive(t.getId());
                        }
                        if (TimeUtil.isAfterCurrentTime(start) && (t.getStatus() == null || t.getStatus().equals("upcoming"))) {
                            scheduleTestActivation(t.getId(), start);
                        }
                        if ((t.getStatus() == null || !t.getStatus().equalsIgnoreCase("complete")) && TimeUtil.isAfterCurrentTime(end)) {
                            scheduleTestCompletion(t.getId(), end);
                        }
                    }
                } catch (Exception e) { e.printStackTrace(); }
            }
        } catch (Exception e) { e.printStackTrace(); }
    }

    public String generateTest(QuetionPaper quetionPaper, Answer answerKey, int subCode, String name) throws IOException {

        if (quetionPaper == null || quetionPaper.getStartTime() == null)
            return "error: Question paper or start time is missing";
        if (name == null || name.trim().isEmpty())
            return "error: Test name cannot be empty";

        Optional<Subject> subjectOptional = subjectRepository.findById(subCode);
        if (!subjectOptional.isPresent())
            return "error: Subject code " + subCode + " not found";

        Subject subject = subjectOptional.get();

        try {
            if (!TimeUtil.isAfterCurrentTime(quetionPaper.getStartTime()))
                return "error: Test start time must be a future date and time";
        } catch (Exception e) {
            return "error: Date format parsing failed";
        }

        Test test = new Test();
        test.setName(name.trim());
        test.setSubject(subject);
        test.setQuetionPaper(quetionPaper);
        test.setAnswerKey(answerKey);
        test.setStatus("upcoming");

        Test temp = testRepository.save(test);

        String startTimeStr      = temp.getQuetionPaper().getStartTime();
        int    durationWithBuf   = temp.getQuetionPaper().getDuration() + 1;

        scheduleTestActivation(temp.getId(), startTimeStr);
        scheduleTestCompletion(temp.getId(), TimeUtil.addMinutesToDateTime(startTimeStr, durationWithBuf));

        try {
            GoogleDriveService.createTestFolderSafe(
                    subject.getClassroom().getName().trim(),
                    subject.getName().trim(),
                    name.trim()
            );
        } catch (IOException driveEx) {
            System.err.println("Warning: Could not create Drive folder for test '" + name + "': " + driveEx.getMessage());
        }

        return "student/getTest?testId=" + temp.getId();
    }

    public List<Test> getByTestsSubjectId(int id) {
        Optional<Subject> subjectOpt = subjectRepository.findById(id);
        if (subjectOpt.isEmpty()) return new ArrayList<>();
        return testRepository.findBySubject(subjectOpt.get());
    }

    public Test getTest(int testId) {
        return testRepository.findById(testId).orElse(null);
    }

    public Answer submitAnswer(int testId, Answer answer) {
        Optional<Test> testOpt = testRepository.findById(testId);
        if (testOpt.isEmpty()) return null;
        Test test = testOpt.get();
        if (!"active".equals(test.getStatus())) return null;
        if (answerRepository.findByStudentIdAndTest_Id(answer.getStudentId(), testId).isPresent()) return null;
        answer.setTest(test);
        return answerRepository.save(answer);
    }

    public List<Result> evaluate(int testId) throws Exception {
        System.out.println("=== evaluate() called for testId=" + testId);

        if (!evaluatingTests.add(testId)) {
            System.out.println("=== evaluate() already running for testId=" + testId + " — skipping duplicate call");
            return resultRepository.findByTest_Id(testId);
        }

        try {
            List<Result> existingResults = resultRepository.findByTest_Id(testId);
            if (!existingResults.isEmpty()) {
                resultRepository.deleteAll(existingResults);
                resultRepository.flush();
                System.out.println("=== Deleted " + existingResults.size() + " existing result(s)");
            }

            Optional<Test> testOpt = testRepository.findById(testId);
            if (testOpt.isEmpty()) { System.out.println("=== Test not found: " + testId); return new ArrayList<>(); }

            Test currTest    = testOpt.get();
            List<Answer> answers = currTest.getAnswers();
            Answer answerKey     = currTest.getAnswerKey();
            System.out.println("=== Total answers submitted: " + answers.size());

            List<Result> results = new ArrayList<>();
            for (Answer answer : answers) {
                Optional<Result> existingResult = resultRepository.findByStudentIdAndTest_Id(answer.getStudentId(), testId);
                if (existingResult.isPresent()) {
                    System.out.println("=== Result already exists for studentId=" + answer.getStudentId() + " — skipping");
                    results.add(existingResult.get());
                    continue;
                }
                Result result = new Result();
                result.setStudentId(answer.getStudentId());
                result.setStatus(false);
                result.setTest(currTest);
                result.setMcqMarks(mcqEvaluation(answer, answerKey));
                results.add(resultRepository.save(result));
            }
            System.out.println("=== evaluate() complete, " + results.size() + " results saved");
            return results;

        } finally {
            evaluatingTests.remove(testId);
        }
    }

    public void changeStatusActive(int id) {
        Optional<Test> testOpt = testRepository.findById(id);
        if (testOpt.isEmpty()) { System.err.println("changeStatusActive: Test not found id=" + id); return; }
        Test test = testOpt.get();
        test.setStatus("active");
        testRepository.save(test);
    }

    public synchronized void changeStatusComplete(int id) throws Exception {
        Optional<Test> testOpt = testRepository.findById(id);
        if (testOpt.isEmpty()) { System.err.println("changeStatusComplete: Test not found id=" + id); return; }
        Test test = testOpt.get();

        if ("complete".equalsIgnoreCase(test.getStatus()) || "checked".equalsIgnoreCase(test.getStatus())) {
            System.out.println("changeStatusComplete: testId=" + id + " already " + test.getStatus() + " — skipping");
            return;
        }

        test.setStatus("complete");
        testRepository.save(test);
        evaluate(id);
    }

    public String computeStatus(Test t) {
        try {
            String  startStr = t.getQuetionPaper().getStartTime();
            int     duration = t.getQuetionPaper().getDuration();
            Instant start    = TimeUtil.convertToInstant(startStr);
            Instant end      = start.plusSeconds((duration + 1L) * 60L);
            Instant now      = Instant.now();
            if (now.isBefore(start)) return "upcoming";
            if (now.isBefore(end))   return "active";
            if ("checked".equalsIgnoreCase(t.getStatus())) return "checked";
            return "complete";
        } catch (Exception ex) {
            return t.getStatus() == null ? "upcoming" : t.getStatus();
        }
    }

    public int mcqEvaluation(Answer answer, Answer answerKey) throws Exception {
        if (answerKey == null) return 0;
        List<String> mcqAnswerKey = answerKey.getMcqAnswers();
        List<String> mcqAnswers   = answer.getMcqAnswers();
        if (mcqAnswerKey == null || mcqAnswerKey.isEmpty()) return 0;
        if (mcqAnswers   == null || mcqAnswers.isEmpty())   return 0;

        int marks = 0;
        for (int i = 0; i < mcqAnswerKey.size(); i++) {
            String studentAns = (i < mcqAnswers.size()) ? mcqAnswers.get(i) : null;
            String correctAns = mcqAnswerKey.get(i);
            if (studentAns != null && !studentAns.isEmpty() && correctAns != null
                    && studentAns.trim().equalsIgnoreCase(correctAns.trim())) {
                marks++;
            }
        }
        return marks;
    }

    public Result enterTheoryMarks(int studentId, int testId, int marks) {
        Optional<Test> testOpt = testRepository.findById(testId);
        if (testOpt.isEmpty()) return null;

        Test test = testOpt.get();
        if (!("complete".equalsIgnoreCase(test.getStatus()) || "checked".equalsIgnoreCase(test.getStatus()))) return null;

        Result existingResult = resultRepository.findByStudentIdAndTest_Id(studentId, testId).orElse(null);

        if (existingResult == null) {
            for (Result r : resultRepository.findByTest_Id(testId)) {
                if (r.getStudentId() == studentId) { existingResult = r; break; }
            }
        }

        if (existingResult == null) {
            Result newResult = new Result();
            newResult.setStudentId(studentId);
            newResult.setTest(test);
            newResult.setMcqMarks(0);
            newResult.setTheoryMarks(marks);
            newResult.setStatus(true);
            return resultRepository.save(newResult);
        }

        existingResult.setTheoryMarks(marks);
        existingResult.setStatus(true);
        Result saved = resultRepository.save(existingResult);

        try { aiService.invalidateReportCache(studentId, testId); }
        catch (Exception e) { System.err.println("[TestService] Cache invalidation failed (non-critical): " + e.getMessage()); }

        return saved;
    }

    // Question text + question index passed to AI for richer theory evaluation
    public AiOverviewResponse getAiOverview(String answer, int testId, int quetionIndex) {
        Optional<Test> testOpt = testRepository.findById(testId);
        if (testOpt.isEmpty()) throw new RuntimeException("Test not found: " + testId);

        Test   test      = testOpt.get();
        Answer answerKey = test.getAnswerKey();
        if (answerKey == null || answerKey.getTheoryAnswers() == null)
            throw new RuntimeException("Answer key not found for test: " + testId);

        List<String> theoryAnswers = answerKey.getTheoryAnswers();
        if (quetionIndex < 0 || quetionIndex >= theoryAnswers.size())
            throw new IndexOutOfBoundsException("Question index " + quetionIndex
                    + " out of range (size=" + theoryAnswers.size() + ")");

        String questionText = null;
        try {
            List<TheoryQuetion> theoryQuestions = test.getQuetionPaper().getTheoryQuetions();
            if (theoryQuestions != null && quetionIndex < theoryQuestions.size()) {
                TheoryQuetion q = theoryQuestions.get(quetionIndex);
                if (q != null) questionText = q.getQuetion();
            }
        } catch (Exception e) {
            System.err.println("[TestService] Could not fetch question text (non-critical): " + e.getMessage());
        }

        return aiService.evaluateTheoryAnswer(answer, theoryAnswers.get(quetionIndex), testId, quetionIndex, questionText);
    }

    public Answer viewAnswerSheet(int studentId, int testId) {
        return answerRepository.findByStudentIdAndTest_Id(studentId, testId).orElse(null);
    }

    public Answer addScannedTheoryAnswers(int studentId, int testId, MultipartFile[] images) throws IOException {

        Answer answer = answerRepository.findByStudentIdAndTest_Id(studentId, testId).orElse(null);

        if (answer == null) {
            System.out.println("No existing answer for studentId=" + studentId + " testId=" + testId + ". Creating new.");
            Optional<Test> testOpt = testRepository.findById(testId);
            if (testOpt.isEmpty()) throw new IOException("Test not found: " + testId);
            Answer newAnswer = new Answer();
            newAnswer.setStudentId(studentId);
            newAnswer.setTest(testOpt.get());
            newAnswer.setMcqAnswers(new ArrayList<>());
            newAnswer.setTheoryAnswers(new ArrayList<>());
            answer = answerRepository.save(newAnswer);
        }

        if (answer.getRawTheoryAnswers() == null) answer.setRawTheoryAnswers(new ArrayList<>());
        final List<String> rawTheoryAnswersList = answer.getRawTheoryAnswers();

        List<byte[]> imageBytesList = new ArrayList<>();
        for (MultipartFile f : images) {
            if (f != null && !f.isEmpty()) imageBytesList.add(f.getBytes());
        }

        if (imageBytesList.isEmpty()) { System.out.println("No valid images for OCR."); return answerRepository.save(answer); }

        Map<String, String> rawOcrAnswers = GoogleOcrService.detectDocumentRawText(imageBytesList);
        System.out.println("OCR raw result: " + rawOcrAnswers);

        if (rawOcrAnswers != null && !rawOcrAnswers.isEmpty()) {
            rawOcrAnswers.keySet().stream()
                    .sorted((k1, k2) -> Integer.compare(extractNumber(k1), extractNumber(k2)))
                    .forEach(key -> rawTheoryAnswersList.add(rawOcrAnswers.get(key)));
        }

        return answerRepository.save(answer);
    }

    public Map<String, Object> processScannedAnswerSheet(int studentId, int testId, MultipartFile[] images) throws IOException {
        Map<String, Object> response = new java.util.HashMap<>();
        boolean storageSuccess = false;
        String  storageError   = null;

        try { uploadImages(testId, images, studentId); storageSuccess = true; }
        catch (Exception storageEx) {
            storageError = storageEx.getMessage();
            System.err.println("Warning: Local image storage failed (non-critical): " + storageError);
        }

        Answer answer = addScannedTheoryAnswers(studentId, testId, images);
        response.put("status",      "success");
        response.put("answer",      answer);
        response.put("imageUpload", storageSuccess ? "success" : "failed");
        if (storageError != null) response.put("imageWarning", "Images were OCR-processed but could not be stored locally: " + storageError);
        return response;
    }

    private int extractNumber(String key) {
        if (key == null) return Integer.MAX_VALUE;
        String digits = key.replaceAll("[^0-9]", "").trim();
        if (digits.isEmpty()) return Integer.MAX_VALUE;
        try { return Integer.parseInt(digits); } catch (NumberFormatException e) { return Integer.MAX_VALUE; }
    }

    public List<TestDto> getTestBySubjectId(int subCode) {
        Optional<Subject> subOpt = subjectRepository.findById(subCode);
        if (subOpt.isEmpty()) return new ArrayList<>();
        return DTOtraforms.getTestDtos(testRepository.findBySubject(subOpt.get()));
    }

    public Map<String, List<TestDto>> getTestBySubjectIdMap(int subCode) {
        Optional<Subject> subOpt = subjectRepository.findById(subCode);
        if (subOpt.isEmpty()) return Map.of();
        return DTOtraforms.getMapTestDto(testRepository.findBySubject(subOpt.get()));
    }

    public Map<String, List<TestDto>> getTestBySubjectIdMapForStudent(int subCode, int studentId) {
        Optional<Subject> subOpt = subjectRepository.findById(subCode);
        if (subOpt.isEmpty()) return Map.of();

        List<Test> allTests = testRepository.findBySubject(subOpt.get());
        List<TestDto> upcoming = new ArrayList<>(), active = new ArrayList<>(),
                      complete  = new ArrayList<>(), checked = new ArrayList<>();

        for (Test test : allTests) {
            TestDto dto = new TestDto();
            dto.setTestId(test.getId());
            dto.setTestName(test.getName());
            String status = test.getStatus();
            if      ("active".equals(status))   active.add(dto);
            else if ("complete".equals(status))  complete.add(dto);
            else if ("checked".equals(status)) {
                if (studentId > 0 && resultRepository.findByStudentIdAndTest_Id(studentId, test.getId()).isPresent())
                    checked.add(dto);
            } else upcoming.add(dto);
        }

        Map<String, List<TestDto>> map = new java.util.HashMap<>();
        map.put("upcoming", upcoming); map.put("active", active);
        map.put("complete", complete); map.put("checked", checked);
        return map;
    }

    public Optional<Subject> getSubjectById(int subCode) {
        return subjectRepository.findById(subCode);
    }

    public void uploadImages(int testId, MultipartFile[] images, int studentId) throws IOException {
        if (images == null || images.length == 0) return;
        Optional<Test> testOpt = testRepository.findById(testId);
        if (testOpt.isEmpty()) throw new IOException("Test not found: " + testId);
        Test test = testOpt.get();
        GoogleDriveService.saveImagesToGoogleDrive(
                images,
                test.getSubject().getClassroom().getName(),
                test.getSubject().getName(),
                test.getName(),
                studentId
        );
    }

    public List<Photo> getAnswerSheetImages(int studentId, int testId) throws IOException {
        Test test = this.getTest(testId);
        if (test == null) return new ArrayList<>();
        return GoogleDriveService.get(
                test.getSubject().getClassroom().getName(),
                test.getSubject().getName(),
                test.getName(),
                studentId
        );
    }

    public Result getResult(int testId, int studentId) {
        Optional<Test> testOpt = testRepository.findById(testId);
        if (testOpt.isEmpty()) return null;
        if (!"checked".equalsIgnoreCase(testOpt.get().getStatus())) return null;
        return resultRepository.findByStudentIdAndTest_Id(studentId, testId).orElse(null);
    }

    public AnswerSheetDto getAnswerSheetDto(int studentId, int testId) {
        Answer answer = answerRepository.findByStudentIdAndTest_Id(studentId, testId)
                .orElseThrow(() -> new RuntimeException("Answer sheet not found for studentId=" + studentId + " testId=" + testId));
        Test test = testRepository.findById(testId)
                .orElseThrow(() -> new RuntimeException("Test not found: " + testId));
        AnswerSheetDto dto = new AnswerSheetDto();
        dto.setAnswer(answer);
        dto.setQuetionPaper(test.getQuetionPaper());
        return dto;
    }

    public Map<String, Object> generateAndSendStudentPerformanceEmail(int studentId, int testId) {

        System.out.println("[Report] START studentId=" + studentId + " testId=" + testId);

        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found with id: " + studentId));
        System.out.println("[Report] Student loaded: " + student.getName() + " email=" + student.getEmail());

        if (student.getEmail() == null || student.getEmail().isBlank())
            throw new RuntimeException("Student email is missing. Please update the student profile with a valid email address.");

        Test test = testRepository.findById(testId)
                .orElseThrow(() -> new RuntimeException("Test not found with id: " + testId));
        System.out.println("[Report] Test loaded: " + test.getName() + " status=" + test.getStatus());

        Answer answer = answerRepository.findByStudentIdAndTest_Id(studentId, testId).orElse(null);
        if (answer == null)
            System.out.println("[Report] No answer record — will use test metadata only.");

        List<String> ocrPages;
        String ocrWarning = null;
        try {
            ocrPages = resolveOcrPagesGraceful(studentId, test, answer);
            System.out.println("[Report] OCR pages resolved: " + ocrPages.size());
        } catch (Exception ocrEx) {
            ocrWarning = ocrEx.getMessage();
            ocrPages   = new ArrayList<>();
            System.out.println("[Report] OCR resolve failed: " + ocrWarning);
        }

        String context = buildPerformanceContext(student, test, answer, ocrPages);
        System.out.println("[Report] Context built, sending to AI...");

        StudentPerformanceReport report;
        String aiError = null;
        try {
            report = aiService.generateStudentPerformanceReport(context, studentId, testId);
            System.out.println("[Report] AI report generated. Score=" + report.getOverallScore());
        } catch (Exception aiEx) {
            aiError = aiEx.getMessage();
            System.err.println("[Report] AI generation failed: " + aiError);
            report = new StudentPerformanceReport();
            report.setOverallScore(0);
            report.setOverallPerformance("AI service temporarily unavailable");
            report.setShortSummary("The AI report could not be generated at this time. Please try again in a few minutes.");
        }

        boolean emailSent = false;
        String  mailError = null;
        try {
            mailService.sendStudentPerformanceReport(
                    student.getEmail(), student.getName(), test.getName(), report,
                    test.getSubject() != null ? test.getSubject().getName() : null
            );
            emailSent = true;
            System.out.println("[Report] Email sent to " + student.getEmail());
        } catch (Exception mailEx) {
            mailError = mailEx.getMessage();
            System.err.println("[Report] Email delivery failed: " + mailError);
        }

        Map<String, Object> response = new java.util.HashMap<>();
        response.put("status",      emailSent ? "sent" : "report_only");
        response.put("email",       student.getEmail());
        response.put("emailSent",   emailSent);
        response.put("studentName", student.getName());
        response.put("testName",    test.getName());
        response.put("report",      report);
        if (mailError  != null) response.put("emailError", "Report generated but email could not be sent: " + mailError);
        if (ocrWarning != null) response.put("ocrWarning", "Answer sheet not found — report generated from test metadata only.");
        if (aiError    != null) response.put("aiWarning",  "AI service was unavailable. Fallback report shown.");

        System.out.println("[Report] DONE emailSent=" + emailSent);
        return response;
    }

    public String publish(int testId) {
        Optional<Test> testOpt = testRepository.findById(testId);
        if (testOpt.isEmpty()) return "test not found";

        Test test     = testOpt.get();
        if (!"complete".equalsIgnoreCase(test.getStatus())) return "not in complete state";

        boolean hasTheory = test.getQuetionPaper().getTheoryQuetions() != null
                && !test.getQuetionPaper().getTheoryQuetions().isEmpty();

        List<Result> results = resultRepository.findByTest_Id(testId);

        if (hasTheory) {
            for (Result result : results) {
                if (result.getStatus() == null || !result.getStatus()) return "checking pending";
            }
        } else {
            for (Result result : results) { result.setStatus(true); resultRepository.save(result); }
        }

        test.setStatus("checked");
        testRepository.save(test);
        return "published";
    }


    private String buildPerformanceContext(Student student, Test test, Answer answer, List<String> ocrPages) {
        StringBuilder sb = new StringBuilder();

        // ── Basic info ─────────────────────────────────────────────────────
        sb.append("=== STUDENT INFO ===\n");
        sb.append("Name: ").append(safeValue(student.getName())).append('\n');
        sb.append("Student ID: ").append(student.getStudentId()).append('\n');
        sb.append('\n');

        sb.append("=== TEST INFO ===\n");
        sb.append("Test Name: ").append(safeValue(test.getName())).append('\n');
        sb.append("Subject: ").append(test.getSubject() != null ? safeValue(test.getSubject().getName()) : "N/A").append('\n');
        sb.append("Test Status: ").append(safeValue(test.getStatus())).append('\n');
        sb.append('\n');

        // ── Official marks ─────────────────────────────────────────────────
        Result officialResult = resultRepository.findByStudentIdAndTest_Id(student.getStudentId(), test.getId()).orElse(null);
        sb.append("=== OFFICIAL MARKS ===\n");
        if (officialResult != null) {
            int mcqMarks    = officialResult.getMcqMarks();
            int theoryMarks = officialResult.getTheoryMarks();

            // Total MCQ count for denominator
            int totalMcq = 0;
            if (test.getAnswerKey() != null && test.getAnswerKey().getMcqAnswers() != null)
                totalMcq = test.getAnswerKey().getMcqAnswers().size();

            sb.append("MCQ Marks:    ").append(mcqMarks).append(" / ").append(totalMcq).append('\n');
            sb.append("Theory Marks: ").append(theoryMarks).append('\n');
            sb.append("Marking Completed: ").append(Boolean.TRUE.equals(officialResult.getStatus()) ? "Yes" : "No").append('\n');
        } else {
            sb.append("No result record found — evaluation may be pending.\n");
        }
        sb.append('\n');

        // ── MCQ breakdown: question + student's answer vs correct answer ───
        if (test.getAnswerKey() != null
                && test.getAnswerKey().getMcqAnswers() != null
                && !test.getAnswerKey().getMcqAnswers().isEmpty()) {

            List<String> correctMcq  = test.getAnswerKey().getMcqAnswers();
            List<String> studentMcq  = (answer != null && answer.getMcqAnswers() != null)
                                        ? answer.getMcqAnswers() : new ArrayList<>();
            List<McqTypeQuetion> mcqQs = (test.getQuetionPaper() != null)
                                          ? test.getQuetionPaper().getMcqTypeQuetionList() : null;

            sb.append("=== MCQ QUESTION-WISE BREAKDOWN ===\n");
            for (int i = 0; i < correctMcq.size(); i++) {
                String correct  = correctMcq.get(i);
                String student_ = (i < studentMcq.size()) ? studentMcq.get(i) : "NOT ATTEMPTED";
                boolean right   = student_ != null && student_.trim().equalsIgnoreCase(correct != null ? correct.trim() : "");

                sb.append("Q").append(i + 1);
                if (mcqQs != null && i < mcqQs.size() && mcqQs.get(i) != null) {
                    sb.append(" — ").append(limitText(mcqQs.get(i).getQuetion(), 200));
                }
                sb.append('\n');
                sb.append("  Student answered: ").append(student_ != null ? student_ : "NOT ATTEMPTED").append('\n');
                sb.append("  Correct answer:   ").append(correct  != null ? correct  : "N/A").append('\n');
                sb.append("  Result: ").append(right ? "✓ CORRECT" : "✗ WRONG").append('\n');
            }
            sb.append('\n');
        }

        // ── Theory: question + answer key + student's typed/OCR answer ─────
        if (test.getQuetionPaper() != null
                && test.getQuetionPaper().getTheoryQuetions() != null
                && !test.getQuetionPaper().getTheoryQuetions().isEmpty()) {

            List<TheoryQuetion> theoryQs      = test.getQuetionPaper().getTheoryQuetions();
            List<String>        answerKeyList  = (test.getAnswerKey() != null && test.getAnswerKey().getTheoryAnswers() != null)
                                                  ? test.getAnswerKey().getTheoryAnswers() : new ArrayList<>();
            List<String>        studentTyped   = (answer != null && answer.getTheoryAnswers() != null)
                                                  ? answer.getTheoryAnswers() : new ArrayList<>();

            sb.append("=== THEORY QUESTIONS, ANSWER KEY & STUDENT ANSWERS ===\n");
            for (int i = 0; i < theoryQs.size(); i++) {
                TheoryQuetion q = theoryQs.get(i);
                sb.append("Theory Q").append(i + 1).append(": ")
                  .append(limitText(q != null ? q.getQuetion() : "", 500)).append('\n');
                sb.append("  Answer Key: ")
                  .append(i < answerKeyList.size() ? limitText(answerKeyList.get(i), 700) : "[Not provided]").append('\n');
                sb.append("  Student's Typed Answer: ")
                  .append(i < studentTyped.size() && studentTyped.get(i) != null && !studentTyped.get(i).isBlank()
                          ? limitText(studentTyped.get(i), 700) : "[Not provided — check OCR pages below]").append('\n');
            }
            sb.append('\n');
        }

        // ── OCR pages ──────────────────────────────────────────────────────
        if (ocrPages != null && !ocrPages.isEmpty()) {
            sb.append("=== OCR EXTRACTED ANSWER SHEET PAGES ===\n");
            sb.append("(Use these pages to identify the student's handwritten theory answers.)\n");
            for (int i = 0; i < ocrPages.size(); i++) {
                sb.append("Page ").append(i + 1).append(":\n")
                  .append(limitText(ocrPages.get(i), 1400)).append('\n');
            }
        } else {
            sb.append("=== OCR DATA ===\n");
            sb.append("No scanned answer sheet available. Evaluate theory performance based on:\n");
            sb.append("  1. The official theory marks entered by the teacher (see OFFICIAL MARKS above).\n");
            sb.append("  2. The typed answers (if any) in the THEORY section above.\n");
            sb.append("  3. MCQ performance for overall context.\n");
        }

        return sb.toString();
    }

    private String safeValue(String value) {
        return value == null || value.isBlank() ? "N/A" : value.trim();
    }

    private String limitText(String value, int maxLength) {
        if (value == null) return "";
        String trimmed = value.trim();
        return trimmed.length() <= maxLength ? trimmed
                : trimmed.substring(0, Math.max(0, maxLength - 20)) + " ...[truncated]";
    }

    private List<String> resolveOcrPagesGraceful(int studentId, Test test, Answer answer) throws Exception {
        if (answer != null) {
            List<String> raw = answer.getRawTheoryAnswers();
            if (raw != null && !raw.isEmpty()) { System.out.println("[OCR] Using rawTheoryAnswers: " + raw.size()); return raw; }
            List<String> typed = answer.getTheoryAnswers();
            if (typed != null && !typed.isEmpty()) { System.out.println("[OCR] Using typed answers: " + typed.size()); return typed; }
        }

        if (test.getSubject() == null || test.getSubject().getClassroom() == null || test.getName() == null) {
            System.out.println("[OCR] Test metadata incomplete, cannot try local storage.");
            return new ArrayList<>();
        }

        List<byte[]> imageBytes;
        try {
            imageBytes = LocalStorageService.getImageBytes(
                    test.getSubject().getClassroom().getName(),
                    test.getSubject().getName(),
                    test.getName(), studentId);
        } catch (IOException storageEx) {
            System.out.println("[OCR] Local storage read failed: " + storageEx.getMessage());
            return new ArrayList<>();
        }

        if (imageBytes == null || imageBytes.isEmpty()) {
            System.out.println("[OCR] No stored images for studentId=" + studentId);
            return new ArrayList<>();
        }

        System.out.println("[OCR] Re-running OCR on " + imageBytes.size() + " image(s)...");
        Map<String, String> regenerated;
        try { regenerated = GoogleOcrService.detectDocumentRawText(imageBytes); }
        catch (IOException ocrEx) { System.out.println("[OCR] Re-OCR failed: " + ocrEx.getMessage()); return new ArrayList<>(); }

        List<String> pages = new ArrayList<>();
        if (regenerated != null && !regenerated.isEmpty()) {
            regenerated.keySet().stream()
                    .sorted((k1, k2) -> Integer.compare(extractNumber(k1), extractNumber(k2)))
                    .forEach(key -> pages.add(regenerated.get(key)));
        }
        System.out.println("[OCR] Re-OCR produced " + pages.size() + " page(s)");
        return pages;
    }

    public List<Photo> getAnswerSheetImages2(int studentId, int testId) throws IOException {
        Test test = this.getTest(testId);
        if (test == null) return new ArrayList<>();
        return GoogleDriveService.get(
                test.getSubject().getClassroom().getName(),
                test.getSubject().getName(),
                test.getName(),
                studentId
        );
    }

    public Result getResult2(int testId, int studentId) {
        Optional<Test> testOpt = testRepository.findById(testId);
        if (testOpt.isEmpty()) return null;
        if (!"checked".equalsIgnoreCase(testOpt.get().getStatus())) return null;
        return resultRepository.findByStudentIdAndTest_Id(studentId, testId).orElse(null);
    }
}
