import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import StudentInfo from "./StudentInfo";
import BASE_URL from "../../api";

const StudentHome = () => {
  const [studentData, setStudentData] = useState(null);
  const navigate = useNavigate();
  const BearerToken = localStorage.getItem("token");
  const storedStudentId = localStorage.getItem("userId");

  useEffect(() => {
    const userId = localStorage.getItem("userId") || "1";
    fetch(`${BASE_URL}/student/home?studentId=${userId}`, {
      headers: {
        Authorization: `Bearer ${BearerToken}`,
        "Content-Type": "application/json",
      },
    })
      .then((res) => res.json())
      .then((data) => setStudentData(data))
      .catch((err) => console.error("Error fetching student data", err));
  }, []);

  const studentId = studentData?.enrollmentNo || storedStudentId;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Student Profile Info Panel */}
      <StudentInfo />

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          onClick={() => navigate("/studentlayout/student/upload-answer-sheet")}
          className="p-5 rounded-2xl bg-cyan-600/10 border border-cyan-500/20 text-left hover:bg-cyan-600/15 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-500/20 flex items-center justify-center">
              <i className="fa-solid fa-cloud-arrow-up text-cyan-400"></i>
            </div>
            <div>
              <h3 className="font-bold text-white">Upload Answer Sheet</h3>
              <p className="text-xs text-zinc-400">Open the student upload page for scanned sheets.</p>
            </div>
          </div>
        </button>
      </div>

      {/* Subjects Grid Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
            <i className="fa-solid fa-book-open text-cyan-400"></i>
            My Subjects & Classes
          </h2>
          <span className="px-3 py-1 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold rounded-full">
            {studentData?.subjects?.length || 0} Registered Courses
          </span>
        </div>

        {!studentData ? (
          <div className="flex flex-col items-center justify-center p-12 bg-zinc-900/40 border border-zinc-800/80 rounded-2xl">
            <i className="fa-solid fa-circle-notch animate-spin text-3xl text-cyan-500 mb-3"></i>
            <p className="text-sm text-zinc-400">Loading your courses...</p>
          </div>
        ) : studentData.subjects?.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 bg-zinc-900/40 border border-zinc-800/80 rounded-2xl text-center">
            <i className="fa-solid fa-book-open-reader text-4xl text-zinc-700 mb-3"></i>
            <h3 className="font-semibold text-zinc-300">No registered courses</h3>
            <p className="text-xs text-zinc-500 mt-1">Please contact the Administrator to assign classroom courses.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {studentData.subjects?.map((subject) => (
              <div
                key={subject.subCode}
                onClick={() =>
                  navigate(
                    `/studentlayout/student/subject?subCode=${subject.subCode}&studentId=${studentId}`
                  )
                }
                className="p-6 rounded-2xl glass-card flex flex-col justify-between cursor-pointer group h-44"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 font-mono text-[10px] font-bold text-zinc-500 border border-zinc-800 rounded bg-zinc-950">
                      CODE: {subject.subCode}
                    </span>
                    <i className="fa-solid fa-chevron-right text-zinc-650 group-hover:text-cyan-400 transition"></i>
                  </div>
                  <h3 className="font-bold text-zinc-100 group-hover:text-white capitalize transition-all duration-200 text-lg leading-tight">
                    {subject.name}
                  </h3>
                </div>

                <div className="flex items-center gap-2 text-xs text-zinc-400 group-hover:text-cyan-400 transition-all font-semibold">
                  <i className="fa-solid fa-file-signature text-sm"></i>
                  <span>Enter Exams & Result Center</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentHome;
