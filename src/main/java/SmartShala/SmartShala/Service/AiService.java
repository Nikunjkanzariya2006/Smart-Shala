package SmartShala.SmartShala.Service;

import SmartShala.SmartShala.Entities.AiOverviewResponse;
import SmartShala.SmartShala.Entities.StudentPerformanceReport;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

@Service
public class AiService {

    private final ChatClient chatClient;
    private final ObjectMapper objectMapper;

    @Autowired
    private RedisTemplate<String, Object> redisTemplate;

    @Value("${ai.cache.theory-ttl:86400}")
    private long theoryTtlSeconds;

    @Value("${ai.cache.report-ttl:3600}")
    private long reportTtlSeconds;

    private static final int MAX_RETRIES = 2;
    private static final long RETRY_DELAY_MS = 3000;

    private static final String THEORY_KEY_PREFIX = "ai:theory:";
    private static final String REPORT_KEY_PREFIX  = "ai:report:";

    public AiService(ChatModel chatModel, ObjectMapper objectMapper) {
        this.chatClient = ChatClient.builder(chatModel).build();
        this.objectMapper = objectMapper;
    }

    // ── Theory Evaluation (with testId + questionIndex for cache) ──────────
    public AiOverviewResponse evaluateTheoryAnswer(String answer, String answerKey, int testId, int questionIndex) {
        String cacheKey = THEORY_KEY_PREFIX + testId + ":" + questionIndex + ":" + answer.trim().hashCode();
        AiOverviewResponse cached = getFromCache(cacheKey, AiOverviewResponse.class);
        if (cached != null) return cached;

        AiOverviewResponse response = callAiForTheoryEvaluation(answer, answerKey, null);
        if (response != null && !"error".equals(response.getVerdict())) {
            saveToCache(cacheKey, response, theoryTtlSeconds);
        }
        return response;
    }

    // ── Theory Evaluation (with question text for richer context) ─────────
    public AiOverviewResponse evaluateTheoryAnswer(String answer, String answerKey,
                                                    int testId, int questionIndex, String questionText) {
        String cacheKey = THEORY_KEY_PREFIX + testId + ":" + questionIndex + ":" + answer.trim().hashCode();
        AiOverviewResponse cached = getFromCache(cacheKey, AiOverviewResponse.class);
        if (cached != null) return cached;

        AiOverviewResponse response = callAiForTheoryEvaluation(answer, answerKey, questionText);
        if (response != null && !"error".equals(response.getVerdict())) {
            saveToCache(cacheKey, response, theoryTtlSeconds);
        }
        return response;
    }

    // ── Theory Evaluation (no-id fallback) ────────────────────────────────
    public AiOverviewResponse evaluateTheoryAnswer(String answer, String answerKey) {
        String cacheKey = THEORY_KEY_PREFIX + "noid:" + answer.trim().hashCode();
        AiOverviewResponse cached = getFromCache(cacheKey, AiOverviewResponse.class);
        if (cached != null) return cached;

        AiOverviewResponse response = callAiForTheoryEvaluation(answer, answerKey, null);
        if (response != null && !"error".equals(response.getVerdict())) {
            saveToCache(cacheKey, response, theoryTtlSeconds);
        }
        return response;
    }

    // ── Performance Report (with studentId + testId for cache) ────────────
    public StudentPerformanceReport generateStudentPerformanceReport(String context, int studentId, int testId) {
        String cacheKey = REPORT_KEY_PREFIX + studentId + ":" + testId + ":" + context.hashCode();
        StudentPerformanceReport cached = getFromCache(cacheKey, StudentPerformanceReport.class);
        if (cached != null) return cached;

        StudentPerformanceReport report = callAiForStudentReport(context);
        if (report != null && report.getOverallScore() > 0) {
            saveToCache(cacheKey, report, reportTtlSeconds);
        }
        return report;
    }

