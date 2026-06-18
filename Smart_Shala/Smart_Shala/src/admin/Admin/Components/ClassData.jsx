import axios from 'axios';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BASE_URL from '../../../api';

const ClassList = () => {
  const [classData, setClassData] = useState([]);
  const [classId, setClassId] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const BearerToken = localStorage.getItem("token");

  const fetchClasses = () => {
    setLoading(true);
    setError('');
    axios.get(`${BASE_URL}/admin/home`, {
      headers: {
        Authorization: `Bearer ${BearerToken}`,
        "Content-Type": "application/json",
      },
    })
      .then(response => {
        const data = response.data;
        const classrooms = data.classrooms || [];
        setClassData(classrooms);
      })
      .catch(error => {
        console.error("Error fetching class list!", error);
        setError("Failed to load classrooms. Please check your backend connection.");
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  const handleClassClick = (className) => {
    navigate(`/class-details?selectedClass=${encodeURIComponent(className)}`);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!classId || !name) {
      alert("Please enter both Class ID and Name!");
      return;
    }

    axios.post(`${BASE_URL}/admin/addClassroom`, { classId: Number(classId), name }, {
      headers: {
        Authorization: `Bearer ${BearerToken}`,
        "Content-Type": "application/json",
      },
    })
      .then(response => {
        fetchClasses(); // Refetch to get updated list
        setClassId('');
        setName('');
      })
      .catch(error => {
        console.error("Error adding class!", error);
        alert("Failed to add classroom. Ensure the ID is unique.");
      });
  };

  return (
    <div className="space-y-8">
      {/* Top Greeting/Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-violet-600/20 to-fuchsia-600/10 border border-violet-500/20">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Classrooms Dashboard</h1>
          <p className="text-sm text-zinc-400 mt-1">Manage virtual classrooms, student registration, and assign course subjects.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl text-center min-w-[100px]">
            <span className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">Classrooms</span>
            <span className="text-xl font-bold text-violet-400">{classData.length}</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm flex items-center gap-3">
          <i className="fa-solid fa-triangle-exclamation"></i>
          <span>{error}</span>
        </div>
      )}

      {/* Main Grid: Class Grid (Left) + Add Class Form (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Classrooms Cards Grid (Left 2 Columns) */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <i className="fa-solid fa-list-ul text-violet-400"></i>
            Active Classrooms
          </h2>

          {loading ? (
            <div className="flex flex-col items-center justify-center p-12 bg-zinc-900/40 border border-zinc-800/80 rounded-2xl">
              <i className="fa-solid fa-circle-notch animate-spin text-3xl text-violet-500 mb-3"></i>
              <p className="text-sm text-zinc-400">Fetching classrooms...</p>
            </div>
          ) : classData.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 bg-zinc-900/40 border border-zinc-800/80 rounded-2xl text-center">
              <i className="fa-solid fa-school-circle-exclamation text-4xl text-zinc-600 mb-3"></i>
              <h3 className="font-semibold text-zinc-300">No Classrooms Found</h3>
              <p className="text-xs text-zinc-500 mt-1">Add a new classroom folder to get started.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {classData.map((item, index) => (
                <div
                  key={index}
                  onClick={() => handleClassClick(item)}
                  className="p-5 rounded-2xl glass-card cursor-pointer group flex items-center justify-between"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-zinc-900 group-hover:bg-violet-600/10 flex items-center justify-center text-zinc-400 group-hover:text-violet-400 border border-zinc-800 group-hover:border-violet-500/30 transition-all duration-300">
                      <i className="fa-solid fa-school text-lg"></i>
                    </div>
                    <div>
                      <h3 className="font-bold text-zinc-100 group-hover:text-white capitalize transition-all duration-200">{item}</h3>
                      <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-semibold">Details Directory</span>
                    </div>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-zinc-900 flex items-center justify-center text-zinc-500 group-hover:text-violet-400 group-hover:bg-zinc-800 transition-all">
                    <i className="fa-solid fa-chevron-right text-xs"></i>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add Class Form Panel (Right 1 Column) */}
        <div>
          <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 sticky top-6">
            <h3 className="font-bold text-lg text-white mb-4 flex items-center gap-2">
              <i className="fa-solid fa-circle-plus text-violet-400"></i>
              Create Classroom
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Class ID / Grade Level</label>
                <input
                  type="number"
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  placeholder="e.g. 12"
                  className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Classroom Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. class12"
                  className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none transition-all"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl text-white font-bold gradient-bg hover:opacity-90 shadow-lg shadow-indigo-500/25 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <i className="fa-solid fa-folder-plus"></i>
                <span>Add Classroom</span>
              </button>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ClassList;
