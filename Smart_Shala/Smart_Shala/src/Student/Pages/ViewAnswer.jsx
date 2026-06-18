import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import BASE_URL from "../../api";

// ============================================================
// ViewAnswer.jsx — FIXED
// Bug Fix: navigate to aiOverview used ||  for quetionIndex
//          which treated index=0 as falsy → wrong index sent
//          Now passes state object directly (no query params)
// ============================================================

const ViewAnswers = () => {
  const location  = useLocation();
  const navigate  = useNavigate();
  const queryParams = new URLSearchParams(location.search);
  const testId    = queryParams.get("testId");
  const studentId = queryParams.get("studentId");
  const BearerToken = localStorage.getItem("token");

  const [data, setData]                   = useState(null);
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState(null);
  const [selectedPhotos, setSelectedPhotos] = useState([]);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [fetchingPhotos, setFetchingPhotos] = useState(false);

  useEffect(() => {
    if (!testId || !studentId) {
      setError("Invalid student or test identifier.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    fetch(`${BASE_URL}/student/viewAnswers?studentId=${studentId}&testId=${testId}`, {
      headers: {
        Authorization: `Bearer ${BearerToken}`,
        "Content-Type": "application/json",
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch detailed answer sheets.");
        return res.json();
      })
      .then((d) => setData(d))
      .catch((err) => setError(err.message || "An error occurred while fetching data."))
      .finally(() => setLoading(false));
  }, [testId, studentId, BearerToken]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <i className="fa-solid fa-circle-notch animate-spin text-4xl text-cyan-500 mb-4"></i>
        <p className="text-sm text-zinc-400">Loading exam review sheets...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 rounded-2xl bg-zinc-900 border border-zinc-800 text-center max-w-xl mx-auto space-y-4">
        <i className="fa-solid fa-triangle-exclamation text-4xl text-rose-500"></i>
        <h2 className="text-xl font-bold text-white">Review Unavailable</h2>
        <p className="text-sm text-zinc-400">{error}</p>
        <button
          onClick={() => navigate(-1)}
          className="px-5 py-2.5 rounded-xl bg-zinc-850 hover:bg-zinc-800 text-zinc-300 font-semibold border border-zinc-800 cursor-pointer"
        >
          Return back
        </button>
      </div>
    );
  }

  const { quetionPaper, answer } = data;

  const viewPhoto = async () => {
    setFetchingPhotos(true);
    try {
      const response = await fetch(
        `${BASE_URL}/student/viewAnswerSheetPhotos?studentId=${studentId}&testId=${testId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${BearerToken}`,
            "Content-Type": "application/json",
          },
        }
      );
      if (!response.ok) throw new Error("Failed to load images");
      const photosData = await response.json();
      const photos = photosData.map((photo) => photo.base64EncodedPhoto);
      if (photos.length > 0) {
        setSelectedPhotos(photos);
        setCurrentPhotoIndex(0);
      } else {
        alert("No scanned paper uploads found for this test.");
      }
    } catch (err) {
      console.error("Error fetching photos:", err);
      alert("Failed to fetch scanned photos.");
    } finally {
      setFetchingPhotos(false);
    }
  };

  const closePhotoPopup = () => { setSelectedPhotos([]); setCurrentPhotoIndex(0); };
  const goToNextPhoto     = () => setCurrentPhotoIndex((p) => (p + 1) % selectedPhotos.length);
  const goToPreviousPhoto = () => setCurrentPhotoIndex((p) => (p === 0 ? selectedPhotos.length - 1 : p - 1));

  // BUG FIX: Pass index as number in state object — avoids falsy-0 issue completely
  const goToAiOverview = (index, ans) => {
    navigate("/studentlayout/student/aiOverview", {
      state: {
        testId:       Number(testId),
        quetionIndex: index,          // number, no casting needed
        answer:       ans,
        isTeacher:    false,
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Back */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-zinc-400 hover:text-white transition-all text-sm font-semibold cursor-pointer"
      >
        <i className="fa-solid fa-arrow-left"></i>
        <span>Back to Results</span>
      </button>

      {/* Header */}
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="text-[10px] text-cyan-400 font-extrabold tracking-wider uppercase">Exam Submission Review</span>
          <h1 className="text-2xl font-extrabold text-white mt-1">Review Answers Sheet</h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400 mt-2 uppercase font-semibold">
            <span>Test ID: {quetionPaper.id}</span>
            <span>•</span>
            <span>Duration: {quetionPaper.duration} Minutes</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={viewPhoto}
            disabled={fetchingPhotos}
            className="px-5 py-3 rounded-xl text-white text-xs font-bold bg-zinc-800 hover:bg-zinc-750 border border-zinc-700 transition cursor-pointer flex items-center gap-2 disabled:opacity-50"
          >
            {fetchingPhotos ? (
              <><i className="fa-solid fa-circle-notch animate-spin"></i><span>Loading Photos...</span></>
            ) : (
              <><i className="fa-solid fa-images"></i><span>Scanned Answer Sheets</span></>
            )}
          </button>
        </div>
      </div>

      {/* MCQ Section */}
      {quetionPaper.mcqTypeQuetionList?.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-400 border-b border-zinc-800 pb-1.5 flex items-center gap-2">
            <i className="fa-solid fa-square-poll-horizontal text-base"></i>
            Section A: Multiple Choice Questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quetionPaper.mcqTypeQuetionList.map((mcq, index) => {
              const studentAns = (answer.mcqAnswers[index] || "").toUpperCase();
              return (
                <div key={mcq.id || index} className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Question {index + 1}</span>
                    <p className="text-sm font-semibold text-zinc-200">{mcq.quetion}</p>
                    <div className="grid grid-cols-2 gap-2 text-[10px] text-zinc-400 pt-2">
                      <span className={studentAns === "A" ? "text-cyan-400 font-bold" : ""}>A. {mcq.A}</span>
                      <span className={studentAns === "B" ? "text-cyan-400 font-bold" : ""}>B. {mcq.B}</span>
                      <span className={studentAns === "C" ? "text-cyan-400 font-bold" : ""}>C. {mcq.C}</span>
                      <span className={studentAns === "D" ? "text-cyan-400 font-bold" : ""}>D. {mcq.D}</span>
                    </div>
                  </div>
                  <div className="p-3 bg-zinc-950/65 border border-zinc-800 rounded-xl text-xs flex items-center justify-between">
                    <div>
                      <span className="block text-[8px] text-zinc-500 uppercase font-semibold">Your Pick</span>
                      <span className="font-bold text-zinc-300">{studentAns || "UNANSWERED"}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Theory Section */}
      {quetionPaper.theoryQuetions?.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-400 border-b border-zinc-800 pb-1.5 flex items-center gap-2">
            <i className="fa-solid fa-file-invoice text-base"></i>
            Section B: Theory / Subjective Questions
          </h2>
          <div className="space-y-4">
            {quetionPaper.theoryQuetions.map((theory, index) => {
              const theoryAns = answer.theoryAnswers?.[index] || "";
              return (
                <div key={theory.id || index} className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-4">
                  <div>
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Question {index + 1}</span>
                    <p className="text-sm font-semibold text-zinc-200 mt-1">{theory.quetion}</p>
                  </div>
                  <div className="space-y-2">
                    <span className="block text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Your Submitted Answer</span>
                    <div className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-800 text-xs text-zinc-300 leading-relaxed font-medium whitespace-pre-wrap">
                      {theoryAns || "No written response submitted."}
                    </div>
                  </div>
                  {/* AI Overview Button — BUG FIX: pass index directly as number */}
                  {theoryAns && (
                    <div className="flex justify-end pt-1">
                      <button
                        onClick={() => goToAiOverview(index, theoryAns)}
                        className="py-2.5 px-4 rounded-xl text-white font-bold gradient-bg hover:opacity-90 shadow-md shadow-indigo-500/20 text-xs flex items-center gap-2 cursor-pointer"
                      >
                        <i className="fa-solid fa-brain"></i>
                        <span>AI Grade Analysis</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {answer.rawTheoryAnswers?.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-amber-400 border-b border-zinc-800 pb-1.5 flex items-center gap-2">
            <i className="fa-solid fa-rectangle-list text-base"></i>
            Scanned Answer OCR
          </h2>
          <div className="space-y-4">
            {answer.rawTheoryAnswers.map((ocrText, index) => (
              <div key={index} className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-3">
                <div>
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Page {index + 1}</span>
                  <p className="text-[11px] text-zinc-500 mt-1">This is the raw OCR text from the uploaded answer sheet image.</p>
                </div>
                <div className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-800 text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap">
                  {ocrText || "No OCR text detected."}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Photo Lightbox */}
      {selectedPhotos.length > 0 && (
        <div className="fixed inset-0 bg-zinc-950/90 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl w-full max-w-2xl shadow-2xl relative flex flex-col items-center">
            <button
              onClick={closePhotoPopup}
              className="absolute top-4 right-4 w-10 h-10 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 flex items-center justify-center transition cursor-pointer"
            >
              <i className="fa-solid fa-xmark text-lg"></i>
            </button>
            <div className="mb-4 text-center">
              <h3 className="text-base font-bold text-white">Scanned Sheet Submission</h3>
              <span className="text-[10px] text-zinc-500 font-semibold uppercase mt-0.5 block">
                Page {currentPhotoIndex + 1} of {selectedPhotos.length}
              </span>
            </div>
            <div className="w-full h-[55vh] rounded-2xl bg-zinc-950 border border-zinc-800 overflow-hidden flex items-center justify-center p-2">
              <img
                src={`data:image/jpeg;base64,${selectedPhotos[currentPhotoIndex]}`}
                alt={`Student Submission Page ${currentPhotoIndex + 1}`}
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <div className="flex justify-between w-full mt-5 gap-3">
              <button
                className="px-5 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-400 hover:text-zinc-200 transition cursor-pointer flex items-center gap-1.5"
                onClick={goToPreviousPhoto}
              >
                <i className="fa-solid fa-chevron-left text-[10px]"></i>
                <span>Previous</span>
              </button>
              <button
                className="px-5 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-400 hover:text-zinc-200 transition cursor-pointer flex items-center gap-1.5"
                onClick={goToNextPhoto}
              >
                <span>Next</span>
                <i className="fa-solid fa-chevron-right text-[10px]"></i>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ViewAnswers;
