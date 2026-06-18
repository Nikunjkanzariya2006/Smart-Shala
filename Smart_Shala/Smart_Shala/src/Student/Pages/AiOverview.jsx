import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import BASE_URL from "../../api";

// ============================================================
// AiOverview.jsx — FIXED + SHARED (Student & Teacher)
//
// Bug Fixes:
//   1. quetionIndex=0 treated as falsy via || → fixed with ??
//   2. Teacher uses POST /teacher/getAiOverview endpoint
//      Student uses POST /student/getAiOverview endpoint
//   3. answer passed as-is in state (no URL encoding issues)
// ============================================================

const AiOverview = () => {
  const location  = useLocation();
  const navigate  = useNavigate();

  const state       = location.state || {};
  const queryParams = new URLSearchParams(location.search);

  // BUG FIX: Use ?? so index=0 is never skipped
  const testId       = state.testId       ?? queryParams.get("testId");
  const quetionIndex = state.quetionIndex ?? queryParams.get("quetionIndex");
  const answer       = state.answer       ?? queryParams.get("answer");
  const isTeacher    = state.isTeacher    ?? false;
  const studentId    = state.studentId    ?? null;

  const BearerToken = localStorage.getItem("token");

  const [aiData, setAiData]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => {
    // BUG FIX: check null/undefined explicitly, not falsy
    if (testId == null || quetionIndex == null || !answer) {
      setError("Invalid parameters. Please go back and try again.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    // Teacher uses teacher endpoint; student uses student endpoint
    const endpoint = isTeacher
      ? `${BASE_URL}/teacher/getAiOverview`
      : `${BASE_URL}/student/getAiOverview`;

    fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${BearerToken}`,
        "ngrok-skip-browser-warning": "true",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        testId:       Number(testId),
        quetionIndex: Number(quetionIndex),
        answer,
      }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("AI evaluation failed. Check Spring AI config and API key.");
        return res.json();
      })
      .then((data) => setAiData(data))
      .catch((err) => setError(err.message || "An error occurred while fetching AI overview."))
      .finally(() => setLoading(false));
  }, [testId, quetionIndex, answer, isTeacher]);

  /* -------- Loading -------- */
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <i className="fa-solid fa-circle-notch animate-spin text-4xl text-indigo-500 mb-4"></i>
        <p className="text-sm text-zinc-400">SmartShala AI is evaluating the response...</p>
      </div>
    );
  }

  /* -------- Error -------- */
  if (error) {
    return (
      <div className="p-8 rounded-2xl bg-zinc-900 border border-zinc-800 text-center max-w-xl mx-auto space-y-4">
        <i className="fa-solid fa-circle-exclamation text-4xl text-rose-500"></i>
        <h2 className="text-xl font-bold text-white">AI Evaluation Failed</h2>
        <p className="text-sm text-zinc-400">{error}</p>
        <button
          onClick={() => navigate(-1)}
          className="px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold border border-zinc-700 cursor-pointer"
        >
          Go Back
        </button>
      </div>
    );
  }

  /* -------- Verdict Styles -------- */
  const getVerdictStyles = (verdict = "") => {
    const v = verdict.toLowerCase();
    if (v.includes("correct") && !v.includes("partial"))
      return { bg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400", label: "Correct" };
    if (v.includes("partial"))
      return { bg: "bg-amber-500/10 border-amber-500/20 text-amber-400", label: "Partially Correct" };
    return { bg: "bg-rose-500/10 border-rose-500/20 text-rose-400", label: "Incorrect" };
  };

  const verdictStyles = getVerdictStyles(aiData?.verdict);

  /* -------- Render -------- */
  return (
    <div className="space-y-6">
      {/* Back Button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-zinc-400 hover:text-white transition-all text-sm font-semibold cursor-pointer"
      >
        <i className="fa-solid fa-arrow-left"></i>
        <span>{isTeacher ? "Back to Evaluation Panel" : "Back to Answer Sheet"}</span>
      </button>

      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="text-[10px] text-indigo-400 font-extrabold tracking-wider uppercase">
            {isTeacher ? "AI Grading Assistant — Teacher View" : "AI Virtual Grader"}
          </span>
          <h1 className="text-2xl font-extrabold text-white mt-1">AI Response Evaluation</h1>
          <p className="text-xs text-zinc-400 mt-1">
            {isTeacher
              ? `Reviewing Student ID ${studentId} — Question ${Number(quetionIndex) + 1}`
              : "Deep analysis of your subjective answer powered by SmartShala AI."}
          </p>
        </div>

        {/* Score + Verdict */}
        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className="text-[10px] font-bold text-zinc-500 uppercase block">Verdict</span>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${verdictStyles.bg} inline-block mt-1`}>
              {verdictStyles.label}
            </span>
          </div>
          <div className="w-16 h-16 rounded-full bg-zinc-950 border border-zinc-800 flex flex-col items-center justify-center shadow-inner">
            <span className="text-xl font-black text-white leading-none">{aiData?.score ?? 0}%</span>
            <span className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider mt-0.5">Score</span>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Student Answer */}
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4 h-fit">
          <h3 className="font-bold text-sm text-zinc-400 uppercase tracking-widest flex items-center gap-2">
            <i className="fa-solid fa-id-card text-indigo-400"></i>
            {isTeacher ? "Student Response" : "Your Response"}
          </h3>
          <div className="p-4 rounded-xl bg-zinc-950/80 border border-zinc-800 text-sm text-zinc-200 font-medium leading-relaxed whitespace-pre-wrap">
            {answer}
          </div>
        </div>

        {/* AI Analysis */}
        <div className="lg:col-span-2 space-y-6">

          {/* Feedback */}
          <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3">
            <h3 className="font-bold text-sm text-zinc-400 uppercase tracking-widest flex items-center gap-2">
              <i className="fa-solid fa-comments text-indigo-400"></i>
              Grader Feedback
            </h3>
            <p className="text-sm text-zinc-200 leading-relaxed font-medium">
              {aiData?.feedback || "No textual feedback provided."}
            </p>
          </div>

          {/* Strengths / Mistakes / Improvements */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/10 space-y-3">
              <h4 className="font-bold text-sm text-emerald-400 flex items-center gap-2">
                <i className="fa-solid fa-circle-check"></i>
                Key Strengths
              </h4>
              {aiData?.strengths?.length > 0 ? (
                <ul className="space-y-2 text-xs text-zinc-300 font-medium">
                  {aiData.strengths.map((str, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-emerald-500 font-bold mt-0.5">•</span>
                      <span>{str}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-zinc-500">No specific strengths noted.</p>
              )}
            </div>

            <div className="p-5 rounded-2xl bg-rose-500/5 border border-rose-500/10 space-y-3">
              <h4 className="font-bold text-sm text-rose-400 flex items-center gap-2">
                <i className="fa-solid fa-circle-xmark"></i>
                Identified Mistakes
              </h4>
              {aiData?.mistakes?.length > 0 ? (
                <ul className="space-y-2 text-xs text-zinc-300 font-medium">
                  {aiData.mistakes.map((mis, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-rose-500 font-bold mt-0.5">•</span>
                      <span>{mis}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-zinc-500">No major mistakes detected.</p>
              )}
            </div>

            <div className="p-5 rounded-2xl bg-amber-500/5 border border-amber-500/10 space-y-3 md:col-span-2">
              <h4 className="font-bold text-sm text-amber-400 flex items-center gap-2">
                <i className="fa-solid fa-lightbulb"></i>
                Recommendations for Improvement
              </h4>
              {aiData?.improvements?.length > 0 ? (
                <ul className="space-y-2 text-xs text-zinc-300 font-medium">
                  {aiData.improvements.map((imp, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-amber-500 font-bold mt-0.5">•</span>
                      <span>{imp}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-zinc-500">No suggestions needed.</p>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default AiOverview;
