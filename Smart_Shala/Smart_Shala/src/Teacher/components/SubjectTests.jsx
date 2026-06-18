import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import BASE_URL from "../../api";

const SubjectTests = () => {
  const [tests, setTests] = useState([]);
  const [expandedTestId, setExpandedTestId] = useState(null); 
  const [expandedStudentId, setExpandedStudentId] = useState(null); 
  const [selectedPhotos, setSelectedPhotos] = useState([]); 
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0); 
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const subCode = searchParams.get("subCode");
  const BearerToken = localStorage.getItem("token");

  const fetchTests = async () => {
    if (!subCode) return;
    try {
      const response = await fetch(
        `${BASE_URL}/teacher/getTests?subCode=${subCode}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${BearerToken}`,
            "Content-Type": "application/json",
          },
        }
      );
      const data = await response.json();
      setTests(data || []);
    } catch (error) {
      console.error("Error fetching tests:", error);
    }
  };

  useEffect(() => {
    fetchTests();
  }, [subCode]);

  // Categorize tests
  // checked: test status is "checked"
  const checkedTests = tests.filter(test => test.status === "checked");
  
  // completed: test status is "complete" (requires evaluation)
  const completedTests = tests.filter(test => test.status === "complete");

  // active: test status is "active"
  const activeTests = tests.filter(test => test.status === "active");

  // upcoming: test status is "upcoming"
  const upcomingTests = tests.filter(test => test.status === "upcoming");

  const toggleExpand = (testId) => {
    setExpandedTestId(expandedTestId === testId ? null : testId);
  };

  const viewAnswerSheet = (studentId) => {
    setExpandedStudentId(expandedStudentId === studentId ? null : studentId);
  };

  const publishResult = async (testId) => {
    try {
      const response = await fetch(`${BASE_URL}/teacher/publishResult?testId=${testId}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${BearerToken}`,
          "Content-Type": "application/json",
        },
      });
      const resData = await response.json();
      if (resData.status === "published") {
        alert("Results published successfully! Students can now view their scorecards.");
        fetchTests();
      } else {
        alert(`Cannot publish results: The evaluation status is still "${resData.status}". Ensure all student sheets are graded.`);
      }
    } catch (e) {
      console.error("failed to publish", e);
      alert("Failed to publish result. Ensure all subjective answers are graded.");
    }
  };

  const addMarks = async (studentId, testId) => {
    const marks = prompt(`Enter subjective/theory marks for student ID: ${studentId}`);
    if (marks === null || marks === "") return;
    
    try {
      const response = await fetch(`${BASE_URL}/teacher/addTheoryMarks?studentId=${studentId}&testId=${testId}&marks=${marks}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${BearerToken}`,
          "Content-Type": "application/json",
        },
      });
      if (!response.ok) throw new Error("Failed to post marks.");
      alert(`Graded Student ID: ${studentId} successfully!`);
      fetchTests();
    } catch (err) {
      alert("Failed to submit theory marks. Make sure the test is in 'complete' status.");
    }
  };

  const viewPhoto = async (studentId, testId) => {
    try {
      const response = await fetch(
        `${BASE_URL}/teacher/viewAnswerSheetPhotos?studentId=${studentId}&testId=${testId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${BearerToken}`,
            "Content-Type": "application/json",
          },
        }
      );
      const data = await response.json();
      const photos = data.map((photo) => photo.base64EncodedPhoto);
  
      if (photos.length > 0) {
        setSelectedPhotos(photos);
        setCurrentPhotoIndex(0);
      } else {
        alert("No scanned sheets uploaded for this student.");
      }
    } catch (error) {
      console.error("Error fetching photos:", error);
      alert("Failed to fetch local scan files.");
    }
  };

  const closePhotoPopup = () => {
    setSelectedPhotos([]);
    setCurrentPhotoIndex(0);
  };

  const goToNextPhoto = () => {
    setCurrentPhotoIndex((prevIndex) => (prevIndex + 1) % selectedPhotos.length);
  };

  const goToPreviousPhoto = () => {
    setCurrentPhotoIndex((prevIndex) =>
      prevIndex === 0 ? selectedPhotos.length - 1 : prevIndex - 1
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Upper Navigation Back Link */}
      <button
        onClick={() => navigate("/teacherlayout/teacher/subjects")}
        className="flex items-center gap-2 text-zinc-400 hover:text-white transition-all text-sm font-semibold cursor-pointer"
      >
        <i className="fa-solid fa-arrow-left"></i>
        <span>Back to Subjects</span>
      </button>

      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] text-indigo-400 font-extrabold tracking-wider uppercase">Exam Directory</span>
          <h1 className="text-2xl font-extrabold text-white mt-1">Manage Test Papers</h1>
          <p className="text-xs text-zinc-400 mt-1">Review live tests, grade subjective papers, and publish results to student cards.</p>
        </div>
        <button
          className="py-3 px-5 rounded-xl text-white font-bold gradient-bg hover:opacity-90 shadow-lg shadow-indigo-500/25 active:scale-[0.98] transition-all text-xs flex items-center gap-2 cursor-pointer"
          onClick={() => navigate(`/teacherlayout/teacher/generate-test?subCode=${subCode}`)}
        >
          <i className="fa-solid fa-file-signature text-xs"></i>
          <span>Generate New Test</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Left column: Active, Upcoming & Checked lists */}
        <div className="space-y-6">
          
          {/* Active Sessions */}
          <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-400 border-b border-zinc-850 pb-2 flex items-center gap-2">
              <i className="fa-solid fa-hourglass-start"></i>
              Active Exam Sessions
            </h3>
            {activeTests.length ? (
              <div className="space-y-3">
                {activeTests.map(test => (
                  <div key={test.id} className="p-4 rounded-xl bg-zinc-950/45 border border-zinc-850 flex justify-between items-center">
                    <span className="font-bold text-zinc-200 text-sm">{test.name}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      ACTIVE
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-550">No active test sessions right now.</p>
            )}
          </div>

          {/* Upcoming Tests */}
          <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-850 pb-2 flex items-center gap-2">
              <i className="fa-solid fa-calendar-days"></i>
              Upcoming Tests
            </h3>
            {upcomingTests.length ? (
              <div className="space-y-3">
                {upcomingTests.map(test => (
                  <div key={test.id} className="p-4 rounded-xl bg-zinc-950/45 border border-zinc-850 flex justify-between items-center">
                    <span className="font-bold text-zinc-300 text-sm">{test.name}</span>
                    <span className="text-[10px] text-zinc-550 font-semibold">{test.quetionPaper.startTime}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-550">No upcoming tests scheduled.</p>
            )}
          </div>

          {/* Published scorecard archive */}
          <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-400 border-b border-zinc-850 pb-2 flex items-center gap-2">
              <i className="fa-solid fa-circle-check"></i>
              Published Scores Archive
            </h3>
            {checkedTests.length ? (
              <div className="space-y-3">
                {checkedTests.map(test => (
                  <div key={test.id} className="p-4 rounded-xl bg-zinc-950/45 border border-zinc-850 flex justify-between items-center">
                    <span className="font-bold text-zinc-200 text-sm">{test.name}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      PUBLISHED
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-550">No published results in the archive.</p>
            )}
          </div>

        </div>

        {/* Right column: Completed tests evaluation queue */}
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-400 border-b border-zinc-800 pb-2 flex items-center gap-2">
            <i className="fa-solid fa-list-check"></i>
            Checking & Evaluation Queue
          </h3>

          {completedTests.length === 0 ? (
            <p className="text-xs text-zinc-550 py-4">No completed tests require evaluation.</p>
          ) : (
            <div className="space-y-4">
              {completedTests.map(test => (
                <div key={test.id} className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-850 space-y-4">
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-bold text-white text-sm cursor-pointer hover:underline" onClick={() => toggleExpand(test.id)}>
                      {test.name}
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => publishResult(test.id)}
                        className="py-1.5 px-3 rounded-lg text-[10px] font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer transition"
                      >
                        Publish Scores
                      </button>
                      <button
                        className="py-1.5 px-3 rounded-lg text-[10px] font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer border border-zinc-750 transition"
                        onClick={() => navigate(`/teacherlayout/teacher/evaluate-test?testId=${test.id}`)}
                      >
                        Evaluate
                      </button>
                    </div>
                  </div>

                  {/* Expanded Evaluation details */}
                  {expandedTestId === test.id && (
                    <div className="mt-4 p-4 rounded-xl bg-zinc-900 border border-zinc-850 space-y-4 animate-fade-in text-xs text-zinc-300">
                      
                      {/* Theory questions index */}
                      <div className="space-y-1.5 border-b border-zinc-850 pb-2.5">
                        <span className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Theory Questions</span>
                        {test.quetionPaper.theoryQuetions.map((q, qidx) => (
                          <p key={q.id || qidx} className="font-semibold text-zinc-200">Q{qidx+1}: {q.quetion}</p>
                        ))}
                      </div>

                      {/* Answer Key */}
                      <div className="space-y-1.5 border-b border-zinc-850 pb-2.5">
                        <span className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Model Answers Key</span>
                        {test.answerKey.theoryAnswers.map((ans, index) => (
                          <p key={index} className="text-indigo-400 font-semibold">Q{index+1} Key: {ans}</p>
                        ))}
                      </div>

                      {/* Student Submissions List */}
                      <div className="space-y-3">
                        <span className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Student Attempts</span>
                        {test.answers.length === 0 ? (
                          <p className="text-zinc-650">No students attempted this test paper.</p>
                        ) : (
                          test.answers.map(student => (
                            <div key={student.studentId} className="p-3 rounded-lg bg-zinc-950 border border-zinc-850 space-y-3">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <span className="font-bold text-zinc-300">Student ID: {student.studentId}</span>
                                
                                <div className="flex gap-2">
                                  <button
                                    className="py-1 px-2.5 rounded bg-zinc-900 hover:bg-zinc-800 text-[10px] font-bold text-zinc-300 border border-zinc-800 cursor-pointer"
                                    onClick={() => viewAnswerSheet(student.studentId)}
                                  >
                                    Review Sheets
                                  </button>
                                  <button
                                    className="py-1 px-2.5 rounded bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 hover:bg-indigo-600 hover:text-white text-[10px] font-bold cursor-pointer transition-all"
                                    onClick={() => addMarks(student.studentId, test.id)}
                                  >
                                    Post Grade
                                  </button>
                                  <button
                                    className="py-1 px-2.5 rounded bg-zinc-900 hover:bg-zinc-800 text-[10px] font-bold text-zinc-400 border border-zinc-800 cursor-pointer"
                                    onClick={() => viewPhoto(student.studentId, test.id)}
                                  >
                                    View Scan Files
                                  </button>
                                </div>
                              </div>

                              {/* Student subjective answers content */}
                              {expandedStudentId === student.studentId && (
                                <div className="p-3 rounded bg-zinc-900 border border-zinc-850/80 animate-fade-in space-y-2 text-[11px] text-zinc-300">
                                  <span className="block text-[9px] font-bold text-zinc-500 uppercase">Written Answers</span>
                                  {student.theoryAnswers.map((answer, index) => (
                                    <p key={index} className="bg-zinc-950 p-2 rounded border border-zinc-850/60 leading-relaxed">
                                      <span className="font-bold text-zinc-400 block mb-0.5">Answer Q{index+1}</span>
                                      {answer}
                                    </p>
                                  ))}
                                </div>
                              )}

                            </div>
                          ))
                        )}
                      </div>

                    </div>
                  )}

                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Lightbox / Scanned Photo Popup */}
      {selectedPhotos.length > 0 && (
        <div className="fixed inset-0 bg-zinc-950/90 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-zinc-900 border border-zinc-850 p-6 rounded-3xl w-full max-w-2xl shadow-2xl relative flex flex-col items-center">
            
            {/* Close Button */}
            <button
              onClick={closePhotoPopup}
              className="absolute top-4 right-4 w-10 h-10 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 flex items-center justify-center transition cursor-pointer"
            >
              <i className="fa-solid fa-xmark text-lg"></i>
            </button>

            {/* Title / Indicator */}
            <div className="mb-4 text-center">
              <h3 className="text-base font-bold text-white">Handwritten Answer Paper</h3>
              <span className="text-[10px] text-zinc-500 font-semibold uppercase mt-0.5 block">
                Page {currentPhotoIndex + 1} of {selectedPhotos.length}
              </span>
            </div>

            {/* Image Box */}
            <div className="w-full h-[55vh] rounded-2xl bg-zinc-950 border border-zinc-850 overflow-hidden flex items-center justify-center p-2 relative">
              <img
                src={`data:image/jpeg;base64,${selectedPhotos[currentPhotoIndex]}`}
                alt={`Scanned Paper Page ${currentPhotoIndex + 1}`}
                className="max-h-full max-w-full object-contain"
              />
            </div>

            {/* Pagination Controls */}
            <div className="flex justify-between w-full mt-5 gap-3">
              <button
                className="px-5 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-850 text-xs font-bold text-zinc-400 hover:text-zinc-200 transition cursor-pointer flex items-center gap-1.5"
                onClick={goToPreviousPhoto}
              >
                <i className="fa-solid fa-chevron-left text-[10px]"></i>
                <span>Previous Page</span>
              </button>
              
              <button
                className="px-5 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-850 text-xs font-bold text-zinc-400 hover:text-zinc-200 transition cursor-pointer flex items-center gap-1.5"
                onClick={goToNextPhoto}
              >
                <span>Next Page</span>
                <i className="fa-solid fa-chevron-right text-[10px]"></i>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default SubjectTests;