    // ── Performance Report (no-id fallback) ───────────────────────────────
    public StudentPerformanceReport generateStudentPerformanceReport(String context) {
        String cacheKey = REPORT_KEY_PREFIX + "noid:" + context.hashCode();
        StudentPerformanceReport cached = getFromCache(cacheKey, StudentPerformanceReport.class);
        if (cached != null) return cached;

        StudentPerformanceReport report = callAiForStudentReport(context);
        if (report != null && report.getOverallScore() > 0) {
            saveToCache(cacheKey, report, reportTtlSeconds);
        }
        return report;
    }

    // ── Cache Invalidation ─────────────────────────────────────────────────
    public void invalidateReportCache(int studentId, int testId) {
        String pattern = REPORT_KEY_PREFIX + studentId + ":" + testId + ":*";
        try {
            var keys = redisTemplate.keys(pattern);
            if (keys != null && !keys.isEmpty()) {
                redisTemplate.delete(keys);
                System.out.println("[AiService] Cache invalidated for studentId=" + studentId
                        + " testId=" + testId + " (" + keys.size() + " key(s) deleted)");
            }
        } catch (Exception e) {
            System.err.println("[AiService] Cache invalidation failed: " + e.getMessage());
        }
    }

    // ── Redis helpers ──────────────────────────────────────────────────────
    @SuppressWarnings("unchecked")
    private <T> T getFromCache(String key, Class<T> type) {
        try {
            Object cached = redisTemplate.opsForValue().get(key);
            if (cached != null && type.isInstance(cached)) {
                System.out.println("[AiService] Cache HIT key=" + key);
                return (T) cached;
            }
        } catch (Exception e) {
            System.err.println("[AiService] Redis GET failed key=" + key + ": " + e.getMessage());
        }
        return null;
    }

    private void saveToCache(String key, Object value, long ttlSeconds) {
        try {
            redisTemplate.opsForValue().set(key, value, ttlSeconds, TimeUnit.SECONDS);
            System.out.println("[AiService] Cached key=" + key + " TTL=" + ttlSeconds + "s");
        } catch (Exception e) {
            System.err.println("[AiService] Redis SET failed key=" + key + ": " + e.getMessage());
        }
    }

    // ── Internal: AI call for theory evaluation ────────────────────────────
    private AiOverviewResponse callAiForTheoryEvaluation(String answer, String answerKey, String questionText) {
        String prompt = buildPrompt(answer, answerKey, questionText);

        for (int attempt = 1; attempt <= MAX_RETRIES; attempt++) {
            try {
                String rawResponse = chatClient.prompt().user(prompt).call().content();
                return parseResponse(rawResponse);
            } catch (Exception e) {
                System.err.println("[AiService] Theory eval attempt " + attempt + " failed: " + e.getMessage());
                if (attempt < MAX_RETRIES) sleepSafely(RETRY_DELAY_MS);
            }
        }

        AiOverviewResponse fallback = new AiOverviewResponse();
        fallback.setCorrect(false);
        fallback.setVerdict("error");
        fallback.setScore(0);
        fallback.setFeedback("AI evaluation temporarily unavailable. Please try again later.");
        return fallback;
    }

    // ── Internal: AI call for performance report ───────────────────────────
    private StudentPerformanceReport callAiForStudentReport(String context) {
        String prompt = buildStudentReportPrompt(context);

        for (int attempt = 1; attempt <= MAX_RETRIES; attempt++) {
            try {
                String rawResponse = chatClient.prompt().user(prompt).call().content();
                return parseStudentReport(rawResponse);
            } catch (Exception e) {
                System.err.println("[AiService] Report gen attempt " + attempt + " failed: " + e.getMessage());
                if (attempt < MAX_RETRIES) sleepSafely(RETRY_DELAY_MS);
            }
        }

        StudentPerformanceReport fallback = new StudentPerformanceReport();
        fallback.setOverallScore(0);
        fallback.setOverallPerformance("Report generation temporarily unavailable");
        fallback.setShortSummary("AI service is temporarily unavailable. Please try sending the report again in a few minutes.");
        return fallback;
    }

