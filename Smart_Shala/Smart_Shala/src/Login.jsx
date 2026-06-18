import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import BASE_URL from "./api";

const Login = () => {
  const [formData, setFormData] = useState({ userName: "", password: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const response = await fetch(`${BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.message || "Invalid credentials. Please try again.");
      }

      const data = await response.json();
      localStorage.setItem("token", data.jwtToken);
      localStorage.setItem("role", data.role || "");
      localStorage.setItem("userId", data.userId || "");
      localStorage.setItem("userName", data.userName || "");
      localStorage.setItem("name", data.name || "");
      localStorage.setItem("email", data.email || "");

      setFormData({ userName: "", password: "" });
      setIsLoading(false);

      // Route based on role returned from backend
      const role = data.role;
      if (role === "ADMIN") {
        navigate("/");                                       // Admin
      } else if (role === "TEACHER") {
        navigate("/teacherlayout/teacher/subjects");         // Teacher
      } else if (role === "STUDENT") {
        navigate("/studentlayout/student/subjects");         // Student
      } else {
        // Fallback: use username length
        const len = formData.userName.length;
        if (len === 5) {
          navigate("/");
        } else if (len === 6) {
          navigate("/teacherlayout/teacher/subjects");
        } else if (len === 7) {
          navigate("/studentlayout/student/subjects");
        } else {
          setError("Invalid username. Please check and try again.");
        }
      }
    } catch (err) {
      setError(err.message);
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-zinc-950 overflow-hidden font-sans">
      {/* Decorative Blur Spheres */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-fuchsia-600/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2"></div>
      <div className="absolute top-1/2 left-1/2 w-80 h-80 bg-cyan-600/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2"></div>

      {/* Login Card */}
      <div className="relative w-full max-w-md p-8 rounded-3xl glass-card z-10 mx-4">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center mx-auto mb-4 shadow-xl shadow-indigo-500/30">
            <i className="fa-solid fa-graduation-cap text-2xl text-white"></i>
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight text-white mb-1">
            Welcome to <span className="gradient-text">SmartShala</span>
          </h2>
          <p className="text-sm text-zinc-400">Innovative Virtual Classroom Portal</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm flex items-center gap-3 animate-fade-in">
            <i className="fa-solid fa-circle-exclamation text-base flex-shrink-0"></i>
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Username / Registration ID</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500">
                <i className="fa-solid fa-user"></i>
              </span>
              <input
                type="text"
                name="userName"
                value={formData.userName}
                onChange={handleChange}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-zinc-900/60 border border-zinc-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-white placeholder-zinc-500 text-sm transition-all outline-none"
                placeholder="Admin (5 chars) | Teacher (6 digits) | Student (7 digits)"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500">
                <i className="fa-solid fa-lock"></i>
              </span>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-zinc-900/60 border border-zinc-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-white placeholder-zinc-500 text-sm transition-all outline-none"
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 px-4 rounded-xl text-white font-bold gradient-bg hover:opacity-90 shadow-lg shadow-indigo-500/25 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            {isLoading ? (
              <>
                <i className="fa-solid fa-circle-notch animate-spin"></i>
                <span>Verifying Identity...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <i className="fa-solid fa-arrow-right"></i>
              </>
            )}
          </button>
        </form>

        {/* Demo Credentials Helper */}
        <div className="mt-8 pt-6 border-t border-zinc-800/80 text-center">
          <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-semibold mb-2">Demo Credentials Guide</p>
          <div className="grid grid-cols-3 gap-2 text-[10px] text-zinc-400">
            <div className="p-2 rounded-lg bg-zinc-900/40 border border-zinc-800/50">
              <span className="font-bold block text-indigo-400">Admin</span>
              <span>e.g. admin1</span>
            </div>
            <div className="p-2 rounded-lg bg-zinc-900/40 border border-zinc-800/50">
              <span className="font-bold block text-violet-400">Teacher</span>
              <span>e.g. 100001</span>
            </div>
            <div className="p-2 rounded-lg bg-zinc-900/40 border border-zinc-800/50">
              <span className="font-bold block text-cyan-400">Student</span>
              <span>e.g. 1000001</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
