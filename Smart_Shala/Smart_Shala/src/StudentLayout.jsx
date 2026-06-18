import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import BASE_URL from './api';

const StudentLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const userId = localStorage.getItem("userId") || "";

  // Turant localStorage se data le lo — blank nahi dikhega
  const [profile, setProfile] = useState({
    name: localStorage.getItem("name") || localStorage.getItem("userName") || "Student",
    email: localStorage.getItem("email") || "",
    userId: localStorage.getItem("userId") || "",
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const BearerToken = localStorage.getItem("token");
        const storedUserId = localStorage.getItem("userId") || "1";
        const response = await fetch(`${BASE_URL}/student/home?studentId=${storedUserId}`, {
          headers: {
            Authorization: `Bearer ${BearerToken}`,
            "Content-Type": "application/json",
          },
        });

        if (response.status === 401 || response.status === 403) {
          // Token expired — logout
          handleLogout();
          return;
        }

        if (response.ok) {
          const data = await response.json();
          const name = data.name || localStorage.getItem("name") || "";
          const email = data.email || localStorage.getItem("email") || "";
          const fetchedUserId = data.enrollmentNo
            ? String(data.enrollmentNo)
            : data.studentId
            ? String(data.studentId)
            : storedUserId;

          // localStorage update karo
          if (name) localStorage.setItem("name", name);
          if (email) localStorage.setItem("email", email);

          setProfile({ name, email, userId: fetchedUserId });
        }
        // API fail hone par state wahi rahegi jo localStorage se set hui thi
      } catch (err) {
        console.error("Error fetching student profile in layout:", err);
        // Silently ignore — localStorage data already set hai state mein
      }
    };

    fetchProfile();
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const isLinkActive = (path) => {
    return location.pathname.startsWith(path);
  };

  return (
    <div className="flex w-screen h-screen bg-zinc-950 text-zinc-100 overflow-hidden">
      {/* Student Sidebar */}
      <div className="w-20 lg:w-64 flex-shrink-0 flex flex-col h-screen bg-zinc-900 border-r border-zinc-800 text-zinc-100 p-4 justify-between select-none">
        <div>
          {/* Brand Header */}
          <div className="flex items-center gap-3 px-2 py-4 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <i className="fa-solid fa-user-graduate text-lg text-white"></i>
            </div>
            <div>
              <h1 className="font-extrabold text-base tracking-tight leading-none text-white">SmartShala</h1>
              <span className="text-[10px] text-cyan-400 font-semibold tracking-wider uppercase">Student</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            <Link
              to="/studentlayout/student/subjects"
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                isLinkActive("/studentlayout/student/subjects") || location.pathname === "/studentlayout"
                  ? "bg-cyan-600/10 border-l-4 border-cyan-500 text-cyan-400 font-semibold"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50"
              }`}
            >
              <i className="fa-solid fa-book-open text-base"></i>
              <span className="hidden lg:inline">My Courses</span>
            </Link>
            <Link
              to="/studentlayout/student/upload-answer-sheet"
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                isLinkActive("/studentlayout/student/upload-answer-sheet")
                  ? "bg-cyan-600/10 border-l-4 border-cyan-500 text-cyan-400 font-semibold"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50"
              }`}
            >
              <i className="fa-solid fa-cloud-arrow-up text-base"></i>
              <span className="hidden lg:inline">Upload Sheet</span>
            </Link>
          </nav>
        </div>

        {/* User Card & Logout */}
        <div className="border-t border-zinc-800 pt-4 space-y-3">
          <div className="flex items-center gap-3 px-2 py-1">
            <div className="w-9 h-9 rounded-full bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center flex-shrink-0">
              <i className="fa-solid fa-id-card text-cyan-400 text-sm"></i>
            </div>
            <div className="hidden lg:block overflow-hidden">
              <h4
                className="text-sm font-semibold text-zinc-200 truncate leading-none"
                title={profile.name}
              >
                {profile.name}
              </h4>
              {profile.email && (
                <p className="text-[10px] text-zinc-400 truncate mt-0.5" title={profile.email}>
                  {profile.email}
                </p>
              )}
              <span className="text-[10px] text-zinc-500">Roll: {profile.userId || userId}</span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center lg:justify-start gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-all duration-200 cursor-pointer"
          >
            <i className="fa-solid fa-right-from-bracket text-base"></i>
            <span className="hidden lg:inline">Sign Out</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto bg-zinc-950 p-6 lg:p-8">
        <div className="max-w-7xl w-full mx-auto animate-fade-in">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default StudentLayout;