    private void sleepSafely(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); }
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  PROMPT 1 — Theory Answer Evaluation  (UPGRADED — v3)
    // ══════════════════════════════════════════════════════════════════════════
    private String buildPrompt(String studentAnswer, String answerKey, String questionText) {

        String questionSection = (questionText != null && !questionText.isBlank())
                ? "QUESTION:\n" + questionText.trim() + "\n\n"
                : "";

        String answerSection = (studentAnswer == null || studentAnswer.isBlank())
                ? "[STUDENT LEFT THIS BLANK]"
                : studentAnswer.trim();

        return """
You are a strict but fair school examiner. Your only job is to evaluate one theory answer.

You will receive:
  1. The question asked (if available)
  2. The official answer key written by the teacher
  3. The student's written answer

Your task: Compare the student's answer against the answer key, find every matching point
and every missing or wrong point, assign an honest score, and return a detailed JSON report.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
%s
OFFICIAL ANSWER KEY (teacher-written, treat as 100%% correct):
%s

STUDENT'S ANSWER:
%s
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

SCORING RUBRIC (score must be 0–100):
  95–100 → Student covered every key point completely and accurately.
  80–94  → Student covered most key points; only 1-2 minor gaps or phrasings off.
  60–79  → Student covered several key points but missed some important ones.
  35–59  → Student mentioned some relevant ideas but was largely incomplete or vague.
  10–34  → Student wrote something but it is mostly wrong or very insufficient.
  0–9    → Answer is blank, random text, or completely irrelevant to the question.

VERDICT RULES (must match the score exactly):
  score >= 80          → "correct"
  score 30 to 79       → "partially_correct"
  score < 30           → "incorrect"

FIELD-BY-FIELD RULES (follow these strictly):

  "correct"      → boolean: true if score >= 80, false otherwise.

  "verdict"      → One of: "correct", "partially_correct", "incorrect"
                   Must match score band above. No other values allowed.

  "score"        → Integer 0–100. Be precise — do not always round to 0, 50, or 100.
                   A partially correct answer with 3 out of 5 key points = ~60.

  "feedback"     → Exactly 2–3 sentences. Mention the score. Acknowledge what the
                   student did correctly (even if little). End with specific encouragement
                   about what to revise. Write in simple English suitable for school students.
                   Example: "You scored 62 out of 100. You correctly explained the process
                   of evaporation but missed condensation and precipitation. Revise the
                   complete water cycle diagram to fill these gaps."

  "strengths"    → Array of strings. List SPECIFIC sentences, facts, or concepts the
                   student wrote that match the answer key.
                   BAD: "Good effort." / "Student attempted the answer."
                   GOOD: "Correctly stated that photosynthesis occurs in the chloroplast."
                   GOOD: "Accurately listed evaporation as the first stage of the water cycle."
                   If score is 0 (blank/gibberish): ["No correct points identified."]
                   Minimum 1 item always.

  "mistakes"     → Array of strings. List SPECIFIC facts, key points, or concepts from
                   the answer key that the student MISSED or got WRONG.
                   BAD: "Answer was incomplete."
                   GOOD: "Did not mention the role of chlorophyll in absorbing light."
                   GOOD: "Confused condensation with evaporation — wrote the opposite definition."
                   If blank answer: list the top 2-3 key points that were expected.
                   Minimum 1 item always.

  "improvements" → Array of strings. Give ACTIONABLE, SUBJECT-SPECIFIC revision tips.
                   BAD: "Study more." / "Read the chapter again."
                   GOOD: "Revise the diagram of the water cycle — focus on condensation and precipitation."
                   GOOD: "Practice writing the steps of photosynthesis in order without looking at the book."
                   Minimum 1 item always.

CRITICAL RULES:
  - Return ONLY valid JSON. No markdown. No code fences. No text outside the JSON object.
  - Do NOT make up content. Base everything strictly on what the student wrote vs the answer key.
  - Do NOT give a high score just to be kind. A blank or wrong answer must score 0–10.
  - Do NOT repeat the same point in strengths AND mistakes.

REQUIRED OUTPUT FORMAT (return ONLY this JSON, nothing else):
{
  "correct": true or false,
  "verdict": "correct" | "partially_correct" | "incorrect",
  "score": 0–100,
  "feedback": "2–3 sentence encouraging but honest summary with score",
  "strengths": ["specific correct point 1", "specific correct point 2"],
  "mistakes": ["specific missing or wrong point 1", "specific mistake 2"],
  "improvements": ["actionable revision tip 1", "actionable revision tip 2"]
}
""".formatted(questionSection, answerKey.trim(), answerSection);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  PROMPT 2 — Student Performance Report  (UPGRADED — v3)
    // ══════════════════════════════════════════════════════════════════════════
    private String buildStudentReportPrompt(String context) {
        return """
You are an expert school examiner and academic counsellor. Your task is to generate a
complete, accurate, and actionable performance report for one student based on their
test data.

You will receive structured context that includes:
  - Student name and ID
  - Test name and subject
  - Theory questions and the official answer key
  - Official MCQ marks and theory marks (use these as the primary basis for scoring)
  - OCR-extracted text from the student's answer sheet (if available; use for qualitative analysis)

Your output will be sent directly to the student by email, so it must be:
  - Honest (don't inflate scores or give empty praise)
  - Specific (name actual topics, questions, concepts — not vague generalities)
  - Encouraging (constructive and warm in tone, never harsh or discouraging)
  - Actionable (tell the student EXACTLY what to revise)

Return ONLY valid JSON — no markdown, no code fences, no text outside the JSON object.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STUDENT AND TEST DATA:
%s
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

FIELD-BY-FIELD RULES:

  "overallScore"      → Integer 0–100.
                        PRIMARY: Use (MCQ Marks + Theory Marks) ÷ total possible marks × 100.
                        If marks are not available, estimate from OCR answer quality vs answer key.
                        Be precise. Do not always round to 0, 50, or 100.

  "overallPerformance"→ One of exactly: "Excellent" | "Good" | "Satisfactory" | "Needs Improvement" | "Poor"
                        Match strictly to overallScore:
                          85–100 → "Excellent"
                          70–84  → "Good"
                          50–69  → "Satisfactory"
                          30–49  → "Needs Improvement"
                          0–29   → "Poor"

  "strengths"         → Array of 2–4 strings.
                        Name SPECIFIC topics, question areas, or concepts the student
                        answered well — based on marks data or OCR answers vs answer key.
                        BAD: "Student performed well." / "Tried hard."
                        GOOD: "Scored full MCQ marks — strong understanding of multiple-choice concepts."
                        GOOD: "Theory Q2 answer on photosynthesis was detailed and accurate."
                        If OCR unavailable: base on MCQ marks vs total MCQ questions.

  "weaknesses"        → Array of 2–4 strings.
                        Name SPECIFIC topics, question areas, or concepts where the student
                        lost marks or gave incomplete/wrong answers.
                        BAD: "Needs to work harder." / "Answer was incomplete."
                        GOOD: "Theory Q1: missed the definition of osmosis and wrote about diffusion instead."
                        GOOD: "Lost marks in MCQ section — likely confused similar concepts."
                        Be honest but kind. If OCR unavailable: infer from theory marks being low.

  "recommendations"   → Array of 2–4 strings.
                        Give ACTIONABLE, SUBJECT-SPECIFIC study advice referencing the actual
                        subject or topics in this test.
                        BAD: "Study more." / "Read the chapter again." / "Practice harder."
                        GOOD: "Revise Chapter 3 diagrams on the water cycle, focusing on condensation."
                        GOOD: "Practice writing definitions of key terms without looking at notes."
                        GOOD: "Attempt 10 MCQs daily on this topic to strengthen quick recall."

  "shortSummary"      → Exactly 3–4 sentences for the email body.
                        Must include: student's first name, test name, score or performance label,
                        one specific strength, and one specific thing to improve.
                        Tone: warm, supportive, like a caring teacher writing to a student.
                        Example: "Dear Ravi, we have reviewed your performance in the Science
                        Unit Test and you scored 68 out of 100 — a Good performance overall.
                        You showed strong understanding of evaporation and the water cycle in
                        your theory section. To improve further, we recommend revising the
                        condensation and precipitation topics with diagrams. Keep up the great
                        effort and you'll do even better next time!"

CRITICAL RULES:
  - Return ONLY valid JSON. No markdown. No code fences. No extra text.
  - Do NOT invent marks. Use only what is provided in the context.
  - Do NOT give "Excellent" or high scores just to be encouraging if marks don't support it.
  - If OCR text is absent, say so gracefully and base report on marks and test metadata.

REQUIRED OUTPUT FORMAT (return ONLY this JSON, nothing else):
{
  "overallScore": 0–100,
  "overallPerformance": "Excellent" | "Good" | "Satisfactory" | "Needs Improvement" | "Poor",
  "strengths": ["specific strength 1", "specific strength 2"],
  "weaknesses": ["specific weakness 1", "specific weakness 2"],
  "recommendations": ["actionable tip 1", "actionable tip 2"],
  "shortSummary": "3–4 warm, specific sentences for the student email"
}
""".formatted(context);
    }

    // ── Parsers ────────────────────────────────────────────────────────────
    private AiOverviewResponse parseResponse(String rawResponse) {
        if (rawResponse == null || rawResponse.isBlank()) {
            AiOverviewResponse r = new AiOverviewResponse();
            r.setVerdict("error"); r.setFeedback("AI returned an empty response.");
            return r;
        }
        try {
            JsonNode root = objectMapper.readTree(extractJsonBlock(rawResponse));
            AiOverviewResponse r = new AiOverviewResponse();
            r.setCorrect(root.path("correct").asBoolean(false));
            r.setVerdict(root.path("verdict").asText("partially_correct"));
            r.setScore(root.path("score").asInt(0));
            r.setFeedback(root.path("feedback").asText(rawResponse.trim()));
            r.setStrengths(readStringList(root.path("strengths")));
            r.setMistakes(readStringList(root.path("mistakes")));
            r.setImprovements(readStringList(root.path("improvements")));
            return r;
        } catch (Exception e) {
            AiOverviewResponse r = new AiOverviewResponse();
            r.setVerdict("unparsed"); r.setFeedback(rawResponse.trim());
            return r;
        }
    }

    private StudentPerformanceReport parseStudentReport(String rawResponse) {
        StudentPerformanceReport report = new StudentPerformanceReport();
        if (rawResponse == null || rawResponse.isBlank()) {
            report.setOverallPerformance("No AI response received");
            report.setShortSummary("AI returned an empty response.");
            return report;
        }
        try {
            JsonNode root = objectMapper.readTree(extractJsonBlock(rawResponse));
            report.setOverallScore(root.path("overallScore").asInt(0));
            report.setOverallPerformance(root.path("overallPerformance").asText("Needs Improvement"));
            report.setStrengths(readStringList(root.path("strengths")));
            report.setWeaknesses(readStringList(root.path("weaknesses")));
            report.setRecommendations(readStringList(root.path("recommendations")));
            report.setShortSummary(root.path("shortSummary").asText(rawResponse.trim()));
            return report;
        } catch (Exception e) {
            report.setOverallPerformance("unparsed");
            report.setShortSummary(rawResponse.trim());
            return report;
        }
    }

    private List<String> readStringList(JsonNode node) {
        List<String> values = new ArrayList<>();
        if (node != null && node.isArray()) node.forEach(item -> values.add(item.asText()));
        return values;
    }

    private String extractJsonBlock(String raw) {
        int start = raw.indexOf('{');
        int end   = raw.lastIndexOf('}');
        return (start >= 0 && end > start) ? raw.substring(start, end + 1) : raw;
    }
}
