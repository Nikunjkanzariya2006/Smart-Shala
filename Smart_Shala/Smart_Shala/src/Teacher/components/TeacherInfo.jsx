import React, { useState, useEffect } from "react";
import BASE_URL from "../../api";
import { authFetch } from "../../apiHelper";

const TeacherInfo = () => {
  const [teacherData, setTeacherData] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [uploadStatus, setUploadStatus] = useState("");
  const [uploading, setUploading] = useState(false);
  const [apiError, setApiError] = useState(false);

  const fetchTeacherData = async () => {
    try {
      const userId = localStorage.getItem("userId") || "1";
      const response = await authFetch(`/teacher/home?teacherId=${userId}`);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();

      // localStorage update karo fresh data se
      if (data.name) localStorage.setItem("name", data.name);
      if (data.email) localStorage.setItem("email", data.email);

      setTeacherData(data);
      setApiError(false);
    } catch (error) {
      // authFetch already handles 401 (auto-logout) — baki errors ke liye fallback
      if (error.message !== "Session expired. Please login again.") {
        console.error("Error fetching teacher data:", error);
        const localFallback = {
          teacherId: localStorage.getItem("userId") || "",
          name: localStorage.getItem("name") || localStorage.getItem("userName") || "Instructor",
          email: localStorage.getItem("email") || "",
          photo: null,
          classrooms: [],
          subjects: [],
        };
        setApiError(true);
        setTeacherData(localFallback);
      }
    }
  };

  useEffect(() => {
    fetchTeacherData();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setPhotoFile(file);
    setUploadStatus("");
  };

  const handlePhotoUpload = async () => {
    if (!photoFile) {
      setUploadStatus("Please choose an image file first.");
      return;
    }

    setUploading(true);
    setUploadStatus("");
    const formData = new FormData();
    formData.append("photo", photoFile);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BASE_URL}/teacher/uploadPhoto`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (response.status === 401 || response.status === 403) {
        localStorage.clear();
        window.location.href = "/login";
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to upload photo");
      }

      setUploadStatus("Profile image updated successfully!");
      setPhotoFile(null);
      fetchTeacherData();
    } catch (error) {
      console.error("Error uploading photo:", error);
      setUploadStatus("Photo upload failed.");
    } finally {
      setUploading(false);
    }
  };

  // Jab tak data load ho raha hai — loading skeleton
  if (!teacherData) {
    return (
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 animate-pulse flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-zinc-800"></div>
        <div className="space-y-2 flex-1">
          <div className="h-4 bg-zinc-800 rounded w-1/3"></div>
          <div className="h-3 bg-zinc-800 rounded w-1/4"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
      {/* Profile Card details */}
      <div className="flex items-center gap-4">
        <div className="relative">
          {teacherData.photo ? (
            <img
              src={`data:image/jpeg;base64,${teacherData.photo}`}
              alt="Teacher Profile"
              className="w-16 h-16 rounded-full object-cover border-2 border-indigo-500/50 shadow-md"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-indigo-500/10 border-2 border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <i className="fa-solid fa-user-tie text-2xl"></i>
            </div>
          )}
        </div>
        <div>
          <span className="text-[10px] text-indigo-400 font-extrabold tracking-wider uppercase">Instructor Profile</span>
          <h2 className="text-xl font-extrabold text-white mt-0.5">
            {teacherData.name || "Assigned Instructor"}
          </h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400 mt-1">
            <span className="flex items-center gap-1.5">
              <i className="fa-solid fa-hashtag text-[10px] text-zinc-600"></i>
              ID: {teacherData.teacherId || localStorage.getItem("userId")}
            </span>
            <span className="flex items-center gap-1.5">
              <i className="fa-solid fa-envelope text-[10px] text-zinc-600"></i>
              {teacherData.email || "no-email@smartshala.com"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 text-xs">
            {teacherData.classrooms && teacherData.classrooms.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-zinc-500 font-semibold flex-shrink-0">Classes:</span>
                <div className="flex flex-wrap gap-1">
                  {teacherData.classrooms.map((c) => (
                    <span
                      key={c.classId}
                      className="px-2 py-0.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-semibold rounded text-[11px]"
                    >
                      {c.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {teacherData.subjects && teacherData.subjects.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-zinc-500 font-semibold flex-shrink-0">Subjects:</span>
                <div className="flex flex-wrap gap-1">
                  {teacherData.subjects.map((s) => (
                    <span
                      key={s.subCode}
                      className="px-2 py-0.5 bg-violet-500/10 border border-violet-500/20 text-violet-400 font-semibold rounded text-[11px]"
                    >
                      {s.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* API error warning — sirf tab dikhao jab data localStorage se aa raha ho */}
          {apiError && (
            <p className="text-[10px] text-amber-400/70 mt-2 flex items-center gap-1">
              <i className="fa-solid fa-triangle-exclamation text-[9px]"></i>
              Profile data cached from last login
            </p>
          )}
        </div>
      </div>

      {/* Profile Image Editor Panel */}
      <div className="flex items-center gap-3 bg-zinc-950/60 p-3 rounded-xl border border-zinc-800">
        <div className="relative">
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
            id="profile-upload-file"
          />
          <label
            htmlFor="profile-upload-file"
            className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 rounded-lg text-xs font-semibold cursor-pointer transition-all flex items-center gap-1.5"
          >
            <i className="fa-solid fa-camera text-[10px]"></i>
            <span>{photoFile ? "Photo Selected" : "Choose Photo"}</span>
          </label>
        </div>

        {photoFile && (
          <button
            onClick={handlePhotoUpload}
            disabled={uploading}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition disabled:opacity-50 cursor-pointer"
          >
            {uploading ? "Updating..." : "Upload"}
          </button>
        )}

        {uploadStatus && (
          <span className="text-[10px] text-indigo-400 font-semibold px-1">{uploadStatus}</span>
        )}
      </div>
    </div>
  );
};

export default TeacherInfo;
