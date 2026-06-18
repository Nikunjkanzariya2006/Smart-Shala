import { useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import BASE_URL from "../../api";

// ─────────────────────────────────────────────────────────────────────────────
// UploadAnswerSheet.jsx
//
// Flow:
//   1. Student uploads answer sheet images → OCR stored in DB
//   2. "View Result" button clicked →
//        POST /student/sendResultEmail  (AI report generated + mail sent)
//        Response contains { report: StudentPerformanceReport, email, ... }
//   3. AI report shown inline below the upload form in a proper template
// ─────────────────────────────────────────────────────────────────────────────

const UploadAnswerSheet = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef(null);
  const BearerToken = localStorage.getItem("token");
  const studentId =
    localStorage.getItem("userId") || searchParams.get("studentId") || "";
  const initialTestId =
    searchParams.get("testId") || searchParams.get("tesTid") || "";

  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadResult, setUploadResult] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [testId, setTestId] = useState(initialTestId);

  // View Result state
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState(null);
  const [reportData, setReportData] = useState(null); // { report, email, studentName, testName }

  const pageTitle = useMemo(
    () =>
      testId ? `Upload Answer Sheet for Test ${testId}` : "Upload Answer Sheet",
    [testId]
  );

  // ── File Handling ──────────────────────────────────────────────────────────
  const handleFiles = (selectedFiles) => {
    const arr = Array.from(selectedFiles).filter(
      (f) =>
        f.type.startsWith("image/jpeg") ||
        f.type.startsWith("image/png") ||
        f.type.startsWith("image/jpg")
    );
    if (arr.length === 0) {
      setUploadResult({ type: "error", message: "Only JPEG/PNG images are allowed." });
      return;
    }
    setFiles(arr);
    setUploadResult(null);
    setReportData(null);
    setReportError(null);
    setPreviews(arr.map((f) => URL.createObjectURL(f)));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  // ── Upload Sheet ──────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!testId.trim()) {
      setUploadResult({ type: "error", message: "Please enter a Test ID." });
      return;
    }
    if (!studentId.trim()) {
      setUploadResult({
        type: "error",
        message: "Student ID not found. Please login again.",
      });
      return;
    }
    if (files.length === 0) {
      setUploadResult({
        type: "error",
        message: "Please select at least one image.",
      });
      return;
    }

    setLoading(true);
    setUploadResult(null);
    setReportData(null);
    setReportError(null);
    setProgress(0);

    const formData = new FormData();
    files.forEach((file) => formData.append("images", file));
    formData.append("testId", testId.trim());
    formData.append("studentId", studentId.trim());

    try {
      const response = await axios.post(
        `${BASE_URL}/student/uploadTestPaper`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${BearerToken}`,
            "Content-Type": "multipart/form-data",
          },
          onUploadProgress: (e) =>
            e.total && setProgress(Math.round((e.loaded * 100) / e.total)),
        }
      );

      const data = response.data;
      setUploadResult({
        type: "success",
        message: "Answer sheet uploaded successfully.",
        imageWarn: data.imageWarning,
        answersCount: data.answer?.rawTheoryAnswers?.length ?? 0,
      });
      setFiles([]);
      setPreviews([]);
    } catch (error) {
      const errData = error.response?.data;
      setUploadResult({
        type: "error",
        message:
          errData?.error || errData?.message || "Upload failed. Please try again.",
        imageWarn: errData?.imageWarning,
      });
    } finally {
      setLoading(false);
      setProgress(0);
    }
  };

  // ── View Result  (AI Report + Auto Email) ────────────────────────────────
  const handleViewResult = async () => {
    if (!testId.trim()) {
      setReportError("Please enter a Test ID first.");
      return;
    }
    if (!studentId.trim()) {
      setReportError("Student ID not found. Please login again.");
      return;
    }

    setReportLoading(true);
    setReportError(null);
    setReportData(null);

    try {
      // Single call: generates AI report AND sends email
      const response = await axios.post(
        `${BASE_URL}/student/sendResultEmail?studentId=${encodeURIComponent(
          studentId.trim()
        )}&testId=${encodeURIComponent(testId.trim())}`,
        null,
        { headers: { Authorization: `Bearer ${BearerToken}` } }
      );

      const data = response.data;

      // FIXED: Backend now returns report even if email fails (emailSent: false).
      // Show report regardless, just show a soft warning if email was not sent.
      if (data?.report) {
        setReportData(data);
        if (data.emailError) {
          setReportError(
            "⚠️ Report generated but email could not be sent: " + data.emailError
          );
        }
      } else {
        setReportError("AI report data missing in response. Please try again.");
      }
    } catch (error) {
      const errData = error.response?.data;
      setReportError(
        errData?.error ||
          errData?.message ||
          "Failed to generate result. Please try again."
      );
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

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 animate-fade-in">
      {/* ── Page Header ── */}
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <span className="text-[10px] text-cyan-400 font-extrabold tracking-wider uppercase">
          Student Upload
        </span>
        <h1 className="text-2xl font-extrabold text-white mt-1">{pageTitle}</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Upload your handwritten answer sheet photos. OCR text is extracted and
          stored automatically.
        </p>
      </div>

      {/* ── Upload + Preview Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Form */}
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-5">
          {/* IDs */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Test ID
              </label>
              <input
                type="text"
                value={testId}
                onChange={(e) => setTestId(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:outline-none opacity-80"
                placeholder="Enter or paste Test ID"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Student ID
              </label>
              <input
                type="text"
                value={studentId}
                readOnly
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:outline-none opacity-80"
              />
            </div>
          </div>

          {/* Drop Zone */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
              Answer Sheet Images
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                dragOver
                  ? "border-cyan-500 bg-cyan-500/5"
                  : "border-zinc-700 hover:border-zinc-500 hover:bg-zinc-800/40"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/jpg"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center mx-auto">
                  <i className="fa-solid fa-images text-zinc-400"></i>
                </div>
                <p className="text-sm font-semibold text-zinc-300">
                  {files.length > 0
                    ? `${files.length} image(s) selected`
                    : "Drag & drop or click to browse"}
                </p>
                <p className="text-[11px] text-zinc-600">
                  JPEG / PNG only • Multiple files allowed
                </p>
              </div>
            </div>
          </div>

          {/* Upload Progress */}
          {loading && (
            <div className="space-y-2">
              <div className="flex justify-between text-[11px] text-zinc-400">
                <span>Uploading & processing OCR...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full bg-zinc-800 rounded-full h-1.5">
                <div
                  className="bg-cyan-500 h-1.5 rounded-full transition-all"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            </div>
          )}

          {/* Upload Result Banner */}
          {uploadResult && (
            <div className="space-y-2">
              <div
                className={`p-4 rounded-xl text-sm flex items-start gap-3 ${
                  uploadResult.type === "success"
                    ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
                    : "bg-rose-500/10 border border-rose-500/20 text-rose-400"
                }`}
              >
                <i
                  className={`fa-solid mt-0.5 ${
                    uploadResult.type === "success"
                      ? "fa-circle-check"
                      : "fa-circle-exclamation"
                  }`}
                ></i>
                <div>
                  <p className="font-semibold">{uploadResult.message}</p>
                  {uploadResult.answersCount > 0 && (
                    <p className="text-[11px] mt-0.5 opacity-80">
                      {uploadResult.answersCount} raw OCR page(s) stored.
                    </p>
                  )}
                </div>
              </div>
              {uploadResult.imageWarn && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[11px] flex items-start gap-2">
                  <i className="fa-solid fa-triangle-exclamation mt-0.5 flex-shrink-0"></i>
                  <span>{uploadResult.imageWarn}</span>
                </div>
              )}
            </div>
          )}

          {/* Report Error Banner */}
          {reportError && (
            <div className="p-4 rounded-xl text-sm flex items-start gap-3 bg-rose-500/10 border border-rose-500/20 text-rose-400">
              <i className="fa-solid fa-circle-exclamation mt-0.5"></i>
              <p className="font-semibold">{reportError}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="flex-1 py-3 rounded-xl text-white font-bold bg-cyan-600 hover:bg-cyan-700 shadow-lg shadow-cyan-500/20 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer text-sm"
            >
              {loading ? (
                <>
                  <i className="fa-solid fa-circle-notch animate-spin"></i>{" "}
                  Processing...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-cloud-arrow-up"></i> Upload Sheet
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-5 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm font-semibold border border-zinc-700 cursor-pointer"
            >
              Back
            </button>
          </div>

          {/* View Result Button */}
          <button
            type="button"
            onClick={handleViewResult}
            disabled={reportLoading}
            className="w-full py-3 rounded-xl text-white font-bold bg-violet-600 hover:bg-violet-700 shadow-lg shadow-violet-500/20 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer text-sm"
          >
            {reportLoading ? (
              <>
                <i className="fa-solid fa-circle-notch animate-spin"></i>{" "}
                Generating AI Report...
              </>
            ) : (
              <>
                <i className="fa-solid fa-file-waveform"></i> View Result &amp;
                Send Email
              </>
            )}
          </button>

          {/* How it works */}
          <div className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-800 space-y-2 text-[11px] text-zinc-500">
            <p className="font-bold text-zinc-400 flex items-center gap-1.5">
              <i className="fa-solid fa-circle-info text-cyan-400"></i> How it
              works
            </p>
            <p>
              Upload pages in order — Page 1, Page 2, etc. OCR text is stored
              securely.
            </p>
            <p>
              Click <span className="text-violet-400 font-semibold">View Result</span>{" "}
              to get an AI performance report and automatically send it to your
              registered email.
            </p>
          </div>
        </div>

        {/* Right: Image Preview */}
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
            <i className="fa-solid fa-eye text-cyan-400"></i>
            Image Preview{files.length > 0 && ` (${files.length} files)`}
          </h3>

          {previews.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center">
                <i className="fa-solid fa-file-image text-zinc-600 text-2xl"></i>
              </div>
              <p className="text-xs text-zinc-600">No images selected yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 max-h-[500px] overflow-y-auto pr-1">
              {previews.map((url, index) => (
                <div
                  key={index}
                  className="relative group rounded-xl overflow-hidden border border-zinc-800 bg-zinc-950"
                >
                  <img
                    src={url}
                    alt={`Page ${index + 1}`}
                    className="w-full h-36 object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center">
                    <button
                      onClick={() => removeFile(index)}
                      className="w-8 h-8 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer hover:bg-rose-700 transition-all"
                    >
                      <i className="fa-solid fa-xmark text-xs"></i>
                    </button>
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 px-2 py-1 bg-black/60 text-[9px] text-zinc-300 font-semibold truncate">
                    Page {index + 1} — {files[index]?.name}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── AI Performance Report (shown after View Result clicked) ── */}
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
// AiResultReport — Inline AI performance report template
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
    <div className="space-y-6 animate-fade-in">
      {/* ── Report Banner ── */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-violet-950/60 to-indigo-950/60 border border-violet-700/30 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="text-[10px] text-violet-400 font-extrabold tracking-wider uppercase">
            AI Performance Report
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-1">
            Your Result Analysis
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Based on OCR extracted answer sheet for{" "}
            <span className="text-violet-300 font-semibold">
              {reportData?.testName || "this test"}
            </span>
          </p>

          {/* Email sent badge */}
          {reportData?.email && (
            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-semibold">
              <i className="fa-solid fa-envelope-circle-check"></i>
              Report sent to {reportData.email}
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
            <span className="text-3xl font-black text-white leading-none">
              {score}
            </span>
            <span className="text-[9px] text-white/70 font-bold uppercase tracking-wider mt-0.5">
              Score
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

      {/* ── Short Summary ── */}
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

      {/* ── Strengths / Weaknesses / Recommendations Grid ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Strengths */}
        <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/15 space-y-3">
          <h4 className="font-extrabold text-sm text-emerald-400 flex items-center gap-2">
            <i className="fa-solid fa-circle-check"></i> Strengths
          </h4>
          {strengths.length > 0 ? (
            <ul className="space-y-2.5">
              {strengths.map((item, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 text-xs text-zinc-300 leading-relaxed"
                >
                  <span className="text-emerald-500 font-bold mt-0.5 flex-shrink-0">
                    ✓
                  </span>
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
                <li
                  key={i}
                  className="flex items-start gap-2 text-xs text-zinc-300 leading-relaxed"
                >
                  <span className="text-rose-500 font-bold mt-0.5 flex-shrink-0">
                    ✗
                  </span>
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
                <li
                  key={i}
                  className="flex items-start gap-2 text-xs text-zinc-300 leading-relaxed"
                >
                  <span className="text-amber-500 font-bold mt-0.5 flex-shrink-0">
                    →
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-zinc-500">No recommendations at this time.</p>
          )}
        </div>
      </div>

      {/* ── Footer Note ── */}
      <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 flex items-start gap-3 text-[11px] text-zinc-500">
        <i className="fa-solid fa-circle-info text-zinc-600 mt-0.5 flex-shrink-0"></i>
        <p>
          This report is auto-generated by SmartShala AI from OCR-extracted
          answer-sheet text. If any image page was unclear, the analysis may be
          less precise. A detailed copy has also been sent to your registered
          email address.
        </p>
      </div>
    </div>
  );
};

export default UploadAnswerSheet;
