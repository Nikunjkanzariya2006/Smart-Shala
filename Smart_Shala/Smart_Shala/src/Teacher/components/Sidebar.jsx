import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const userName = localStorage.getItem("userName") || "Admin";

  const adminMenu = [
    {
      name: "Classroom Directory",
      path: "/",
      icon: "fa-solid fa-school"
    },
    {
      name: "Bulk Student Excel",
      path: "/excelupload",
      icon: "fa-solid fa-file-excel"
    },
    {
      name: "Bulk Teacher Excel",
      path: "/teacherexcelupload",
      icon: "fa-solid fa-file-invoice"
    },
    {
      name: "Manual Teacher Form",
      path: "/teacherRegistration",
      icon: "fa-solid fa-user-plus"
    },
    {
      name: "Manual Student Form",
      path: "/studentRegistration",
      icon: "fa-solid fa-user-graduate"
    },
    {
      name: "Send Broadcasts",
      path: "/notify",
      icon: "fa-solid fa-paper-plane"
    }
  ];

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  return (
    <div className="flex flex-col h-screen bg-zinc-900 border-r border-zinc-800 text-zinc-100 p-4 justify-between select-none">
      <div>
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-2 py-4 mb-5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-violet-500 to-fuchsia-600 flex items-center justify-center shadow-lg shadow-violet-500/20">
            <i className="fa-solid fa-shield-halved text-lg text-white"></i>
          </div>
          <div>
            <h1 className="font-extrabold text-base tracking-tight leading-none text-white">SmartShala</h1>
            <span className="text-[10px] text-violet-400 font-semibold tracking-wider uppercase">Administrator</span>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-1 overflow-y-auto max-h-[60vh] pr-1">
          {adminMenu.map((item, index) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={index}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "bg-violet-600/10 border-l-4 border-violet-500 text-violet-400 font-semibold"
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
          <div className="w-9 h-9 rounded-full bg-violet-500/20 border border-violet-500/30 flex items-center justify-center">
            <i className="fa-solid fa-user-shield text-violet-400 text-sm"></i>
          </div>
          <div className="hidden lg:block overflow-hidden">
            <h4 className="text-sm font-semibold text-zinc-200 truncate leading-none">{userName}</h4>
            <span className="text-[10px] text-zinc-500">System Root</span>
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

export default Sidebar;
