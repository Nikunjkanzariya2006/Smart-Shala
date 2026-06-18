import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import BASE_URL from "../../../api";

const ClassDetails = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [classDetails, setClassDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [teacherList, setTeacherList] = useState([]);
  const [activeTab, setActiveTab] = useState("students"); // "students" or "subjects"
  const [showAssignTeacherPopup, setShowAssignTeacherPopup] = useState(false);
  const [showAddSubjectPopup, setShowAddSubjectPopup] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedTeacher, setSelectedTeacher] = useState("");

  const queryParams = new URLSearchParams(location.search);
  const selectedClass = queryParams.get("selectedClass");
  const BearerToken = localStorage.getItem("token");

  const fetchClassDetails = async () => {
    try {
      const response = await axios.get(
        `${BASE_URL}/admin/getClassDetails?name=${selectedClass}`,
        {
          headers: {
            Authorization: `Bearer ${BearerToken}`,
            "Content-Type": "application/json",
          },
        }
      );
      setClassDetails(response.data);
    } catch (err) {
      setError("Failed to fetch class details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedClass) {
      setError("Class name is undefined!");
      setLoading(false);
      return;
    }
    fetchClassDetails();
  }, [selectedClass]);

  useEffect(() => {
    const fetchTeachers = async () => {
      try {
        const response = await axios.get(`${BASE_URL}/admin/getAllTeachers`, {
          headers: {
            Authorization: `Bearer ${BearerToken}`,
            "Content-Type": "application/json",
          },
        });
        setTeacherList(response.data);
      } catch (err) {
        console.error("Error fetching teacher list", err);
      }
    };
    fetchTeachers();
  }, []);

  const handleAssignTeacher = (subject) => {
    setSelectedSubject(subject);
    setSelectedTeacher("");
    setShowAssignTeacherPopup(true);
  };

  const handleAssignTeacherSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTeacher) {
      alert("Please select a teacher!");
      return;
    }
    try {
      await axios.post(
        `${BASE_URL}/admin/assignTeacher?teacherId=${selectedTeacher}&subCode=${selectedSubject.subCode}&className=${selectedClass}`,
        {},
        { headers: { Authorization: `Bearer ${BearerToken}` } }
      );
      setShowAssignTeacherPopup(false);
      fetchClassDetails();
    } catch (err) {
      alert("Failed to assign teacher.");
    }
  };

  const handleAddSubjectSubmit = async (e) => {
    e.preventDefault();
    const subCode = e.target.subCode.value;
    const name = e.target.name.value;
    try {
      await axios.post(
        `${BASE_URL}/admin/addSubject?class=${selectedClass}`,
        { subCode: Number(subCode), name },
        {
          headers: {
            Authorization: `Bearer ${BearerToken}`,
            "Content-Type": "application/json",
          },
        }
      );
      e.target.reset();
      setShowAddSubjectPopup(false);
      fetchClassDetails();
    } catch (err) {
      console.error("Error adding subject:", err.response?.data || err.message);
      alert("Failed to add subject.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Upper Navigation Back Link */}
      <button
        onClick={() => navigate("/")}
        className="flex items-center gap-2 text-zinc-400 hover:text-white transition-all text-sm font-semibold cursor-pointer"
      >
        <i className="fa-solid fa-arrow-left"></i>
        <span>Back to Classrooms</span>
      </button>

      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <div>
          <span className="text-[10px] text-violet-400 font-extrabold tracking-wider uppercase">Classroom Directory</span>
          <h1 className="text-3xl font-extrabold text-white capitalize mt-1">{selectedClass || "Classroom details"}</h1>
        </div>

        {/* Quick Metric Widgets */}
        <div className="flex items-center gap-3">
          <div className="p-3 bg-zinc-950 border border-zinc-800/80 rounded-xl min-w-[110px] text-center">
            <span className="block text-[10px] font-semibold text-zinc-500 uppercase">Students</span>
            <span className="text-lg font-bold text-white">{classDetails?.studentDtos?.length || 0}</span>
          </div>
          <div className="p-3 bg-zinc-950 border border-zinc-800/80 rounded-xl min-w-[110px] text-center">
            <span className="block text-[10px] font-semibold text-zinc-500 uppercase">Subjects</span>
            <span className="text-lg font-bold text-white">{classDetails?.subjectDtos?.length || 0}</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm flex items-center gap-3">
          <i className="fa-solid fa-triangle-exclamation"></i>
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center p-12 bg-zinc-900/40 border border-zinc-800/80 rounded-2xl">
          <i className="fa-solid fa-circle-notch animate-spin text-3xl text-violet-500 mb-3"></i>
          <p className="text-sm text-zinc-400">Loading directory details...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Tab Menu Header */}
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab("students")}
                className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  activeTab === "students"
                    ? "bg-violet-600/15 text-violet-400 border border-violet-500/35"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <i className="fa-solid fa-users-viewfinder mr-2"></i>
                Enrolled Students
              </button>
              <button
                onClick={() => setActiveTab("subjects")}
                className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  activeTab === "subjects"
                    ? "bg-violet-600/15 text-violet-400 border border-violet-500/35"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <i className="fa-solid fa-book-bookmark mr-2"></i>
                Subjects & Teachers
              </button>
            </div>

            {/* Action buttons based on active tab */}
            {activeTab === "subjects" && (
              <button
                onClick={() => setShowAddSubjectPopup(true)}
                className="py-2 px-4 rounded-xl text-white font-bold gradient-bg hover:opacity-90 shadow-md shadow-indigo-500/20 text-sm flex items-center gap-2 cursor-pointer"
              >
                <i className="fa-solid fa-plus text-xs"></i>
                <span>Add Subject</span>
              </button>
            )}
          </div>

          {/* Active Tab View */}
          <div className="animate-fade-in">
            {activeTab === "students" ? (
              // Enrolled Students list
              classDetails?.studentDtos?.length > 0 ? (
                <div className="overflow-hidden border border-zinc-800 bg-zinc-900/40 rounded-2xl">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-zinc-850 bg-zinc-900/80 text-zinc-400 text-xs font-bold uppercase">
                          <th className="p-4">Enrollment No</th>
                          <th className="p-4">Student Name</th>
                          <th className="p-4">Gender</th>
                          <th className="p-4">Age</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-850/50 text-sm">
                        {classDetails.studentDtos.map((student) => (
                          <tr key={student.studentId} className="hover:bg-zinc-900/60 transition">
                            <td className="p-4 font-mono text-zinc-300 font-semibold">{student.studentId || student.enrollmentNo}</td>
                            <td className="p-4 font-bold text-zinc-100">{student.name}</td>
                            <td className="p-4">
                              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                student.gender === 'M' || student.gender === 'male' || student.gender === 'Male'
                                  ? 'bg-blue-500/10 text-blue-400' 
                                  : 'bg-fuchsia-500/10 text-fuchsia-400'
                              }`}>
                                {student.gender}
                              </span>
                            </td>
                            <td className="p-4 text-zinc-400">{student.age} Yrs</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center bg-zinc-900/30 border border-zinc-800/80 rounded-2xl">
                  <i className="fa-solid fa-user-slash text-3xl text-zinc-700 mb-2"></i>
                  <p className="text-zinc-500 text-sm">No students currently registered in this classroom directory.</p>
                </div>
              )
            ) : (
              // Subjects list
              classDetails?.subjectDtos?.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {classDetails.subjectDtos.map((subject) => (
                    <div
                      key={subject.subCode}
                      className="p-5 rounded-2xl glass-card flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h3 className="font-bold text-lg text-white capitalize">{subject.subName || subject.name}</h3>
                          <span className="px-2.5 py-0.5 font-mono text-[10px] font-bold text-zinc-500 border border-zinc-800 rounded bg-zinc-900">
                            CODE: {subject.subCode}
                          </span>
                        </div>

                        {/* Teacher Assignment Info Box */}
                        <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-950/50 border border-zinc-850/50 text-xs mt-2">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            subject.teacherName ? 'bg-indigo-500/10 text-indigo-400' : 'bg-amber-500/10 text-amber-400'
                          }`}>
                            <i className={`fa-solid ${subject.teacherName ? 'fa-chalkboard-user' : 'fa-triangle-exclamation'}`}></i>
                          </div>
                          <div>
                            <span className="block text-[10px] text-zinc-500 uppercase font-semibold">Teacher Partner</span>
                            <span className={`font-bold ${subject.teacherName ? 'text-zinc-200' : 'text-amber-500'}`}>
                              {subject.teacherName || "Unassigned Subject"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleAssignTeacher(subject)}
                        className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-100 hover:text-white border border-zinc-700 transition cursor-pointer flex items-center justify-center gap-2"
                      >
                        <i className="fa-solid fa-user-pen"></i>
                        <span>Assign Instructor</span>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center bg-zinc-900/30 border border-zinc-800/80 rounded-2xl">
                  <i className="fa-solid fa-book-open-reader text-3xl text-zinc-700 mb-2"></i>
                  <p className="text-zinc-500 text-sm">No subjects added to this classroom yet.</p>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Modal: Assign Teacher */}
      {showAssignTeacherPopup && (
        <div className="fixed inset-0 bg-zinc-950/80 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl w-full max-w-md animate-fade-in shadow-2xl">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold text-white">
                Assign Instructor
              </h3>
              <button
                onClick={() => setShowAssignTeacherPopup(false)}
                className="w-8 h-8 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 flex items-center justify-center transition cursor-pointer"
              >
                <i className="fa-solid fa-xmark text-sm"></i>
              </button>
            </div>
            
            <p className="text-xs text-zinc-400 mb-4">
              Assign a registered teacher to host tests and manage grades for <span className="text-violet-400 font-semibold">{selectedSubject?.subName || selectedSubject?.name}</span>.
            </p>

            <form onSubmit={handleAssignTeacherSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Select Teacher</label>
                <select
                  value={selectedTeacher}
                  onChange={(e) => setSelectedTeacher(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-850 text-white text-sm focus:outline-none transition-all"
                  required
                >
                  <option value="">Choose a partner teacher...</option>
                  {teacherList.map((teacher) => (
                    <option key={teacher.teacherId} value={teacher.teacherId}>
                      {teacher.name} (ID: {teacher.teacherId})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAssignTeacherPopup(false)}
                  className="px-5 py-2.5 rounded-xl bg-zinc-950 text-sm font-semibold border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-white font-bold gradient-bg hover:opacity-90 shadow-md shadow-indigo-500/20 text-sm cursor-pointer"
                >
                  Assign Partner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Subject */}
      {showAddSubjectPopup && (
        <div className="fixed inset-0 bg-zinc-950/80 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl w-full max-w-md animate-fade-in shadow-2xl">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold text-white">
                Add New Subject
              </h3>
              <button
                onClick={() => setShowAddSubjectPopup(false)}
                className="w-8 h-8 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 flex items-center justify-center transition cursor-pointer"
              >
                <i className="fa-solid fa-xmark text-sm"></i>
              </button>
            </div>

            <form onSubmit={handleAddSubjectSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Subject Code (Numeric ID)</label>
                <input
                  type="number"
                  name="subCode"
                  placeholder="e.g. 101"
                  className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-850 text-white placeholder-zinc-650 text-sm focus:outline-none transition-all"
                  required
                />
              </div>
              
              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Subject Title</label>
                <input
                  type="text"
                  name="name"
                  placeholder="e.g. Mathematics"
                  className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-850 text-white placeholder-zinc-650 text-sm focus:outline-none transition-all"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddSubjectPopup(false)}
                  className="px-5 py-2.5 rounded-xl bg-zinc-950 text-sm font-semibold border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-white font-bold gradient-bg hover:opacity-90 shadow-md shadow-indigo-500/20 text-sm cursor-pointer"
                >
                  Add Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default ClassDetails;
