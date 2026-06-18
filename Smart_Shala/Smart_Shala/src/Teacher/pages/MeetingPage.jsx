import { useState } from "react";
import BASE_URL from "../../api";

// ============================================================
// MeetingPage.jsx — Teacher Meeting Management
// Two features:
// 1. Notify Now  → POST /teacher/notifyMeeting (send email immediately)
// 2. Schedule    → POST /teacher/schedule      (send email at future time)
// ============================================================

const MeetingPage = () => {
  const BearerToken = localStorage.getItem("token");

  // ── Notify Now state ──────────────────────────────────────
  const [notifyMeetingId, setNotifyMeetingId] = useState("");
  const [notifyEmails, setNotifyEmails] = useState("");
  const [notifyLoading, setNotifyLoading] = useState(false);
  const [notifyMsg, setNotifyMsg] = useState({ text: "", type: "" });

  // ── Schedule state ────────────────────────────────────────
  const [schedMeetingId, setSchedMeetingId] = useState("");
  const [schedEmails, setSchedEmails] = useState("");
  const [schedDateTime, setSchedDateTime] = useState("");
  const [schedLoading, setSchedLoading] = useState(false);
  const [schedMsg, setSchedMsg] = useState({ text: "", type: "" });

  // ── helpers ───────────────────────────────────────────────
  const parseEmailList = (raw) =>
    raw
      .split(/[\n,]+/)
      .map((e) => e.trim())
      .filter((e) => e.length > 0);

  const isValidEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

  // ── Notify Now handler ────────────────────────────────────
  const handleNotify = async () => {
    const emails = parseEmailList(notifyEmails);
    if (!notifyMeetingId.trim()) {
      setNotifyMsg({ text: "Please enter a Meeting ID.", type: "error" });
      return;
    }
    if (emails.length === 0) {
      setNotifyMsg({ text: "Please enter at least one email.", type: "error" });
      return;
    }
    const invalid = emails.filter((e) => !isValidEmail(e));
    if (invalid.length > 0) {
      setNotifyMsg({ text: `Invalid email(s): ${invalid.join(", ")}`, type: "error" });
      return;
    }

    setNotifyLoading(true);
    setNotifyMsg({ text: "", type: "" });
    try {
      const params = new URLSearchParams({
        meetingId: notifyMeetingId.trim(),
        emails: emails.join(","),
      });
      const res = await fetch(`${BASE_URL}/teacher/notifyMeeting?${params}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${BearerToken}`,
          "Content-Type": "application/json",
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send invites.");
      setNotifyMsg({
        text: `✓ Meeting invites sent to ${emails.length} recipient(s) successfully!`,
        type: "success",
      });
      setNotifyMeetingId("");
      setNotifyEmails("");
    } catch (err) {
      setNotifyMsg({ text: err.message || "Failed to send invites.", type: "error" });
    } finally {
      setNotifyLoading(false);
    }
  };

  // ── Schedule handler ──────────────────────────────────────
  const handleSchedule = async () => {
    const emails = parseEmailList(schedEmails);
    if (!schedMeetingId.trim()) {
      setSchedMsg({ text: "Please enter a Meeting ID.", type: "error" });
      return;
    }
    if (!schedDateTime) {
      setSchedMsg({ text: "Please select a date and time.", type: "error" });
      return;
    }
    if (emails.length === 0) {
      setSchedMsg({ text: "Please enter at least one email.", type: "error" });
      return;
    }
    const invalid = emails.filter((e) => !isValidEmail(e));
    if (invalid.length > 0) {
      setSchedMsg({ text: `Invalid email(s): ${invalid.join(", ")}`, type: "error" });
      return;
    }

    // Convert datetime-local value "2026-06-11T14:30" → "11 Jun 2:30 PM"
    const dt = new Date(schedDateTime);
    const day = dt.getDate();
    const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const month = monthNames[dt.getMonth()];
    let hours = dt.getHours();
    const minutes = dt.getMinutes().toString().padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    const formattedDatetime = `${day} ${month} ${hours}:${minutes} ${ampm}`;

    setSchedLoading(true);
    setSchedMsg({ text: "", type: "" });
    try {
      const params = new URLSearchParams({
        datetime: formattedDatetime,
        meetingId: schedMeetingId.trim(),
        emails: emails.join(","),
      });
      const res = await fetch(`${BASE_URL}/teacher/schedule?${params}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${BearerToken}`,
          "Content-Type": "application/json",
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to schedule meeting.");
      setSchedMsg({
        text: `✓ Meeting reminder scheduled for ${formattedDatetime}. ${emails.length} recipient(s) will be notified.`,
        type: "success",
      });
      setSchedMeetingId("");
      setSchedEmails("");
      setSchedDateTime("");
    } catch (err) {
      setSchedMsg({ text: err.message || "Failed to schedule meeting.", type: "error" });
    } finally {
      setSchedLoading(false);
    }
  };

  // ── UI ────────────────────────────────────────────────────
  const MsgBox = ({ msg }) =>
    msg.text ? (
      <div
        className={`p-4 rounded-xl text-sm flex items-start gap-3 ${
          msg.type === "success"
            ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
            : "bg-rose-500/10 border border-rose-500/20 text-rose-400"
        }`}
      >
        <i
          className={`fa-solid mt-0.5 ${
            msg.type === "success" ? "fa-circle-check" : "fa-circle-exclamation"
          }`}
        ></i>
        <span>{msg.text}</span>
      </div>
    ) : null;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <span className="text-[10px] text-teal-400 font-extrabold tracking-wider uppercase">
          Live Sessions
        </span>
        <h1 className="text-2xl font-extrabold text-white mt-1">Meeting Manager</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Send instant meeting invites or schedule reminders — emails are dispatched automatically.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* ── Card 1: Notify Now ────────────────────────────── */}
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-5">
          <div className="flex items-center gap-3 border-b border-zinc-800 pb-3">
            <div className="w-9 h-9 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center">
              <i className="fa-solid fa-paper-plane text-teal-400 text-sm"></i>
            </div>
            <div>
              <h2 className="font-bold text-white text-sm">Notify Now</h2>
              <p className="text-[10px] text-zinc-500">Send meeting invite email immediately</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Meeting ID / Room Code
              </label>
              <input
                type="text"
                value={notifyMeetingId}
                onChange={(e) => setNotifyMeetingId(e.target.value)}
                placeholder="e.g. math-class-101"
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-teal-500/50 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Recipient Emails
              </label>
              <textarea
                value={notifyEmails}
                onChange={(e) => setNotifyEmails(e.target.value)}
                placeholder={"student1@gmail.com\nstudent2@gmail.com\nor separate by commas"}
                rows={4}
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-teal-500/50 transition-all resize-none"
              />
              <p className="text-[10px] text-zinc-600 mt-1">
                Enter one email per line or separate with commas.
              </p>
            </div>

            <MsgBox msg={notifyMsg} />

            <button
              onClick={handleNotify}
              disabled={notifyLoading}
              className="w-full py-3 rounded-xl text-white font-bold bg-teal-600 hover:bg-teal-700 shadow-lg shadow-teal-500/20 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer text-sm"
            >
              {notifyLoading ? (
                <>
                  <i className="fa-solid fa-circle-notch animate-spin"></i>
                  <span>Sending Invites...</span>
                </>
              ) : (
                <>
                  <i className="fa-solid fa-paper-plane"></i>
                  <span>Send Meeting Invites</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* ── Card 2: Schedule Meeting ──────────────────────── */}
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-5">
          <div className="flex items-center gap-3 border-b border-zinc-800 pb-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
              <i className="fa-solid fa-calendar-check text-indigo-400 text-sm"></i>
            </div>
            <div>
              <h2 className="font-bold text-white text-sm">Schedule Meeting</h2>
              <p className="text-[10px] text-zinc-500">Auto-send reminder at a future date & time</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Meeting ID / Room Code
              </label>
              <input
                type="text"
                value={schedMeetingId}
                onChange={(e) => setSchedMeetingId(e.target.value)}
                placeholder="e.g. physics-lab-202"
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-indigo-500/50 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Schedule Date & Time
              </label>
              <input
                type="datetime-local"
                value={schedDateTime}
                onChange={(e) => setSchedDateTime(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:outline-none focus:border-indigo-500/50 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Recipient Emails
              </label>
              <textarea
                value={schedEmails}
                onChange={(e) => setSchedEmails(e.target.value)}
                placeholder={"student1@gmail.com\nstudent2@gmail.com\nor separate by commas"}
                rows={4}
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-indigo-500/50 transition-all resize-none"
              />
              <p className="text-[10px] text-zinc-600 mt-1">
                Reminder emails will be sent at the scheduled time.
              </p>
            </div>

            <MsgBox msg={schedMsg} />

            <button
              onClick={handleSchedule}
              disabled={schedLoading}
              className="w-full py-3 rounded-xl text-white font-bold bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer text-sm"
            >
              {schedLoading ? (
                <>
                  <i className="fa-solid fa-circle-notch animate-spin"></i>
                  <span>Scheduling...</span>
                </>
              ) : (
                <>
                  <i className="fa-solid fa-calendar-check"></i>
                  <span>Schedule Meeting Reminder</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>

      {/* How it works info box */}
      <div className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800 grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
        {[
          {
            icon: "fa-solid fa-id-card",
            color: "text-teal-400",
            title: "Enter Meeting ID",
            desc: "Use any room code or meeting link ID (e.g. from your video platform).",
          },
          {
            icon: "fa-solid fa-envelope",
            color: "text-indigo-400",
            title: "Add Student Emails",
            desc: "Paste emails — one per line or comma-separated.",
          },
          {
            icon: "fa-solid fa-bolt",
            color: "text-amber-400",
            title: "Instant or Scheduled",
            desc: "Send now for live sessions, or schedule for future reminders.",
          },
        ].map((item, i) => (
          <div key={i} className="space-y-2">
            <i className={`${item.icon} ${item.color} text-xl`}></i>
            <h4 className="text-xs font-bold text-zinc-300">{item.title}</h4>
            <p className="text-[11px] text-zinc-500 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MeetingPage;
