import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import BASE_URL from "../../api";

const ExamForm = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const subCode = searchParams.get("subCode");

  const [testName, setTestName] = useState("");
  const [mcqQuestion, setMcqQuestion] = useState("");
  const [mcqOptions, setMcqOptions] = useState({ A: "", B: "", C: "", D: "" });
  const [mcqAnswer, setMcqAnswer] = useState("A");
  const [theoryQuestions, setTheoryQuestions] = useState("");
  const [theoryAnswer, setTheoryAnswer] = useState("");
  const [examDuration, setExamDuration] = useState("");
  const [theoryMarks, setTheoryMarks] = useState(50);
  const [startTime, setStartTime] = useState("");
  
  const [questionTab, setQuestionTab] = useState("mcq"); // "mcq" or "theory"

  const [examData, setExamData] = useState({
    name: "",
    answerKey: { mcqAnswers: [], theoryAnswers: [] },
    quetionPaper: {
      theoryMarks: 50,
      startTime: "",
      duration: 1,
      mcqTypeQuetionList: [],
      theoryQuetions: [],
    },
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error"); // "error" or "success"

  // Handle MCQ options change
  const handleOptionChange = (e) => {
    setMcqOptions({ ...mcqOptions, [e.target.name]: e.target.value });
  };

  // Add MCQ Question
  const addMcqQuestion = () => {
    if (!mcqQuestion || Object.values(mcqOptions).some((opt) => !opt)) {
      alert("Please enter MCQ question and all 4 options.");
      return;
    }

    const newMcq = { quetion: mcqQuestion, ...mcqOptions };

    setExamData((prev) => ({
      ...prev,
      answerKey: {
        ...prev.answerKey,
        mcqAnswers: [...prev.answerKey.mcqAnswers, mcqAnswer],
      },
      quetionPaper: {
        ...prev.quetionPaper,
        mcqTypeQuetionList: [...prev.quetionPaper.mcqTypeQuetionList, newMcq],
      },
    }));

    setMcqQuestion("");
    setMcqOptions({ A: "", B: "", C: "", D: "" });
    setMcqAnswer("A");
  };

  // Add Theory Question
  const addTheoryQuestion = () => {
    if (!theoryQuestions) {
      alert("Please enter a theory question.");
      return;
    }

    setExamData((prev) => ({
      ...prev,
      answerKey: {
        ...prev.answerKey,
        theoryAnswers: [...prev.answerKey.theoryAnswers, theoryAnswer],
      },
      quetionPaper: {
        ...prev.quetionPaper,
        theoryQuetions: [
          ...prev.quetionPaper.theoryQuetions,
          { quetion: theoryQuestions },
        ],
      },
    }));

    setTheoryQuestions("");
    setTheoryAnswer("");
  };

  const removeMcqQuestion = (index) => {
    setExamData((prev) => {
      const mcqList = [...prev.quetionPaper.mcqTypeQuetionList];
      const answerList = [...prev.answerKey.mcqAnswers];
      mcqList.splice(index, 1);
      answerList.splice(index, 1);
      return {
        ...prev,
        answerKey: { ...prev.answerKey, mcqAnswers: answerList },
        quetionPaper: { ...prev.quetionPaper, mcqTypeQuetionList: mcqList }
      };
    });
  };

  const removeTheoryQuestion = (index) => {
    setExamData((prev) => {
      const theoryList = [...prev.quetionPaper.theoryQuetions];
      const answerList = [...prev.answerKey.theoryAnswers];
      theoryList.splice(index, 1);
      answerList.splice(index, 1);
      return {
        ...prev,
        answerKey: { ...prev.answerKey, theoryAnswers: answerList },
        quetionPaper: { ...prev.quetionPaper, theoryQuetions: theoryList }
      };
    });
  };

  // Submit Exam Data
  const handleSubmit = async () => {
    setLoading(true);
    setMessage("");

    if (!subCode) {
      setMessage("Error: Missing Subject Code.");
      setMessageType("error");
      setLoading(false);
      return;
    }

    if (!testName) {
      setMessage("Please enter a test name.");
      setMessageType("error");
      setLoading(false);
      return;
    }

    if (!startTime) {
      setMessage("Please select a start date and time for the test.");
      setMessageType("error");
      setLoading(false);
      return;
    }

    if (!examDuration || parseInt(examDuration) <= 0) {
      setMessage("Please enter a valid exam duration (in minutes).");
      setMessageType("error");
      setLoading(false);
      return;
    }

    if (
      examData.quetionPaper.mcqTypeQuetionList.length === 0 &&
      examData.quetionPaper.theoryQuetions.length === 0
    ) {
      setMessage("Please add at least one question before submitting.");
      setMessageType("error");
      setLoading(false);
      return;
    }

    try {
      const BearerToken = localStorage.getItem("token");
      let formattedStartTime = "";
      if (startTime) {
        // Backend expects format: "yyyy-MM-dd HH:mm:ss"
        // datetime-local input gives: "2026-06-13T14:30"
        formattedStartTime = startTime.replace("T", " ");
        // Ensure seconds are appended — backend TimeUtil needs HH:mm:ss
        const parts = formattedStartTime.split(":");
        if (parts.length === 2) {
          formattedStartTime += ":00"; // add :00 seconds
        }
      }

      const response = await fetch(
        `${BASE_URL}/teacher/generateTest?subCode=${subCode}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${BearerToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: testName,
            answerKey: examData.answerKey,
            quetionPaper: {
              ...examData.quetionPaper,
              theoryMarks: theoryMarks,
              startTime: formattedStartTime,
              duration: parseInt(examDuration) || 60,
            },
          }),
        }
      );

      if (response.ok) {
        setMessage("Exam paper generated successfully!");
        setMessageType("success");

        // Reset fields
        setTestName("");
        setExamData({
          name: "",
          answerKey: { mcqAnswers: [], theoryAnswers: [] },
          quetionPaper: {
            theoryMarks: 50,
            startTime: "",
            duration: 1,
            mcqTypeQuetionList: [],
            theoryQuetions: [],
          },
        });
        setMcqQuestion("");
        setMcqOptions({ A: "", B: "", C: "", D: "" });
        setMcqAnswer("A");
        setTheoryQuestions("");
        setTheoryAnswer("");
        setExamDuration("");
        setStartTime("");
        
        setTimeout(() => {
          navigate(`/teacherlayout/teacher/getTests?subCode=${subCode}`);
        }, 2000);
      } else {
        setMessage("Failed to submit data. Please check connection and try again.");
        setMessageType("error");
      }
    } catch (error) {
      console.error("Error submitting data:", error);
      setMessage("Error connecting to the server.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Upper Navigation Back Link */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-zinc-400 hover:text-white transition-all text-sm font-semibold cursor-pointer"
      >
        <i className="fa-solid fa-arrow-left"></i>
        <span>Back to Tests</span>
      </button>

      {/* Header Card */}
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] text-indigo-400 font-extrabold tracking-wider uppercase">Exam Architect</span>
          <h1 className="text-3xl font-extrabold text-white mt-1">Generate Test Paper</h1>
          <p className="text-xs text-zinc-400 mt-1">Design MCQs & theory papers. Generates corresponding classroom folder backups automatically.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="px-3 py-1.5 bg-zinc-950 border border-zinc-800 text-zinc-300 text-xs font-mono rounded-xl font-bold uppercase">
            Subject ID: {subCode}
          </span>
        </div>
      </div>

      {message && (
        <div className={`p-4 rounded-xl text-sm flex items-center gap-3 animate-fade-in ${
          messageType === "success" 
            ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" 
            : "bg-rose-500/10 border border-rose-500/20 text-rose-400"
        }`}>
          <i className={`fa-solid ${messageType === "success" ? "fa-circle-check" : "fa-circle-exclamation"}`}></i>
          <span>{message}</span>
        </div>
      )}

      {/* Split Grid Area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Left Side: Parameters & Question Builder */}
        <div className="space-y-6">
          
          {/* Card 1: Exam Metadata */}
          <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <i className="fa-solid fa-circle-info text-indigo-400"></i>
              Test Metadata
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Test Name</label>
                <input
                  type="text"
                  value={testName}
                  onChange={(e) => setTestName(e.target.value)}
                  placeholder="e.g. Mathematics Midterm"
                  className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none transition-all"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Start Date & Time</label>
                  <input
                    type="datetime-local"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-850 text-white text-sm focus:outline-none transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Duration (Minutes)</label>
                  <input
                    type="number"
                    value={examDuration}
                    onChange={(e) => setExamDuration(e.target.value)}
                    placeholder="e.g. 60"
                    className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-650 text-sm focus:outline-none transition-all"
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Question Input Panel */}
          <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <h3 className="font-bold text-base text-white">Question Builder</h3>
              
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setQuestionTab("mcq")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                    questionTab === "mcq" 
                      ? "bg-indigo-600/20 text-indigo-400 border border-indigo-500/30" 
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  MCQ Option
                </button>
                <button
                  type="button"
                  onClick={() => setQuestionTab("theory")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                    questionTab === "theory" 
                      ? "bg-indigo-600/20 text-indigo-400 border border-indigo-500/30" 
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  Theory Question
                </button>
              </div>
            </div>

            {questionTab === "mcq" ? (
              // MCQ Form
              <div className="space-y-4 animate-fade-in">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Question Title</label>
                  <input
                    type="text"
                    value={mcqQuestion}
                    onChange={(e) => setMcqQuestion(e.target.value)}
                    placeholder="What is the value of 2^3?"
                    className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none transition-all"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  {["A", "B", "C", "D"].map((opt) => (
                    <div key={opt}>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-2">Option {opt}</label>
                      <input
                        type="text"
                        name={opt}
                        value={mcqOptions[opt]}
                        onChange={handleOptionChange}
                        placeholder={`Option ${opt}`}
                        className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-xs focus:outline-none transition-all"
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Correct Option</label>
                  <select
                    value={mcqAnswer}
                    onChange={(e) => setMcqAnswer(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-805 text-white text-sm focus:outline-none transition-all"
                  >
                    {["A", "B", "C", "D"].map((opt) => (
                      <option key={opt} value={opt}>Option {opt}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={addMcqQuestion}
                  className="px-5 py-2.5 rounded-xl text-white text-xs font-bold bg-indigo-600 hover:bg-indigo-700 transition cursor-pointer flex items-center gap-1.5"
                >
                  <i className="fa-solid fa-plus text-[10px]"></i>
                  <span>Add MCQ Item</span>
                </button>
              </div>
            ) : (
              // Theory Form
              <div className="space-y-4 animate-fade-in">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Question Title</label>
                  <textarea
                    value={theoryQuestions}
                    onChange={(e) => setTheoryQuestions(e.target.value)}
                    placeholder="Solve the quadratic equation x^2 - 5x + 6 = 0."
                    className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none transition-all"
                    rows="2"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Answer Key Guide</label>
                  <textarea
                    value={theoryAnswer}
                    onChange={(e) => setTheoryAnswer(e.target.value)}
                    placeholder="The roots are x = 2 and x = 3."
                    className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none transition-all"
                    rows="3"
                  />
                </div>

                <button
                  type="button"
                  onClick={addTheoryQuestion}
                  className="px-5 py-2.5 rounded-xl text-white text-xs font-bold bg-indigo-600 hover:bg-indigo-700 transition cursor-pointer flex items-center gap-1.5"
                >
                  <i className="fa-solid fa-plus text-[10px]"></i>
                  <span>Add Theory Item</span>
                </button>
              </div>
            )}
          </div>

        </div>

        {/* Right Side: Real-time Live Exam Preview */}
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col h-full min-h-[500px]">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <i className="fa-solid fa-eye text-indigo-400"></i>
                Live Paper Preview
              </h3>
              <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-semibold">Real-Time Mock</span>
            </div>

            {/* Test Sheet Container */}
            <div className="flex-1 space-y-6 overflow-y-auto max-h-[50vh] pr-1">
              {/* Header Box inside paper */}
              <div className="text-center p-4 border border-zinc-850 rounded-xl bg-zinc-950/40">
                <h4 className="font-bold text-white text-lg">{testName || "Untitled Test Paper"}</h4>
                <div className="flex justify-center gap-4 text-[10px] text-zinc-500 mt-1 uppercase font-semibold">
                  <span>Start: {startTime ? new Date(startTime).toLocaleString() : "--"}</span>
                  <span>•</span>
                  <span>Duration: {examDuration ? `${examDuration} Mins` : "--"}</span>
                </div>
              </div>

              {/* MCQs Preview */}
              {examData.quetionPaper.mcqTypeQuetionList.length > 0 && (
                <div className="space-y-4">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-indigo-400 border-b border-zinc-850/80 pb-1">Section A: MCQs</h5>
                  {examData.quetionPaper.mcqTypeQuetionList.map((q, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-850 group relative">
                      <button
                        type="button"
                        onClick={() => removeMcqQuestion(idx)}
                        className="absolute top-2 right-2 w-6 h-6 rounded bg-zinc-900 hover:bg-rose-500/10 text-zinc-500 hover:text-rose-400 flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer"
                      >
                        <i className="fa-solid fa-trash-can text-xs"></i>
                      </button>
                      <p className="text-xs font-bold text-zinc-200 pr-6">{idx + 1}. {q.quetion}</p>
                      <div className="grid grid-cols-2 gap-2 text-[10px] text-zinc-400 mt-2 pl-2">
                        <span>A. {q.A}</span>
                        <span>B. {q.B}</span>
                        <span>C. {q.C}</span>
                        <span>D. {q.D}</span>
                      </div>
                      <div className="text-[10px] text-indigo-400 font-semibold mt-2.5 border-t border-zinc-850 pt-1.5 flex items-center gap-1">
                        <i className="fa-solid fa-square-check text-[11px]"></i>
                        <span>Key: Option {examData.answerKey.mcqAnswers[idx]}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Theory Preview */}
              {examData.quetionPaper.theoryQuetions.length > 0 && (
                <div className="space-y-4">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-indigo-400 border-b border-zinc-850/80 pb-1">Section B: Theory</h5>
                  {examData.quetionPaper.theoryQuetions.map((q, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-850 group relative">
                      <button
                        type="button"
                        onClick={() => removeTheoryQuestion(idx)}
                        className="absolute top-2 right-2 w-6 h-6 rounded bg-zinc-900 hover:bg-rose-500/10 text-zinc-500 hover:text-rose-400 flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer"
                      >
                        <i className="fa-solid fa-trash-can text-xs"></i>
                      </button>
                      <p className="text-xs font-bold text-zinc-200 pr-6">{idx + 1}. {q.quetion}</p>
                      <div className="text-[10px] text-indigo-455 bg-zinc-900/50 p-2 border border-zinc-850 mt-2 text-zinc-400 rounded-lg">
                        <span className="block font-bold text-[9px] uppercase text-indigo-400 mb-0.5">Reference Guide Answer</span>
                        {examData.answerKey.theoryAnswers[idx]}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {examData.quetionPaper.mcqTypeQuetionList.length === 0 &&
                examData.quetionPaper.theoryQuetions.length === 0 && (
                  <div className="flex flex-col items-center justify-center h-44 text-center">
                    <i className="fa-solid fa-file-invoice text-3xl text-zinc-750 mb-2"></i>
                    <p className="text-zinc-500 text-xs">Your draft exam sheet is empty.</p>
                  </div>
                )}
            </div>

            {/* Bottom Panel Submit */}
            <div className="border-t border-zinc-800 pt-4 mt-auto">
              <button
                onClick={handleSubmit}
                disabled={loading || (examData.quetionPaper.mcqTypeQuetionList.length === 0 && examData.quetionPaper.theoryQuetions.length === 0)}
                className="w-full py-3.5 px-4 rounded-xl text-white font-bold bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-500/25 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <i className="fa-solid fa-circle-notch animate-spin"></i>
                    <span>Submitting Paper...</span>
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-cloud-arrow-up"></i>
                    <span>Generate & Publish Exam</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ExamForm;
