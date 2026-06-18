import { useEffect, useState, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import BASE_URL from "../../api";

const GiveTest = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tesTid = searchParams.get("tesTid");
  const studentId = searchParams.get("studentId");
  const BearerToken = localStorage.getItem("token");

  const [testPaper, setTestPaper] = useState(null);
  const [mcqAnswers, setMcqAnswers] = useState([]);
  const [theoryAnswers, setTheoryAnswers] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0); // in seconds
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false); // FIX: track successful submission
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const timerRef = useRef(null);

  useEffect(() => {
    setLoading(true);
    setError("");

    fetch(`${BASE_URL}/student/getTest?tesTid=${tesTid}`, {
      headers: {
        Authorization: `Bearer ${BearerToken}`,
        "Content-Type": "application/json",
      },
    })
      .then((res) => {
        if (!res.ok) {
          return res.json().then(err => { throw new Error(err.error || "Failed to load test paper."); });
        }
        return res.json();
      })
      .then((data) => {
        setTestPaper(data);
        
        // Initialize answer arrays based on loaded question lengths
        const mcqCount = data.mcqTypeQuetionList?.length || 0;
        const theoryCount = data.theoryQuetions?.length || 0;
        
        setMcqAnswers(new Array(mcqCount).fill(""));
        setTheoryAnswers(new Array(theoryCount).fill(""));

        // Setup countdown timer
        const durationMin = data.duration || 60;
        setTimeLeft(durationMin * 60);
      })
      .catch((err) => {
        console.error("Error fetching test", err);
        setError(err.message || "Failed to load test paper. Make sure the exam is currently active.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [tesTid]);

  // Handle countdown interval
  useEffect(() => {
    if (timeLeft > 0 && !submitting && !submitted) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            handleAutoSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [timeLeft, submitting, submitted]);

  const handleSelectMCQ = (questionIdx, optionLetter) => {
    setMcqAnswers((prev) => {
      const copy = [...prev];
      copy[questionIdx] = optionLetter;
      return copy;
    });
  };

  const handleTheoryAnswerChange = (questionIdx, text) => {
    setTheoryAnswers((prev) => {
      const copy = [...prev];
      copy[questionIdx] = text;
      return copy;
    });
  };

  const formatTime = (totalSeconds) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours > 0 ? `${hours}:` : ""}${minutes < 10 ? "0" : ""}${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  const handleAutoSubmit = () => {
    console.log("Time is up! Auto-submitting answers...");
    submitTestPaper(true);
  };

  const handleSubmit = () => {
    const confirmSubmit = window.confirm("Are you sure you want to hand in your exam paper?");
    if (confirmSubmit) {
      submitTestPaper(false);
    }
  };

  const submitTestPaper = (isAuto = false) => {
    setSubmitting(true);
    const payload = {
      mcqAnswers: mcqAnswers.map(a => a || null),
      theoryAnswers: theoryAnswers,
      studentId: parseInt(studentId),
    };

    fetch(`${BASE_URL}/student/submit?testId=${tesTid}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${BearerToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error("Submission failed on server.");
        }
        return res.json();
      })
      .then((data) => {
        // FIX: submitted = true karo taaki button permanently disable ho jaye
        setSubmitted(true);
        clearInterval(timerRef.current);
        alert(isAuto ? "Time is up! Your answers were automatically submitted." : "Your exam paper has been submitted successfully!");
        navigate(-1);
      })
      .catch((err) => {
        console.error("Submission error:", err);
        alert("An error occurred during submission. Please try again.");
      })
      .finally(() => {
        setSubmitting(false);
      });
  };

  // Stats Helper
  const mcqAnswered = mcqAnswers.filter(a => a !== "").length;
  const theoryAnswered = theoryAnswers.filter(a => a !== "").length;
  const totalQuestions = (testPaper?.mcqTypeQuetionList?.length || 0) + (testPaper?.theoryQuetions?.length || 0);
  const totalAnswered = mcqAnswered + theoryAnswered;

  // FIX: button disabled condition — submitting ho raha ho ya already submitted ho
  const isButtonDisabled = submitting || submitted;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <i className="fa-solid fa-circle-notch animate-spin text-3xl text-cyan-500 mb-3"></i>
        <p className="text-sm text-zinc-400">Loading test questions...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 text-center max-w-xl mx-auto space-y-4">
        <i className="fa-solid fa-circle-exclamation text-4xl text-rose-500"></i>
        <h2 className="text-xl font-bold text-white">Exam Unavailable</h2>
        <p className="text-sm text-zinc-400">{error}</p>
        <button
          onClick={() => navigate(-1)}
          className="px-5 py-2.5 rounded-xl bg-zinc-850 hover:bg-zinc-800 text-zinc-300 font-semibold border border-zinc-800 cursor-pointer"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
      
      {/* Left Area: Exam Sheets (3 Columns) */}
      <div className="xl:col-span-3 space-y-6">
        
        {/* Exam Title Card */}
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] text-cyan-400 font-extrabold tracking-wider uppercase">Active Exam Sheet</span>
            <h1 className="text-2xl font-extrabold text-white mt-0.5">{testPaper?.testName || "Online Assessment"}</h1>
          </div>
          
          {/* Submit Button (Desktop) */}
          <button
            onClick={handleSubmit}
            disabled={isButtonDisabled}
            className={`px-6 py-3 rounded-xl text-white font-bold shadow-lg active:scale-[0.98] transition flex items-center gap-2 ${
              isButtonDisabled
                ? "bg-zinc-700 opacity-50 cursor-not-allowed"
                : "gradient-bg hover:opacity-90 shadow-indigo-500/20 cursor-pointer"
            }`}
          >
            {submitting ? (
              <>
                <i className="fa-solid fa-circle-notch animate-spin"></i>
                <span>Submitting...</span>
              </>
            ) : submitted ? (
              <>
                <i className="fa-solid fa-check-circle"></i>
                <span>Submitted</span>
              </>
            ) : (
              <>
                <i className="fa-solid fa-cloud-arrow-up"></i>
                <span>Submit Exam</span>
              </>
            )}
          </button>
        </div>

        {/* Section A: MCQs */}
        {testPaper?.mcqTypeQuetionList?.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400 border-b border-zinc-850/80 pb-1.5 flex items-center gap-2">
              <i className="fa-solid fa-square-poll-horizontal text-base"></i>
              Section A: Multiple Choice Questions
            </h3>

            {testPaper.mcqTypeQuetionList.map((q, idx) => (
              <div key={q.id || idx} className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-4">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Question {idx + 1}</span>
                <p className="text-sm font-semibold text-zinc-200">{q.quetion}</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-1">
                  {["A", "B", "C", "D"].map((optionKey) => {
                    const optionVal = q[optionKey];
                    if (!optionVal) return null;
                    const isSelected = mcqAnswers[idx] === optionKey;
                    return (
                      <button
                        type="button"
                        key={optionKey}
                        onClick={() => handleSelectMCQ(idx, optionKey)}
                        className={`p-3 rounded-xl text-left border text-xs font-semibold flex items-center gap-3 transition-all cursor-pointer ${
                          isSelected 
                            ? "bg-cyan-500/10 border-cyan-500 text-cyan-300" 
                            : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                          isSelected ? "border-cyan-400 text-cyan-400" : "border-zinc-800 text-zinc-800"
                        }`}>
                          {optionKey}
                        </div>
                        <span>{optionVal}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Section B: Theory Questions */}
        {testPaper?.theoryQuetions?.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400 border-b border-zinc-850/80 pb-1.5 flex items-center gap-2">
              <i className="fa-solid fa-file-invoice text-base"></i>
              Section B: Theory / Subjective Questions
            </h3>

            {testPaper.theoryQuetions.map((q, idx) => (
              <div key={idx} className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-4">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Question {idx + 1}</span>
                <p className="text-sm font-semibold text-zinc-200">{q.quetion}</p>
                
                <div>
                  <label className="block text-[10px] text-zinc-500 uppercase tracking-wider font-semibold mb-2">Your Written Answer</label>
                  <textarea
                    value={theoryAnswers[idx] || ""}
                    onChange={(e) => handleTheoryAnswerChange(idx, e.target.value)}
                    placeholder="Type your response here step-by-step..."
                    className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-700 text-xs focus:outline-none transition-all"
                    rows="5"
                  />
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

      {/* Right Area: Sidebar Timer & Navigation Grid (1 Column) */}
      <div>
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-6 sticky top-6">
          
          {/* Countdown Clock */}
          <div className="text-center space-y-1.5 p-4 rounded-xl bg-zinc-950/50 border border-zinc-850">
            <span className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Remaining Time</span>
            <div className={`text-3xl font-extrabold tracking-tight font-mono ${
              timeLeft < 300 ? "text-rose-500 animate-pulse" : "text-white"
            }`}>
              {formatTime(timeLeft)}
            </div>
            {timeLeft < 300 && !submitted && (
              <span className="text-[9px] text-rose-500 font-semibold block uppercase">Less than 5 minutes remain!</span>
            )}
          </div>

          {/* Answer Progress Summary */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-zinc-400">
              <span>Exam Progress</span>
              <span>{totalAnswered} / {totalQuestions} Answered</span>
            </div>
            <div className="w-full bg-zinc-950 rounded-full h-2 overflow-hidden border border-zinc-850">
              <div 
                className="bg-cyan-500 h-full rounded-full transition-all duration-350"
                style={{ width: `${(totalAnswered / (totalQuestions || 1)) * 100}%` }}
              ></div>
            </div>
          </div>

          {/* MCQ Navigator Circles */}
          {testPaper?.mcqTypeQuetionList?.length > 0 && (
            <div className="space-y-3">
              <span className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Section A Index</span>
              <div className="flex flex-wrap gap-2">
                {testPaper.mcqTypeQuetionList.map((_, idx) => (
                  <div
                    key={idx}
                    className={`w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center border transition-all ${
                      mcqAnswers[idx] !== ""
                        ? "bg-cyan-500/10 border-cyan-500 text-cyan-400"
                        : "bg-zinc-950 border-zinc-850 text-zinc-600"
                    }`}
                  >
                    {idx + 1}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Theory Navigator Circles */}
          {testPaper?.theoryQuetions?.length > 0 && (
            <div className="space-y-3">
              <span className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Section B Index</span>
              <div className="flex flex-wrap gap-2">
                {testPaper.theoryQuetions.map((_, idx) => (
                  <div
                    key={idx}
                    className={`w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center border transition-all ${
                      theoryAnswers[idx] !== ""
                        ? "bg-cyan-500/10 border-cyan-500 text-cyan-400"
                        : "bg-zinc-950 border-zinc-850 text-zinc-600"
                    }`}
                  >
                    {idx + 1}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Mobile Submit Button inside card */}
          <button
            onClick={handleSubmit}
            disabled={isButtonDisabled}
            className={`w-full py-3 px-4 rounded-xl text-white font-bold shadow-lg active:scale-[0.98] transition flex items-center justify-center gap-2 ${
              isButtonDisabled
                ? "bg-zinc-700 opacity-50 cursor-not-allowed"
                : "gradient-bg hover:opacity-90 shadow-indigo-500/25 cursor-pointer"
            }`}
          >
            {submitting ? (
              <>
                <i className="fa-solid fa-circle-notch animate-spin"></i>
                <span>Submitting...</span>
              </>
            ) : submitted ? (
              <>
                <i className="fa-solid fa-check-circle"></i>
                <span>Submitted</span>
              </>
            ) : (
              <>
                <i className="fa-solid fa-check"></i>
                <span>Submit Sheet</span>
              </>
            )}
          </button>

        </div>
      </div>

    </div>
  );
};

export default GiveTest;
