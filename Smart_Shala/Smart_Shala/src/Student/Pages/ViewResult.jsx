import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import BASE_URL from "../../api";

// ─────────────────────────────────────────────────────────────────────────────
// ViewResult.jsx
//
// Shows:
//   1. MCQ + Theory marks scorecard (from /student/getResult)
//   2. AI Performance Report — fetched on demand via /student/sendResultEmail
//      (also sends the report to student's registered email automatically)
// ─────────────────────────────────────────────────────────────────────────────

const ViewResult = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const queryParams = new URLSearchParams(location.search);
  const tesTid = queryParams.get("tesTid");
  const studentId = queryParams.get("studentId");
  const BearerToken = localStorage.getItem("token");

  // Scorecard
  const [resultData, setResultData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // AI Report
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState(null);
  const [reportData, setReportData] = useState(null);

  // ── Fetch Scorecard ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!tesTid || !studentId) {
      setError("Invalid URL parameters.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);

    fetch(
      `${BASE_URL}/student/getResult?testId=${tesTid}&studentId=${studentId}`,
      {
        headers: {
          Authorization: `Bearer ${BearerToken}`,
          "Content-Type": "application/json",
        },
      }
    )
      .then((res) => {
        if (!res.ok)
          throw new Error(
            "Results are currently under evaluation. Please check back once the instructor publishes the marks."
          );
        return res.json();
      })
      .then((data) => setResultData(data))
      .catch((err) =>
        setError(err.message || "An error occurred while fetching the result.")
      )
      .finally(() => setLoading(false));
  }, [tesTid, studentId, BearerToken]);

  // ── Fetch AI Report + Send Email ─────────────────────────────────────────
  const handleGetAiReport = async () => {
    if (!tesTid || !studentId) return;
    setReportLoading(true);
    setReportError(null);
    setReportData(null);

    try {
      const res = await fetch(
        `${BASE_URL}/student/sendResultEmail?studentId=${encodeURIComponent(
          studentId
        )}&testId=${encodeURIComponent(tesTid)}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${BearerToken}`,
          },
        }
      );
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(
          errData?.error || errData?.message || "Failed to generate AI report."
        );
      }
      const data = await res.json();
      setReportData(data);
    } catch (err) {
      setReportError(err.message || "An error occurred while generating the report.");
    } finally {
      setReportLoading(false);
    }
  };

  // ── Helpers ───────────────────────────────────────────────────────────────
  const scoreColor = (score) => {
    if (score >= 75) return "text-emerald-400";
    if (score >= 50) return "text-amber-400";
    return "text-rose-400";
  };

  const scoreBg = (score) => {
    if (score >= 75) return "from-emerald-600 to-teal-600";
    if (score >= 50) return "from-amber-500 to-orange-500";
    return "from-rose-600 to-pink-600";
  };

  const performanceBadge = (perf = "") => {
    const p = perf.toLowerCase();
    if (p.includes("excellent") || p.includes("outstanding"))
      return "bg-emerald-500/15 border-emerald-500/30 text-emerald-300";
    if (p.includes("good") || p.includes("satisfactory"))
      return "bg-cyan-500/15 border-cyan-500/30 text-cyan-300";
    if (p.includes("average") || p.includes("partial"))
      return "bg-amber-500/15 border-amber-500/30 text-amber-300";
    return "bg-rose-500/15 border-rose-500/30 text-rose-300";
  };

  // ── Loading / Error States ────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <i className="fa-solid fa-circle-notch animate-spin text-4xl text-cyan-500 mb-4"></i>
        <p className="text-sm text-zinc-400">Loading your score metrics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 rounded-2xl bg-zinc-900 border border-zinc-800 text-center max-w-xl mx-auto space-y-4">
        <i className="fa-solid fa-clock text-4xl text-amber-500"></i>
        <h2 className="text-xl font-bold text-white">Result Pending</h2>
        <p className="text-sm text-zinc-400">{error}</p>
        <button
          onClick={() => navigate(-1)}
          className="px-5 py-2.5 rounded-xl bg-zinc-850 hover:bg-zinc-800 text-zinc-300 font-semibold border border-zinc-800 cursor-pointer"
        >
          Return to Subjects
        </button>
      </div>
    );
  }

  const mcqScore = resultData?.mcqMarks ?? 0;
  const theoryScore = resultData?.theoryMarks ?? 0;
  const totalScore = mcqScore + theoryScore;
  const isPassed =
    resultData?.status === true ||
    resultData?.status === "pass" ||
    resultData?.status === "true";

  // ── Main Render ────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Back */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-zinc-400 hover:text-white transition-all text-sm font-semibold cursor-pointer"
      >
        <i className="fa-solid fa-arrow-left"></i>
        <span>Back to Subjects</span>
      </button>

      {/* ── Scorecard Banner ── */}
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="text-[10px] text-cyan-400 font-extrabold tracking-wider uppercase">
            Exam Scorecard
          </span>
          <h1 className="text-2xl font-extrabold text-white mt-1">
            Assessment Performance
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Detailed scores and pass status for Test ID #{tesTid}.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className="text-[10px] font-bold text-zinc-500 uppercase block">
              Verdict
            </span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold border ${
                isPassed
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                  : "bg-rose-500/10 border-rose-500/20 text-rose-400"
              } inline-block mt-1`}
            >
              {isPassed ? "PASSED" : "FAILED"}
            </span>
          </div>
          <div className="w-16 h-16 rounded-full bg-zinc-950 border border-zinc-850 flex flex-col items-center justify-center shadow-inner">
            <span className="text-xl font-black text-white leading-none">
              {totalScore}
            </span>
            <span className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider mt-0.5">
              Total
            </span>
          </div>
        </div>
      </div>

      {/* ── Score Breakdown ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4 text-center">
          <div className="w-12 h-12 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center mx-auto">
            <i className="fa-solid fa-square-check text-lg"></i>
          </div>
          <div>
            <span className="block text-[10px] text-zinc-500 uppercase font-semibold">
              Section A: MCQ Marks
            </span>
            <h3 className="text-3xl font-extrabold text-white mt-1">{mcqScore}</h3>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4 text-center">
          <div className="w-12 h-12 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-400 flex items-center justify-center mx-auto">
            <i className="fa-solid fa-file-invoice text-lg"></i>
          </div>
          <div>
            <span className="block text-[10px] text-zinc-500 uppercase font-semibold">
              Section B: Theory Marks
            </span>
            <h3 className="text-3xl font-extrabold text-white mt-1">{theoryScore}</h3>
          </div>
        </div>
      </div>

      {/* ── Action Buttons ── */}
      <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
        <button
          onClick={() =>
            navigate(
              `/studentlayout/student/viewAnswers?studentId=${studentId}&testId=${tesTid}`
            )
          }
          className="px-6 py-3.5 rounded-xl text-white font-bold gradient-bg hover:opacity-90 shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer text-sm"
        >
          <i className="fa-solid fa-book-open-reader"></i>
          <span>View Detailed Answers &amp; AI Feedback</span>
        </button>

        <button
          onClick={handleGetAiReport}
          disabled={reportLoading}
          className="px-6 py-3.5 rounded-xl text-white font-bold bg-violet-600 hover:bg-violet-700 shadow-lg shadow-violet-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer text-sm disabled:opacity-50 disabled:pointer-events-none"
        >
          {reportLoading ? (
            <>
              <i className="fa-solid fa-circle-notch animate-spin"></i>
              <span>Generating AI Report...</span>
            </>
          ) : (
            <>
              <i className="fa-solid fa-wand-magic-sparkles"></i>
              <span>Get AI Performance Report</span>
            </>
          )}
        </button>
      </div>

      {/* ── Report Loading ── */}
      {reportLoading && (
        <div className="flex flex-col items-center justify-center py-16 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
          <div className="w-14 h-14 rounded-full bg-violet-500/10 border border-violet-500/20 flex items-center justify-center">
            <i className="fa-solid fa-circle-notch animate-spin text-2xl text-violet-400"></i>
          </div>
          <p className="text-sm text-zinc-300 font-semibold">
            SmartShala AI is analysing your answer sheet...
          </p>
          <p className="text-xs text-zinc-500">This may take a few seconds</p>
        </div>
      )}

      {/* ── Report Error ── */}
      {reportError && (
        <div className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-start gap-3 text-rose-400">
          <i className="fa-solid fa-circle-exclamation mt-0.5 flex-shrink-0"></i>
          <div>
            <p className="font-semibold text-sm">AI Report Failed</p>
            <p className="text-xs mt-0.5 opacity-80">{reportError}</p>
          </div>
        </div>
      )}

      {/* ── AI Performance Report ── */}
      {reportData && (
        <AiResultReport
          reportData={reportData}
          scoreColor={scoreColor}
          scoreBg={scoreBg}
          performanceBadge={performanceBadge}
        />
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// AiResultReport — Reusable inline AI report template
// ─────────────────────────────────────────────────────────────────────────────
const AiResultReport = ({ reportData, scoreColor, scoreBg, performanceBadge }) => {
  const report = reportData?.report || {};
  const score = report.overallScore ?? 0;
  const performance = report.overallPerformance || "—";
  const shortSummary = report.shortSummary || "";
  const strengths = report.strengths || [];
  const weaknesses = report.weaknesses || [];
  const recommendations = report.recommendations || [];

  return (
    <div className="space-y-6">
      {/* Divider */}
      <div className="flex items-center gap-4">
        <div className="flex-1 h-px bg-zinc-800"></div>
        <span className="text-[10px] font-extrabold text-violet-400 uppercase tracking-widest flex items-center gap-2">
          <i className="fa-solid fa-wand-magic-sparkles"></i> AI Performance Report
        </span>
        <div className="flex-1 h-px bg-zinc-800"></div>
      </div>

      {/* Report Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-violet-950/60 to-indigo-950/60 border border-violet-700/30 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="text-[10px] text-violet-400 font-extrabold tracking-wider uppercase">
            SmartShala AI Analysis
          </span>
          <h2 className="text-xl font-extrabold text-white mt-1">
            Your Answer Sheet Performance
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Generated from OCR-extracted handwritten answer sheet for{" "}
            <span className="text-violet-300 font-semibold">
              {reportData?.testName || "this test"}
            </span>
          </p>
          {reportData?.email && (
            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-semibold">
              <i className="fa-solid fa-envelope-circle-check"></i>
              Report emailed to {reportData.email}
            </div>
          )}
        </div>

        {/* Score Circle */}
        <div className="flex-shrink-0 flex flex-col items-center gap-2">
          <div
            className={`w-24 h-24 rounded-full bg-gradient-to-br ${scoreBg(
              score
            )} flex flex-col items-center justify-center shadow-lg`}
          >
            <span className="text-3xl font-black text-white leading-none">{score}</span>
            <span className="text-[9px] text-white/70 font-bold uppercase tracking-wider mt-0.5">
              AI Score
            </span>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-[10px] font-bold border ${performanceBadge(
              performance
            )}`}
          >
            {performance}
          </span>
        </div>
      </div>

      {/* Short Summary */}
      {shortSummary && (
        <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 flex gap-4">
          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
            <i className="fa-solid fa-robot text-indigo-400 text-sm"></i>
          </div>
          <div>
            <p className="text-[10px] text-indigo-400 font-extrabold uppercase tracking-wider mb-1">
              AI Summary
            </p>
            <p className="text-sm text-zinc-200 leading-relaxed">{shortSummary}</p>
          </div>
        </div>
      )}

      {/* Strengths / Weaknesses / Recommendations */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Strengths */}
        <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/15 space-y-3">
          <h4 className="font-extrabold text-sm text-emerald-400 flex items-center gap-2">
            <i className="fa-solid fa-circle-check"></i> Strengths
          </h4>
          {strengths.length > 0 ? (
            <ul className="space-y-2.5">
              {strengths.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-zinc-300 leading-relaxed">
                  <span className="text-emerald-500 font-bold mt-0.5 flex-shrink-0">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-zinc-500">No specific strengths noted.</p>
          )}
        </div>

        {/* Weaknesses */}
        <div className="p-5 rounded-2xl bg-rose-500/5 border border-rose-500/15 space-y-3">
          <h4 className="font-extrabold text-sm text-rose-400 flex items-center gap-2">
            <i className="fa-solid fa-circle-xmark"></i> Weaknesses
          </h4>
          {weaknesses.length > 0 ? (
            <ul className="space-y-2.5">
              {weaknesses.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-zinc-300 leading-relaxed">
                  <span className="text-rose-500 font-bold mt-0.5 flex-shrink-0">✗</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-zinc-500">No major weaknesses noted.</p>
          )}
        </div>

        {/* Recommendations */}
        <div className="p-5 rounded-2xl bg-amber-500/5 border border-amber-500/15 space-y-3">
          <h4 className="font-extrabold text-sm text-amber-400 flex items-center gap-2">
            <i className="fa-solid fa-lightbulb"></i> Recommendations
          </h4>
          {recommendations.length > 0 ? (
            <ul className="space-y-2.5">
              {recommendations.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-zinc-300 leading-relaxed">
                  <span className="text-amber-500 font-bold mt-0.5 flex-shrink-0">→</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-zinc-500">No recommendations at this time.</p>
          )}
        </div>
      </div>

      {/* Footer Note */}
      <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 flex items-start gap-3 text-[11px] text-zinc-500">
        <i className="fa-solid fa-circle-info text-zinc-600 mt-0.5 flex-shrink-0"></i>
        <p>
          This report is auto-generated by SmartShala AI from OCR-extracted
          answer-sheet text. If any image page was unclear, the analysis may be
          less precise. A copy of this report has also been emailed to your
          registered address.
        </p>
      </div>
    </div>
  );
};

export default ViewResult;
