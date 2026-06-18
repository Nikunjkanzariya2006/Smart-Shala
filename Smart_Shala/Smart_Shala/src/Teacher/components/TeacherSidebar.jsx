import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import BASE_URL from '../../api';

const TeacherSidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const userName = localStorage.getItem("userName") || "Teacher";
  const userId   = localStorage.getItem("userId")   || "";

  const [profile, setProfile] = useState({
    name: localStorage.getItem("name") || "",
    email: localStorage.getItem("email") || "",
    userId: localStorage.getItem("userId") || ""
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const BearerToken = localStorage.getItem("token");
        const userId = localStorage.getItem("userId") || "1";
        const response = await fetch(`${BASE_URL}/teacher/home?teacherId=${userId}`, {
          headers: {
            "Authorization": `Bearer ${BearerToken}`,
            "Content-Type": "application/json",
          },
        });
        if (response.status === 401) {
          handleLogout();
          return;
        }
        if (response.ok) {
          const data = await response.json();
          const name = data.name || "";
          const email = data.email || "";
          const fetchedUserId = data.teacherId ? String(data.teacherId) : "";
          
          localStorage.setItem("name", name);
          localStorage.setItem("email", email);
          
          setProfile({ name, email, userId: fetchedUserId });
        }
      } catch (err) {
        console.error("Error fetching teacher profile in layout:", err);
      }
    };
    fetchProfile();
  }, []);

  const navData = [
    {
      name: "Dashboard",
      path: "/teacherlayout/teacher/subjects",
      icon: "fa-solid fa-chart-line"
    },
    {
      name: "Test List",
      path: "/teacherlayout/teacher/getTests",
      icon: "fa-solid fa-clipboard-list"
    },
    {
      name: "Generate Test",
      path: "/teacherlayout/teacher/generate-test",
      icon: "fa-solid fa-file-signature"
    },
    {
      name: "Notify Meeting",
      path: "/teacherlayout/teacher/meeting",
      icon: "fa-solid fa-video"
    },
    {
      name: "Schedule Meeting",
      path: "/teacherlayout/teacher/schedule-meeting",
      icon: "fa-solid fa-calendar-check"
    }
  ];

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  return (
    <div className="flex flex-col h-screen bg-zinc-900 border-r border-zinc-800 text-zinc-100 p-4 justify-between select-none">
      {/* Brand Header */}
      <div>
        <div className="flex items-center gap-3 px-2 py-4 mb-6">
          <div className="w-10 h-10 rounded-xl gradient-bg flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <i className="fa-solid fa-graduation-cap text-lg text-white"></i>
          </div>
          <div>
            <h1 className="font-extrabold text-base tracking-tight leading-none text-white">SmartShala</h1>
            <span className="text-[10px] text-indigo-400 font-semibold tracking-wider uppercase">Portal</span>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-1">
          {navData.map((item, index) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={index}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "bg-indigo-600/10 border-l-4 border-indigo-500 text-indigo-400 font-semibold"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50"
                }`}
              >
                <i className={`${item.icon} text-base`}></i>
                <span className="hidden lg:inline">{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User Section & Logout */}
      <div className="border-t border-zinc-800 pt-4 space-y-3">
        <div className="flex items-center gap-3 px-2 py-1">
          <div className="w-9 h-9 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center flex-shrink-0">
            <i className="fa-solid fa-user-tie text-indigo-400 text-sm"></i>
          </div>
          <div className="hidden lg:block overflow-hidden">
            <h4 className="text-sm font-semibold text-zinc-200 truncate leading-none" title={profile.name || userName}>{profile.name || userName}</h4>
            {profile.email && (
              <p className="text-[10px] text-zinc-400 truncate mt-0.5" title={profile.email}>{profile.email}</p>
            )}
            <span className="text-[10px] text-zinc-500">ID: {profile.userId || userId}</span>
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
  );
};

export default TeacherSidebar;
