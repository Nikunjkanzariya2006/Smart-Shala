import { useState } from "react";
import BASE_URL from "../../api";

// ============================================================
// ScheduleMeetingPage.jsx
// Teacher future time pe meeting reminder schedule kar sakta hai
// API: GET /teacher/schedule?datetime=X&meetingId=X&emails=a,b
// API: GET /teacher/scheduleAllStudents?datetime=X&meetingId=X  (all students)
// Backend expects datetime format: "d MMM h:mm a"  e.g. "4 Jun 11:30 AM"
// IMPORTANT: datetime spaces must be encoded as %20 (not +)
// ============================================================

const ScheduleMeetingPage = () => {
  const BearerToken = localStorage.getItem("token");

  const [meetingId,     setMeetingId]     = useState("");
  const [emails,        setEmails]        = useState("");
  const [schedDateTime, setSchedDateTime] = useState("");
  const [loading,       setLoading]       = useState(false);
  const [loadingAll,    setLoadingAll]    = useState(false);
  const [msg,           setMsg]           = useState({ text: "", type: "" });

  const parseEmailList = (raw) =>
    raw.split(/[\n,]+/).map((e) => e.trim()).filter((e) => e.length > 0);

  const isValidEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

  // Convert "2026-06-11T14:30" → "11 Jun 2:30 PM"
  // Format: "d MMM h:mm a" — NO leading zero on day or hour
  const formatForBackend = (datetimeLocalValue) => {
    const dt = new Date(datetimeLocalValue);
    const day = dt.getDate();
    const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const month = monthNames[dt.getMonth()];
    let hours = dt.getHours();
    const minutes = dt.getMinutes().toString().padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    return `${day} ${month} ${hours}:${minutes} ${ampm}`;
  };

  // Human readable preview
  const formatPreview = (datetimeLocalValue) => {
    if (!datetimeLocalValue) return "";
    const dt = new Date(datetimeLocalValue);
    return dt.toLocaleString("en-IN", {
      weekday: "long", year: "numeric", month: "long",
      day: "numeric", hour: "2-digit", minute: "2-digit",
    });
  };

  const handleSchedule = async () => {
    setMsg({ text: "", type: "" });
    const emailList = parseEmailList(emails);

    if (!meetingId.trim()) {
      setMsg({ text: "Please enter a Meeting ID.", type: "error" });
      return;
    }
    if (!schedDateTime) {
      setMsg({ text: "Please select a schedule date and time.", type: "error" });
      return;
    }
    if (new Date(schedDateTime) <= new Date()) {
      setMsg({ text: "Scheduled time must be in the future.", type: "error" });
      return;
    }
    if (emailList.length === 0) {
      setMsg({ text: "Please enter at least one email address.", type: "error" });
      return;
    }
    const invalid = emailList.filter((e) => !isValidEmail(e));
    if (invalid.length > 0) {
      setMsg({ text: `Invalid email(s): ${invalid.join(", ")}`, type: "error" });
      return;
    }

    const formattedDatetime = formatForBackend(schedDateTime);
    const url =
      `${BASE_URL}/teacher/schedule` +
      `?datetime=${encodeURIComponent(formattedDatetime)}` +
      `&meetingId=${encodeURIComponent(meetingId.trim())}` +
      `&emails=${encodeURIComponent(emailList.join(","))}`;

    setLoading(true);
    try {
      const res = await fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${BearerToken}`,
          "Content-Type": "application/json",
        },
      });

      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || data.message || "Failed to schedule meeting.");
      } else {
        const text = await res.text();
        if (!res.ok) throw new Error(text || "Failed to schedule meeting.");
      }

      setMsg({
        text: `✓ Meeting reminder scheduled for ${formattedDatetime}. ${emailList.length} recipient(s) will be notified automatically.`.trim(),
        type: "success",
        joinLink: `https://meet.jit.si/${meetingId.trim()}?lang=en#config.lobby=false`,
      });
      setMeetingId("");
      setEmails("");
      setSchedDateTime("");
    } catch (err) {
      setMsg({ text: err.message || "Something went wrong. Please try again.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleScheduleAll = async () => {
    setMsg({ text: "", type: "" });

    if (!meetingId.trim()) {
      setMsg({ text: "Please enter a Meeting ID.", type: "error" });
      return;
    }
    if (!schedDateTime) {
      setMsg({ text: "Please select a schedule date and time.", type: "error" });
      return;
    }
    if (new Date(schedDateTime) <= new Date()) {
      setMsg({ text: "Scheduled time must be in the future.", type: "error" });
      return;
    }

    const formattedDatetime = formatForBackend(schedDateTime);
    const url =
      `${BASE_URL}/teacher/scheduleAllStudents` +
      `?datetime=${encodeURIComponent(formattedDatetime)}` +
      `&meetingId=${encodeURIComponent(meetingId.trim())}`;

    setLoadingAll(true);
    try {
      const res = await fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${BearerToken}`,
          "Content-Type": "application/json",
        },
      });

      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || data.message || "Failed to schedule meeting.");
      } else {
        const text = await res.text();
        if (!res.ok) throw new Error(text || "Failed to schedule meeting.");
      }

      setMsg({
        text: `✓ Meeting reminder scheduled for ${formattedDatetime}. All students of your classes will be notified automatically.`,
        type: "success",
        joinLink: `https://meet.jit.si/${meetingId.trim()}?lang=en#config.lobby=false`,
      });
      setMeetingId("");
      setSchedDateTime("");
    } catch (err) {
      setMsg({ text: err.message || "Something went wrong. Please try again.", type: "error" });
    } finally {
      setLoadingAll(false);
    }
  };

  // Min datetime: at least 1 minute ahead
  const minDateTime = new Date(Date.now() + 60000).toISOString().slice(0, 16);

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <span className="text-[10px] text-indigo-400 font-extrabold tracking-wider uppercase">Live Sessions</span>
        <h1 className="text-2xl font-extrabold text-white mt-1">Schedule Meeting</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Set a future date &amp; time — reminder emails will be sent automatically to all recipients.
        </p>
      </div>

      {/* Form Card */}
      <div className="max-w-2xl mx-auto p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-5">

        <div className="flex items-center gap-3 border-b border-zinc-800 pb-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
            <i className="fa-solid fa-calendar-check text-indigo-400"></i>
          </div>
          <div>
            <h2 className="font-bold text-white text-sm">Schedule Reminder</h2>
            <p className="text-[10px] text-zinc-500">Emails auto-sent at the scheduled time</p>
          </div>
        </div>

        {/* Meeting ID */}
        <div>
          <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
            Meeting ID / Room Code <span className="text-rose-400">*</span>
          </label>
          <input
            type="text"
            value={meetingId}
            onChange={(e) => setMeetingId(e.target.value)}
            placeholder="e.g. physics-lab-202  or  https://meet.google.com/xyz"
            className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-indigo-500/50 transition-all"
          />
        </div>

        {/* Date Time */}
        <div>
          <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
            Schedule Date &amp; Time <span className="text-rose-400">*</span>
          </label>
          <input
            type="datetime-local"
            value={schedDateTime}
            onChange={(e) => setSchedDateTime(e.target.value)}
            min={minDateTime}
            className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:outline-none focus:border-indigo-500/50 transition-all"
          />
          {schedDateTime && (
            <p className="text-[11px] text-indigo-400 mt-2 font-semibold">
              <i className="fa-solid fa-clock mr-1.5"></i>
              {formatPreview(schedDateTime)}
            </p>
          )}
          {schedDateTime && (
            <p className="text-[10px] text-zinc-500 mt-1 font-mono">
              Sending as: "{formatForBackend(schedDateTime)}"
            </p>
          )}
        </div>

        {/* Emails */}
        <div>
          <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
            Recipient Emails <span className="text-rose-400">*</span>
          </label>
          <textarea
            value={emails}
            onChange={(e) => setEmails(e.target.value)}
            placeholder={"student1@gmail.com\nstudent2@gmail.com\n\nor separate by commas: a@b.com, c@d.com"}
            rows={5}
            className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-indigo-500/50 transition-all resize-none font-mono"
          />
          <p className="text-[10px] text-zinc-600 mt-1">
            Reminder emails will automatically be sent at the scheduled time.
          </p>
        </div>

        {/* Email preview count */}
        {emails.trim() && (
          <div className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-400">
            <i className="fa-solid fa-users text-indigo-400 mr-2"></i>
            <span className="font-semibold text-indigo-400">
              {parseEmailList(emails).length}
            </span>{" "}
            recipient(s) detected
          </div>
        )}

        {/* Summary preview before submit */}
        {meetingId && schedDateTime && parseEmailList(emails).length > 0 && (
          <div className="p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/10 space-y-1.5">
            <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Scheduling Summary</p>
            <p className="text-xs text-zinc-300">
              <span className="text-zinc-500">Meeting: </span>{meetingId.trim()}
            </p>
            <p className="text-xs text-zinc-300">
              <span className="text-zinc-500">When: </span>{formatPreview(schedDateTime)}
            </p>
            <p className="text-xs text-zinc-300">
              <span className="text-zinc-500">Recipients: </span>{parseEmailList(emails).length} email(s)
            </p>
          </div>
        )}

        {/* Message */}
        {msg.text && (
          <div className={`p-4 rounded-xl text-sm flex flex-col gap-3 ${
            msg.type === "success"
              ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
              : "bg-rose-500/10 border border-rose-500/20 text-rose-400"
          }`}>
            <div className="flex items-start gap-3">
              <i className={`fa-solid mt-0.5 ${msg.type === "success" ? "fa-circle-check" : "fa-circle-exclamation"}`}></i>
              <span>{msg.text}</span>
            </div>
            {msg.joinLink && (
              <a
                href={msg.joinLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-600 text-white font-bold text-sm transition-all w-full"
              >
                <i className="fa-solid fa-video"></i>
                Join Meeting Now
              </a>
            )}
          </div>
        )}

        {/* Submit — Manual */}
        <button
          onClick={handleSchedule}
          disabled={loading || loadingAll}
          className="w-full py-3.5 rounded-xl text-white font-bold bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-500/20 active:scale-[0.99] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer text-sm"
        >
          {loading ? (
            <><i className="fa-solid fa-circle-notch animate-spin"></i><span>Scheduling...</span></>
          ) : (
            <><i className="fa-solid fa-calendar-check"></i><span>Schedule Meeting Reminder</span></>
          )}
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-zinc-800"></div>
          <span className="text-[10px] text-zinc-600 uppercase font-semibold">or</span>
          <div className="flex-1 h-px bg-zinc-800"></div>
        </div>

        {/* Submit — Schedule for All Students */}
        <button
          onClick={handleScheduleAll}
          disabled={loading || loadingAll}
          className="w-full py-3.5 rounded-xl text-white font-bold bg-amber-600 hover:bg-amber-700 shadow-lg shadow-amber-500/20 active:scale-[0.99] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer text-sm"
        >
          {loadingAll ? (
            <><i className="fa-solid fa-circle-notch animate-spin"></i><span>Scheduling for All Students...</span></>
          ) : (
            <><i className="fa-solid fa-users"></i><span>Schedule for All My Students</span></>
          )}
        </button>
        <p className="text-[10px] text-zinc-600 text-center -mt-3">
          Emails field bharne ki zarurat nahi — apni saari classes ke sabhi students ko automatically bhejega
        </p>

      </div>

      {/* Info Row */}
      <div className="max-w-2xl mx-auto p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800 grid grid-cols-3 gap-4 text-center">
        {[
          { icon: "fa-solid fa-id-card",           color: "text-teal-400",   title: "Meeting ID",     desc: "Room code ya link ID enter karo" },
          { icon: "fa-solid fa-calendar",          color: "text-indigo-400", title: "Pick Date/Time", desc: "Future time select karo" },
          { icon: "fa-solid fa-clock-rotate-left", color: "text-amber-400",  title: "Auto Reminder",  desc: "Email time pe automatic bhejega" },
        ].map((item, i) => (
          <div key={i} className="space-y-1.5">
            <i className={`${item.icon} ${item.color} text-lg`}></i>
            <h4 className="text-xs font-bold text-zinc-300">{item.title}</h4>
            <p className="text-[10px] text-zinc-500 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>

    </div>
  );
};

export default ScheduleMeetingPage;
