import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import TeacherInfo from "../components/TeacherInfo";
import { authFetch } from "../../apiHelper";

const Home = () => {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchSubjects = async () => {
      const userId = localStorage.getItem("userId") || "1";
      setError("");
      try {
        const response = await authFetch(`/teacher/home?teacherId=${userId}`);

        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }

        const data = await response.json();
        if (data.subjects && Array.isArray(data.subjects)) {
          setSubjects(data.subjects);
        } else {
          setSubjects([]);
        }
      } catch (err) {
        // authFetch handles 401 (auto-logout) — baki errors dikhao
        if (err.message !== "Session expired. Please login again.") {
          console.error("Error fetching subjects:", err);
          setError("Could not load subjects. Please try again.");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchSubjects();
  }, [searchParams]);

  const handleSubjectClick = (subCode) => {
    navigate(`/teacherlayout/teacher/getTests?subCode=${subCode}`);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Teacher Profile Summary Section */}
      <TeacherInfo />

      {/* Grid Content Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
            <i className="fa-solid fa-graduation-cap text-indigo-400"></i>
            My Assigned Subjects
          </h2>
          <span className="px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold rounded-full">
            {subjects.length} Enrolled Courses
          </span>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center p-12 bg-zinc-900/40 border border-zinc-800/80 rounded-2xl">
            <i className="fa-solid fa-circle-notch animate-spin text-3xl text-indigo-500 mb-3"></i>
            <p className="text-sm text-zinc-400">Loading your courses...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center p-12 bg-zinc-900/40 border border-rose-800/50 rounded-2xl text-center">
            <i className="fa-solid fa-triangle-exclamation text-3xl text-rose-500 mb-3"></i>
            <h3 className="font-semibold text-rose-400">{error}</h3>
            <button
              onClick={() => { setLoading(true); setError(""); window.location.reload(); }}
              className="mt-3 px-4 py-1.5 text-xs font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg transition cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : subjects.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 bg-zinc-900/40 border border-zinc-800/80 rounded-2xl text-center">
            <i className="fa-solid fa-book-open-reader text-4xl text-zinc-700 mb-3"></i>
            <h3 className="font-semibold text-zinc-300">No assigned courses</h3>
            <p className="text-xs text-zinc-500 mt-1">Please ask the system Administrator to assign subjects to your profile ID.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {subjects.map((subject) => (
              <div
                key={subject.subCode}
                onClick={() => handleSubjectClick(subject.subCode)}
                className="p-6 rounded-2xl glass-card flex flex-col justify-between cursor-pointer group h-44"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 font-mono text-[10px] font-bold text-zinc-500 border border-zinc-800 rounded bg-zinc-950">
                      CODE: {subject.subCode}
                    </span>
                    <i className="fa-solid fa-chevron-right text-zinc-600 group-hover:text-indigo-400 transition"></i>
                  </div>
                  <h3 className="font-bold text-zinc-100 group-hover:text-white capitalize transition-all duration-200 text-lg leading-tight">
                    {subject.name}
                  </h3>
                </div>

                <div className="flex items-center gap-2 text-xs text-zinc-400 group-hover:text-indigo-400 transition-all font-semibold">
                  <i className="fa-solid fa-folder-open text-sm"></i>
                  <span>Manage Exam Papers</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
