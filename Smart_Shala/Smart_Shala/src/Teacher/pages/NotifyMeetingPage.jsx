import { useState } from "react";
import BASE_URL from "../../api";

// ============================================================
// NotifyMeetingPage.jsx
// Teacher instantly meeting invite email bhej sakta hai
// API: GET /teacher/notifyMeeting?meetingId=X&emails=a,b,c
// API: GET /teacher/notifyMeetingAllStudents?meetingId=X  (all students)
// ============================================================

const NotifyMeetingPage = () => {
  const BearerToken = localStorage.getItem("token");

  const [meetingId,   setMeetingId]   = useState("");
  const [emails,      setEmails]      = useState("");
  const [loading,     setLoading]     = useState(false);
  const [loadingAll,  setLoadingAll]  = useState(false);
  const [msg,         setMsg]         = useState({ text: "", type: "" });

  const parseEmailList = (raw) =>
    raw.split(/[\n,]+/).map((e) => e.trim()).filter((e) => e.length > 0);

  const isValidEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

  const handleNotify = async () => {
    setMsg({ text: "", type: "" });
    const emailList = parseEmailList(emails);

    if (!meetingId.trim()) {
      setMsg({ text: "Please enter a Meeting ID.", type: "error" });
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

    setLoading(true);
    try {
      const params = new URLSearchParams({
        meetingId: meetingId.trim(),
        emails:    emailList.join(","),
      });
      const res = await fetch(`${BASE_URL}/teacher/notifyMeeting?${params}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${BearerToken}`,
          "Content-Type": "application/json",
        },
      });

      let responseMsg = "";
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || data.message || "Failed to send invites.");
        responseMsg = data.message || data.status || "";
      } else {
        const text = await res.text();
        if (!res.ok) throw new Error(text || "Failed to send invites.");
        responseMsg = text;
      }

      setMsg({
        text: `✓ Meeting invites sent successfully to ${emailList.length} recipient(s)! ${responseMsg}`.trim(),
        type: "success",
        joinLink: `https://meet.jit.si/${meetingId.trim()}?lang=en#config.lobby=false`,
      });
      setMeetingId("");
      setEmails("");
    } catch (err) {
      setMsg({ text: err.message || "Something went wrong. Please try again.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleNotifyAll = async () => {
    setMsg({ text: "", type: "" });

    if (!meetingId.trim()) {
      setMsg({ text: "Please enter a Meeting ID.", type: "error" });
      return;
    }

    setLoadingAll(true);
    try {
      const params = new URLSearchParams({ meetingId: meetingId.trim() });
      const res = await fetch(`${BASE_URL}/teacher/notifyMeetingAllStudents?${params}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${BearerToken}`,
          "Content-Type": "application/json",
        },
      });

      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || data.message || "Failed to send invites.");
      } else {
        const text = await res.text();
        if (!res.ok) throw new Error(text || "Failed to send invites.");
      }

      setMsg({
        text: "✓ Meeting invites sent successfully to all students of your classes!",
        type: "success",
        joinLink: `https://meet.jit.si/${meetingId.trim()}?lang=en#config.lobby=false`,
      });
      setMeetingId("");
    } catch (err) {
      setMsg({ text: err.message || "Something went wrong. Please try again.", type: "error" });
    } finally {
      setLoadingAll(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <span className="text-[10px] text-teal-400 font-extrabold tracking-wider uppercase">Live Sessions</span>
        <h1 className="text-2xl font-extrabold text-white mt-1">Notify Meeting</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Send an instant meeting invite email to students right now.
        </p>
      </div>

      {/* Form Card */}
      <div className="max-w-2xl mx-auto p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-5">

        <div className="flex items-center gap-3 border-b border-zinc-800 pb-4">
          <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center">
            <i className="fa-solid fa-paper-plane text-teal-400"></i>
          </div>
          <div>
            <h2 className="font-bold text-white text-sm">Send Instant Invite</h2>
            <p className="text-[10px] text-zinc-500">Emails will be dispatched immediately</p>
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
            placeholder="e.g. math-class-101  or  https://meet.google.com/xyz"
            className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-teal-500/50 transition-all"
          />
          <p className="text-[10px] text-zinc-600 mt-1">
            Enter your meeting room code or link. This will be included in the invite email.
          </p>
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
            className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-teal-500/50 transition-all resize-none font-mono"
          />
          <p className="text-[10px] text-zinc-600 mt-1">
            One email per line, or comma-separated. All recipients get the same invite.
          </p>
        </div>

        {/* Email preview count */}
        {emails.trim() && (
          <div className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-400">
            <i className="fa-solid fa-users text-teal-400 mr-2"></i>
            <span className="font-semibold text-teal-400">
              {parseEmailList(emails).length}
            </span>{" "}
            recipient(s) detected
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
          onClick={handleNotify}
          disabled={loading || loadingAll}
          className="w-full py-3.5 rounded-xl text-white font-bold bg-teal-600 hover:bg-teal-700 shadow-lg shadow-teal-500/20 active:scale-[0.99] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer text-sm"
        >
          {loading ? (
            <><i className="fa-solid fa-circle-notch animate-spin"></i><span>Sending Invites...</span></>
          ) : (
            <><i className="fa-solid fa-paper-plane"></i><span>Send Meeting Invites Now</span></>
          )}
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-zinc-800"></div>
          <span className="text-[10px] text-zinc-600 uppercase font-semibold">or</span>
          <div className="flex-1 h-px bg-zinc-800"></div>
        </div>

        {/* Submit — Send to All Students */}
        <button
          onClick={handleNotifyAll}
          disabled={loading || loadingAll}
          className="w-full py-3.5 rounded-xl text-white font-bold bg-amber-600 hover:bg-amber-700 shadow-lg shadow-amber-500/20 active:scale-[0.99] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer text-sm"
        >
          {loadingAll ? (
            <><i className="fa-solid fa-circle-notch animate-spin"></i><span>Sending to All Students...</span></>
          ) : (
            <><i className="fa-solid fa-users"></i><span>Send to All My Students</span></>
          )}
        </button>
        <p className="text-[10px] text-zinc-600 text-center -mt-3">
          Emails field bharne ki zarurat nahi — apni saari classes ke sabhi students ko automatically bhejega
        </p>

      </div>

      {/* Info Row */}
      <div className="max-w-2xl mx-auto p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800 grid grid-cols-3 gap-4 text-center">
        {[
          { icon: "fa-solid fa-id-card",   color: "text-teal-400",   title: "Meeting ID",       desc: "Room code ya link ID enter karo" },
          { icon: "fa-solid fa-envelope",  color: "text-indigo-400", title: "Add Emails",       desc: "Students ke emails paste karo" },
          { icon: "fa-solid fa-bolt",      color: "text-amber-400",  title: "Instant Delivery", desc: "Email turant bhej diya jayega" },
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

export default NotifyMeetingPage;
