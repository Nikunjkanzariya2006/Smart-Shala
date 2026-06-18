import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import BASE_URL from "../../api";

// ============================================================
// EvaluateTest.jsx — UPDATED
// NEW FEATURE: AI Overview button for each student theory answer
//   - Teacher marks add karne se PAHLE "AI Overview" button click
//     kare → AiOverview page pe full AI analysis milegi
//   - Wahi AiOverview.jsx component reuse kiya (isTeacher=true)
// BUG FIX: AI Overview button sahi question index bhejta hai
// ============================================================

const EvaluateTest = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const testId      = searchParams.get("testId");
  const BearerToken = localStorage.getItem("token");

  const [testDetails, setTestDetails]         = useState(null);
  const [loading, setLoading]                 = useState(true);
  const [error, setError]                     = useState(null);
  const [expandedStudentId, setExpandedStudentId] = useState(null);
  const [markInputs, setMarkInputs]           = useState({});
  const [submittingMarks, setSubmittingMarks] = useState({});
  const [publishLoading, setPublishLoading]   = useState(false);
  const [publishMsg, setPublishMsg]           = useState("");
  const [publishMsgType, setPublishMsgType]   = useState("error");

  // Track which AI overview is loading (key: `${studentId}-${qIndex}`)
  const [aiLoadingKey, setAiLoadingKey]       = useState(null);

  const fetchTestDetails = async () => {
    if (!testId) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${BASE_URL}/teacher/getTestData?testId=${testId}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${BearerToken}`,
          "Content-Type": "application/json",
        },
      });
      if (!response.ok) throw new Error("Failed to fetch test data.");
      const data = await response.json();
      setTestDetails(data);
    } catch (err) {
      setError(err.message || "Failed to load test details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTestDetails(); }, [testId]);

  /* -------- Add Theory Marks -------- */
  const handleAddMarks = async (studentId) => {
    const marks = markInputs[studentId];
    if (marks === undefined || marks === "") {
      alert("Please enter marks before submitting.");
      return;
    }
    setSubmittingMarks((prev) => ({ ...prev, [studentId]: true }));
    try {
      const response = await fetch(
        `${BASE_URL}/teacher/addTheoryMarks?studentId=${studentId}&testId=${testId}&marks=${marks}`,
        {
          method: "GET",
          headers: { Authorization: `Bearer ${BearerToken}`, "Content-Type": "application/json" },
        }
      );
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to add marks.");
      }
      alert(`Marks added successfully for Student ID: ${studentId}`);
      setMarkInputs((prev) => ({ ...prev, [studentId]: "" }));
      await fetchTestDetails();
    } catch (err) {
      alert(err.message || "Error submitting marks.");
    } finally {
      setSubmittingMarks((prev) => ({ ...prev, [studentId]: false }));
    }
  };

  /* -------- Publish -------- */
  const handlePublish = async () => {
    setPublishLoading(true);
    setPublishMsg("");
    try {
      const response = await fetch(`${BASE_URL}/teacher/publishResult?testId=${testId}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${BearerToken}`, "Content-Type": "application/json" },
      });
      const resData = await response.json();
      if (resData.status === "published") {
        setPublishMsg("Results published! Students can now view their scorecards.");
        setPublishMsgType("success");
        await fetchTestDetails();
      } else {
        setPublishMsg(`Cannot publish: ${resData.status}. Make sure all theory answers are graded.`);
        setPublishMsgType("error");
      }
    } catch (err) {
      setPublishMsg("Failed to publish. Please try again.");
      setPublishMsgType("error");
    } finally {
      setPublishLoading(false);
    }
  };

  /* -------- Navigate to AI Overview (Teacher) -------- */
  // BUG FIX: index passed as number directly — avoids falsy-0 issue
  const handleAiOverview = (studentId, questionIndex, studentAnswer) => {
    if (!studentAnswer || studentAnswer.trim() === "") {
      alert("Student has not submitted an answer for this question.");
      return;
    }
    navigate("/teacherlayout/teacher/student/aiOverview", {
      state: {
        testId:       Number(testId),
        quetionIndex: questionIndex,   // number — safe for index 0
        answer:       studentAnswer,
        isTeacher:    true,
        studentId:    studentId,
      },
    });
  };

  /* -------- Loading / Error States -------- */
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <i className="fa-solid fa-circle-notch animate-spin text-3xl text-indigo-500 mb-3"></i>
        <p className="text-sm text-zinc-400">Loading test evaluation data...</p>
      </div>
    );
  }

  if (error || !testDetails) {
    return (
      <div className="p-8 rounded-2xl bg-zinc-900 border border-zinc-800 text-center max-w-xl mx-auto space-y-4">
        <i className="fa-solid fa-circle-exclamation text-4xl text-rose-500"></i>
        <h2 className="text-xl font-bold text-white">Failed to Load Test</h2>
        <p className="text-sm text-zinc-400">{error}</p>
        <button
          onClick={() => navigate(-1)}
          className="px-5 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-semibold border border-zinc-700 cursor-pointer"
        >
          Go Back
        </button>
      </div>
    );
  }

  const theoryQuestions   = testDetails.quetionPaper?.theoryQuetions     || [];
  const mcqQuestions      = testDetails.quetionPaper?.mcqTypeQuetionList || [];
  const theoryAnswerKey   = testDetails.answerKey?.theoryAnswers          || [];
  const studentAnswers    = testDetails.answers                           || [];
  const results           = testDetails.results                           || [];

  const getResult = (studentId) => results.find((r) => r.studentId === studentId);

  /* -------- Render -------- */
  return (
    <div className="space-y-6">
      {/* Back */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-zinc-400 hover:text-white transition-all text-sm font-semibold cursor-pointer"
      >
        <i className="fa-solid fa-arrow-left"></i>
        <span>Back to Tests</span>
      </button>

      {/* Header */}
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] text-indigo-400 font-extrabold tracking-wider uppercase">Evaluation Panel</span>
          <h1 className="text-2xl font-extrabold text-white mt-1">{testDetails.name}</h1>
          <div className="flex items-center gap-4 mt-1 text-xs text-zinc-400 font-semibold uppercase">
            <span>MCQ: {mcqQuestions.length}</span>
            <span>•</span>
            <span>Theory: {theoryQuestions.length}</span>
            <span>•</span>
            <span>
              Status:{" "}
              <span className={
                testDetails.status === "checked"  ? "text-indigo-400 font-bold" :
                testDetails.status === "complete" ? "text-amber-400 font-bold"  : "text-zinc-400 font-bold"
              }>
                {testDetails.status?.toUpperCase()}
              </span>
            </span>
          </div>
        </div>

        {/* Publish Button */}
        {testDetails.status === "complete" && (
          <button
            onClick={handlePublish}
            disabled={publishLoading}
            className="py-3 px-6 rounded-xl text-white font-bold bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-500/25 active:scale-[0.98] transition-all text-sm flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {publishLoading
              ? <><i className="fa-solid fa-circle-notch animate-spin"></i><span>Publishing...</span></>
              : <><i className="fa-solid fa-bullhorn"></i><span>Publish Results</span></>}
          </button>
        )}
        {testDetails.status === "checked" && (
          <span className="px-4 py-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-bold uppercase">
            Results Published ✓
          </span>
        )}
      </div>

      {/* Publish Message */}
      {publishMsg && (
        <div className={`p-4 rounded-xl text-sm flex items-center gap-3 ${
          publishMsgType === "success"
            ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
            : "bg-rose-500/10 border border-rose-500/20 text-rose-400"
        }`}>
          <i className={`fa-solid ${publishMsgType === "success" ? "fa-circle-check" : "fa-circle-exclamation"}`}></i>
          <span>{publishMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* ===== LEFT: Question Paper + Answer Key ===== */}
        <div className="space-y-6">

          {/* MCQ */}
          {mcqQuestions.length > 0 && (
            <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
              <h3 className="text-sm font-bold text-indigo-400 uppercase tracking-wider border-b border-zinc-800 pb-2 flex items-center gap-2">
                <i className="fa-solid fa-square-poll-horizontal"></i>
                Section A — MCQ Questions
              </h3>
              {mcqQuestions.map((q, idx) => (
                <div key={q.id || idx} className="p-4 rounded-xl bg-zinc-950/50 border border-zinc-800 space-y-2">
                  <p className="text-xs font-bold text-zinc-200">Q{idx + 1}. {q.quetion}</p>
                  <div className="grid grid-cols-2 gap-1 text-[10px] text-zinc-400 pl-2">
                    <span>A. {q.A}</span><span>B. {q.B}</span>
                    <span>C. {q.C}</span><span>D. {q.D}</span>
                  </div>
                  <p className="text-[10px] text-indigo-400 font-semibold border-t border-zinc-800 pt-1.5">
                    ✓ Correct: Option {testDetails.answerKey?.mcqAnswers?.[idx]}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Theory + Answer Key */}
          {theoryQuestions.length > 0 && (
            <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
              <h3 className="text-sm font-bold text-indigo-400 uppercase tracking-wider border-b border-zinc-800 pb-2 flex items-center gap-2">
                <i className="fa-solid fa-file-invoice"></i>
                Section B — Theory Questions & Answer Key
              </h3>
              {theoryQuestions.map((q, idx) => (
                <div key={q.id || idx} className="p-4 rounded-xl bg-zinc-950/50 border border-zinc-800 space-y-2">
                  <p className="text-xs font-bold text-zinc-200">Q{idx + 1}. {q.quetion}</p>
                  <div className="p-3 rounded-lg bg-indigo-500/5 border border-indigo-500/10">
                    <span className="block text-[9px] font-bold text-indigo-400 uppercase mb-1">Model Answer Key</span>
                    <p className="text-[11px] text-zinc-300 leading-relaxed">
                      {theoryAnswerKey[idx] || "No model answer provided."}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ===== RIGHT: Student Submissions ===== */}
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
          <h3 className="text-sm font-bold text-indigo-400 uppercase tracking-wider border-b border-zinc-800 pb-2 flex items-center gap-2">
            <i className="fa-solid fa-users"></i>
            Student Submissions ({studentAnswers.length})
          </h3>

          {studentAnswers.length === 0 ? (
            <p className="text-xs text-zinc-500 py-4">No students have submitted this test yet.</p>
          ) : (
            <div className="space-y-4">
              {studentAnswers.map((studentAns) => {
                const sid      = studentAns.studentId;
                const result   = getResult(sid);
                const isExpanded = expandedStudentId === sid;
                const isGraded   = result?.status === true;

                return (
                  <div key={sid} className="p-4 rounded-xl bg-zinc-950/50 border border-zinc-800 space-y-3">

                    {/* Student Header Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center text-xs font-bold">
                          {sid}
                        </div>
                        <div>
                          <span className="text-xs font-bold text-zinc-200">Student ID: {sid}</span>
                          {result && (
                            <div className="text-[10px] text-zinc-500 mt-0.5">
                              MCQ: {result.mcqMarks || 0} marks
                              {result.theoryMarks > 0 && ` | Theory: ${result.theoryMarks} marks`}
                              {" | "}
                              <span className={isGraded ? "text-emerald-400" : "text-amber-400"}>
                                {isGraded ? "✓ Graded" : "⏳ Pending Theory"}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => setExpandedStudentId(isExpanded ? null : sid)}
                        className="py-1.5 px-3 rounded-lg text-[10px] font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 cursor-pointer"
                      >
                        {isExpanded ? "Close" : "View Answers"}
                      </button>
                    </div>

                    {/* Expanded Section */}
                    {isExpanded && (
                      <div className="space-y-3">

                        {/* MCQ Answers */}
                        {studentAns.mcqAnswers?.length > 0 && (
                          <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 space-y-1.5">
                            <span className="block text-[9px] font-bold text-zinc-500 uppercase">MCQ Answers Submitted</span>
                            <div className="flex flex-wrap gap-2">
                              {studentAns.mcqAnswers.map((ans, i) => (
                                <span key={i} className="px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-zinc-300">
                                  Q{i + 1}: {ans || "—"}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Theory Answers — with AI Overview button */}
                        {studentAns.theoryAnswers?.length > 0 && (
                          <div className="space-y-3">
                            <span className="block text-[9px] font-bold text-zinc-500 uppercase">Theory Answers Written</span>
                            {studentAns.theoryAnswers.map((ans, i) => (
                              <div key={i} className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 space-y-2">
                                {/* Question label */}
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex-1">
                                    <span className="block font-bold text-zinc-500 text-[9px] uppercase mb-1">
                                      Answer Q{i + 1}
                                      {theoryQuestions[i] && (
                                        <span className="text-zinc-600 font-normal ml-1 normal-case">
                                          — {theoryQuestions[i].quetion}
                                        </span>
                                      )}
                                    </span>
                                    <p className="text-[11px] text-zinc-300 leading-relaxed">
                                      {ans || <span className="text-zinc-600 italic">No answer written.</span>}
                                    </p>
                                  </div>
                                </div>

                                {/* ===== AI Overview Button (NEW FEATURE) ===== */}
                                {ans && ans.trim() !== "" && (
                                  <div className="flex items-center justify-between pt-1 border-t border-zinc-800/60">
                                    <span className="text-[9px] text-zinc-600 font-semibold uppercase">
                                      AI Overview available
                                    </span>
                                    <button
                                      onClick={() => handleAiOverview(sid, i, ans)}
                                      className="py-1.5 px-3 rounded-lg text-[10px] font-bold bg-indigo-600/15 hover:bg-indigo-600/30 text-indigo-400 border border-indigo-500/20 hover:border-indigo-500/40 cursor-pointer flex items-center gap-1.5 transition"
                                    >
                                      <i className="fa-solid fa-brain text-[9px]"></i>
                                      <span>AI Overview</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Add Theory Marks */}
                        {theoryQuestions.length > 0 && (
                          <div className="p-3 rounded-lg bg-indigo-500/5 border border-indigo-500/10 space-y-2">
                            <span className="block text-[9px] font-bold text-indigo-400 uppercase">
                              Enter Theory Marks (out of {testDetails.quetionPaper?.theoryMarks || "—"})
                            </span>
                            <div className="flex gap-2">
                              <input
                                type="number"
                                min="0"
                                max={testDetails.quetionPaper?.theoryMarks || 100}
                                value={markInputs[sid] ?? ""}
                                onChange={(e) => setMarkInputs((prev) => ({ ...prev, [sid]: e.target.value }))}
                                placeholder="Enter marks..."
                                className="flex-1 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white text-xs focus:outline-none focus:border-indigo-500/50"
                              />
                              <button
                                onClick={() => handleAddMarks(sid)}
                                disabled={submittingMarks[sid]}
                                className="py-2 px-4 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer disabled:opacity-60 flex items-center gap-1.5"
                              >
                                {submittingMarks[sid]
                                  ? <i className="fa-solid fa-circle-notch animate-spin"></i>
                                  : <i className="fa-solid fa-check"></i>}
                                <span>Submit</span>
                              </button>
                            </div>
                            {isGraded && (
                              <p className="text-[10px] text-emerald-400 font-semibold">
                                ✓ Theory marks already saved: {result?.theoryMarks}
                              </p>
                            )}
                          </div>
                        )}

                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EvaluateTest;
