import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import BASE_URL from "../../api";

const SubjectWiseTests = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const queryParams = new URLSearchParams(location.search);
  const subCode = queryParams.get("subCode");
  const studentId = queryParams.get("studentId");

  const [subjectName, setSubjectName] = useState(null);
  const [activeTests, setActiveTests] = useState([]);
  const [checkedTests, setCheckedTests] = useState([]);
  const [completedTests, setCompletedTests] = useState([]);
  const [upcomingTests, setUpcomingTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submittedTestIds, setSubmittedTestIds] = useState(new Set());
  const BearerToken = localStorage.getItem("token");

  useEffect(() => {
    if (!subCode || !studentId) return;

    setLoading(true);
    fetch(`${BASE_URL}/student/viewTests?subCode=${subCode}`, {
      headers: {
        Authorization: `Bearer ${BearerToken}`,
        "Content-Type": "application/json",
      },
    })
      .then((res) => res.json())
      .then((data) => {
        // FIXED: Backend getTestBySubjectIdMap returns only the map (no 'name' key).
        // Subject name is not in response, so fallback to subCode display.
        setSubjectName(data.name || `Subject ${subCode}`);
        const active = data.active || data.Active || [];
        setActiveTests(active);
        setCheckedTests(data.checked || data.Checked || []);
        setCompletedTests(data.complete || data.Completed || []);
        setUpcomingTests(data.upcoming || data.Upcoming || []);

        // Check submission status for each active test
        if (active.length > 0) {
          Promise.all(
            active.map((test) =>
              fetch(`${BASE_URL}/student/hasSubmitted?testId=${test.testId}&studentId=${studentId}`, {
                headers: {
                  Authorization: `Bearer ${BearerToken}`,
                  "Content-Type": "application/json",
                },
              })
                .then((res) => res.json())
                .then((result) => (result.submitted ? test.testId : null))
                .catch(() => null)
            )
          ).then((results) => {
            const ids = new Set(results.filter((id) => id !== null));
            setSubmittedTestIds(ids);
          });
        }
      })
      .catch((err) => console.error("Error fetching tests", err))
      .finally(() => setLoading(false));
  }, [subCode, studentId]);

  const viewResultPath = `/studentlayout/student/viewResult`;
  const giveTestPath = `/studentlayout/student/getTest`;

  return (
    <div className="space-y-6">
      {/* Upper Navigation Back Link */}
      <button
        onClick={() => navigate("/studentlayout/student/subjects")}
        className="flex items-center gap-2 text-zinc-400 hover:text-white transition-all text-sm font-semibold cursor-pointer"
      >
        <i className="fa-solid fa-arrow-left"></i>
        <span>Back to Subjects</span>
      </button>

      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] text-cyan-400 font-extrabold tracking-wider uppercase">Course Room</span>
          <h1 className="text-2xl font-extrabold text-white mt-1 capitalize">{subjectName || "Subject Details"}</h1>
          <p className="text-xs text-zinc-400 mt-1">Select an active exam paper or check published scorecard results below.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="px-3 py-1.5 bg-zinc-950 border border-zinc-800 text-zinc-300 text-xs font-mono rounded-xl font-bold uppercase">
            CODE: {subCode}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[300px]">
          <i className="fa-solid fa-circle-notch animate-spin text-3xl text-cyan-500 mb-3"></i>
          <p className="text-sm text-zinc-400">Loading exams directory...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Active & Upcoming Exams Section (Left Side) */}
          <div className="space-y-6">
            
            {/* Active Exams Card List */}
            <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-400 border-b border-zinc-850 pb-2 flex items-center gap-2">
                <i className="fa-solid fa-hourglass-start"></i>
                Active Test Sessions
              </h3>
              
              {activeTests.length ? (
                <div className="space-y-3">
                  {activeTests.map((test) => {
                    const alreadySubmitted = submittedTestIds.has(test.testId);
                    return (
                      <div
                        key={test.testId}
                        className="p-4 rounded-xl bg-zinc-950/45 border border-zinc-850 flex items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <h4 className="text-sm font-bold text-zinc-200">{test.testName}</h4>
                          <span className="text-[10px] text-emerald-400 font-bold uppercase">Live Now</span>
                        </div>
                        <div className="relative group">
                          <button
                            onClick={() =>
                              !alreadySubmitted &&
                              navigate(`${giveTestPath}?tesTid=${test.testId}&studentId=${studentId}`)
                            }
                            disabled={alreadySubmitted}
                            className={`py-2 px-4 rounded-xl text-xs font-bold transition-all ${
                              alreadySubmitted
                                ? "bg-zinc-800 border border-zinc-700 text-zinc-500 cursor-not-allowed"
                                : "bg-cyan-600 hover:bg-cyan-700 text-white shadow-md cursor-pointer"
                            }`}
                          >
                            {alreadySubmitted ? "Submitted" : "Start Exam"}
                          </button>
                          {alreadySubmitted && (
                            <div className="absolute bottom-full right-0 mb-2 w-52 bg-zinc-800 border border-zinc-700 text-zinc-300 text-[11px] font-medium rounded-xl px-3 py-2 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-10 text-center">
                              Your exam record is already submitted
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-zinc-550 py-2">No active test sessions at the moment.</p>
              )}
            </div>

            {/* Upcoming Exams Card List */}
            <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-850 pb-2 flex items-center gap-2">
                <i className="fa-solid fa-calendar-days"></i>
                Upcoming Schedule
              </h3>
              
              {upcomingTests.length ? (
                <div className="space-y-3">
                  {upcomingTests.map((test) => (
                    <div
                      key={test.testId}
                      className="p-4 rounded-xl bg-zinc-950/45 border border-zinc-850 flex items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold text-zinc-300">{test.testName}</h4>
                        <span className="text-[10px] text-amber-500 font-bold uppercase">Scheduled</span>
                      </div>
                      <button
                        disabled
                        className="py-2 px-4 rounded-xl text-xs font-bold bg-zinc-800 border border-zinc-700 text-zinc-550 cursor-not-allowed"
                      >
                        Locked
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-550 py-2">No upcoming exams scheduled.</p>
              )}
            </div>

          </div>

          {/* Checked & Completed Exams Section (Right Side) */}
          <div className="space-y-6">
            
            {/* Checked / Published Exams Card List */}
            <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-400 border-b border-zinc-850 pb-2 flex items-center gap-2">
                <i className="fa-solid fa-award"></i>
                Published Scorecards
              </h3>
              
              {checkedTests.length ? (
                <div className="space-y-3">
                  {checkedTests.map((test) => (
                    <div
                      key={test.testId}
                      className="p-4 rounded-xl bg-zinc-950/45 border border-zinc-850 flex items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold text-zinc-200">{test.testName}</h4>
                        <span className="text-[10px] text-cyan-400 font-bold uppercase">Released</span>
                      </div>
                      <button
                        onClick={() =>
                          navigate(`${viewResultPath}?tesTid=${test.testId}&studentId=${studentId}`)
                        }
                        className="py-2 px-4 rounded-xl text-xs font-bold gradient-bg hover:opacity-90 text-white shadow-md cursor-pointer transition-all"
                      >
                        View Scorecard
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-550 py-2">No results published yet.</p>
              )}
            </div>

            {/* Completed / Pending Exams Card List */}
            <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-850 pb-2 flex items-center gap-2">
                <i className="fa-solid fa-list-check"></i>
                Completed Exams under Evaluation
              </h3>
              
              {completedTests.length ? (
                <div className="space-y-3">
                  {completedTests.map((test) => (
                    <div
                      key={test.testId}
                      className="p-4 rounded-xl bg-zinc-950/45 border border-zinc-850 flex items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold text-zinc-300">{test.testName}</h4>
                        <span className="text-[10px] text-zinc-500 font-bold uppercase">Submitted</span>
                      </div>
                      <button
                        onClick={() =>
                          navigate(
                            `/studentlayout/student/upload-answer-sheet?testId=${test.testId}&studentId=${studentId}`
                          )
                        }
                        className="py-2 px-4 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-700 text-white shadow-md cursor-pointer transition-all"
                      >
                        Upload Sheet
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-550 py-2">No pending evaluations.</p>
              )}
            </div>

          </div>

        </div>
      )}

    </div>
  );
};

export default SubjectWiseTests;
