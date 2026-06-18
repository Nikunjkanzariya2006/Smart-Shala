import { useState } from "react";
import axios from "axios";
import BASE_URL from "../../../api";

// ============================================================
// SendNotifications.jsx — REDESIGNED
// ============================================================

const TABS = [
  { key: "class",    label: "To Class",    icon: "fa-solid fa-school",       color: "violet",  placeholder: "e.g. class10" },
  { key: "teachers", label: "To Teachers", icon: "fa-solid fa-chalkboard-user", color: "indigo", placeholder: null },
  { key: "students", label: "To Students", icon: "fa-solid fa-user-graduate", color: "teal",   placeholder: null },
];

const colorMap = {
  violet: { active: "bg-violet-500/10 border-violet-500 text-violet-400", btn: "bg-violet-600 hover:bg-violet-700 shadow-violet-500/20", dot: "bg-violet-400" },
  indigo: { active: "bg-indigo-500/10 border-indigo-500 text-indigo-400",  btn: "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/20",  dot: "bg-indigo-400" },
  teal:   { active: "bg-teal-500/10 border-teal-500 text-teal-400",        btn: "bg-teal-600 hover:bg-teal-700 shadow-teal-500/20",        dot: "bg-teal-400" },
};

const SendNotifications = () => {
  const BearerToken = localStorage.getItem("token");
  const [activeTab, setActiveTab] = useState("class");
  const [className, setClassName] = useState("");
  const [messages, setMessages] = useState({ class: "", teachers: "", students: "" });
  const [loading, setLoading] = useState({ class: false, teachers: false, students: false });
  const [results, setResults] = useState({ class: null, teachers: null, students: null });

  const tab = TABS.find(t => t.key === activeTab);
  const colors = colorMap[tab.color];

  const handleSend = async (type) => {
    const msg = messages[type];
    if (!msg.trim()) {
      setResults(r => ({ ...r, [type]: { type: "error", message: "Message cannot be empty." } }));
      return;
    }
    if (type === "class" && !className.trim()) {
      setResults(r => ({ ...r, [type]: { type: "error", message: "Please enter a class name." } }));
      return;
    }
    setLoading(l => ({ ...l, [type]: true }));
    setResults(r => ({ ...r, [type]: null }));
    try {
      const urlMap = {
        class: `${BASE_URL}/admin/sendToClass?classname=${encodeURIComponent(className)}`,
        teachers: `${BASE_URL}/admin/sendToTeachers`,
        students: `${BASE_URL}/admin/sendToStudents`,
      };
      const response = await axios.post(urlMap[type], { message: msg }, {
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${BearerToken}` },
      });
      const sent = response.data?.emailsSent ?? "—";
      setResults(r => ({ ...r, [type]: { type: "success", message: `Sent to ${sent} recipient(s) successfully!` } }));
      setMessages(m => ({ ...m, [type]: "" }));
      if (type === "class") setClassName("");
    } catch (err) {
      setResults(r => ({ ...r, [type]: { type: "error", message: err.response?.data?.error || "Failed to send. Please try again." } }));
    } finally {
      setLoading(l => ({ ...l, [type]: false }));
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <span className="text-[10px] text-amber-400 font-extrabold tracking-wider uppercase">Communications</span>
        <h1 className="text-2xl font-extrabold text-white mt-1">Send Broadcasts</h1>
        <p className="text-xs text-zinc-400 mt-1">Send email announcements to classes, teachers, or all students.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-zinc-900 border border-zinc-800 rounded-2xl">
        {TABS.map(t => {
          const isActive = t.key === activeTab;
          const c = colorMap[t.color];
          return (
            <button key={t.key} onClick={() => setActiveTab(t.key)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                isActive ? `${c.active} border` : "text-zinc-500 hover:text-zinc-300 border-transparent hover:bg-zinc-800"
              }`}>
              <i className={t.icon}></i>
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-5">
        {/* Tab Header */}
        <div className="flex items-center gap-3 border-b border-zinc-800 pb-4">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${colors.active} border`}>
            <i className={`${tab.icon} text-sm`}></i>
          </div>
          <div>
            <h2 className="font-bold text-white text-sm">{tab.label}</h2>
            <p className="text-[10px] text-zinc-500">
              {tab.key === "class" && "Send to all students in a specific class"}
              {tab.key === "teachers" && "Send to all registered teachers"}
              {tab.key === "students" && "Send to all registered students"}
            </p>
          </div>
        </div>

        {/* Class name input (only for class tab) */}
        {tab.key === "class" && (
          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
              Class Name
            </label>
            <input type="text" value={className} onChange={e => setClassName(e.target.value)}
              placeholder="e.g. class10, class12"
              className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-violet-500/50 transition-all" />
          </div>
        )}

        {/* Message Textarea */}
        <div>
          <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
            Message
          </label>
          <textarea
            value={messages[activeTab]}
            onChange={e => setMessages(m => ({ ...m, [activeTab]: e.target.value }))}
            placeholder={`Type your broadcast message here...`}
            rows={5}
            className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-zinc-600 transition-all resize-none"
          />
          <p className="text-[10px] text-zinc-600 mt-1 text-right">{messages[activeTab].length} characters</p>
        </div>

        {/* Result */}
        {results[activeTab] && (
          <div className={`p-4 rounded-xl text-sm flex items-start gap-3 ${
            results[activeTab].type === "success"
              ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
              : "bg-rose-500/10 border border-rose-500/20 text-rose-400"
          }`}>
            <i className={`fa-solid mt-0.5 ${results[activeTab].type === "success" ? "fa-circle-check" : "fa-circle-exclamation"}`}></i>
            <span className="font-semibold">{results[activeTab].message}</span>
          </div>
        )}

        {/* Send Button */}
        <button onClick={() => handleSend(activeTab)} disabled={loading[activeTab]}
          className={`w-full py-3 rounded-xl text-white font-bold shadow-lg active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer text-sm ${colors.btn}`}>
          {loading[activeTab]
            ? <><i className="fa-solid fa-circle-notch animate-spin"></i> Sending...</>
            : <><i className="fa-solid fa-paper-plane"></i> Send Broadcast</>}
        </button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-4">
        {TABS.map(t => {
          const res = results[t.key];
          const c = colorMap[t.color];
          return (
            <div key={t.key} className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 text-center space-y-1">
              <div className={`w-2 h-2 rounded-full mx-auto ${res?.type === "success" ? c.dot : "bg-zinc-700"}`}></div>
              <p className="text-[11px] font-bold text-zinc-300">{t.label}</p>
              <p className="text-[10px] text-zinc-600">
                {res?.type === "success" ? "✓ Sent" : res?.type === "error" ? "✗ Failed" : "Not sent"}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SendNotifications;
