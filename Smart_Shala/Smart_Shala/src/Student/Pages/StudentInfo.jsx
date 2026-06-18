import React, { useState, useEffect } from "react";
import BASE_URL from "../../api";

const StudentInfo = () => {
  const [studentData, setStudentData] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [uploadStatus, setUploadStatus] = useState("");
  const [uploading, setUploading] = useState(false);
  const [apiError, setApiError] = useState(false);
  const BearerToken = localStorage.getItem("token");

  // localStorage se fallback data — login ke time save hua tha
  const localFallback = {
    enrollmentNo: localStorage.getItem("userId") || "",
    studentId: localStorage.getItem("userId") || "",
    name: localStorage.getItem("name") || localStorage.getItem("userName") || "Student",
    email: localStorage.getItem("email") || "",
    photo: null,
    className: "",
    subjects: [],
  };

  const fetchStudentData = async () => {
    try {
      const userId = localStorage.getItem("userId") || "1";
      const response = await fetch(`${BASE_URL}/student/home?studentId=${userId}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${BearerToken}`,
          "Content-Type": "application/json",
        },
      });

      if (response.status === 401 || response.status === 403) {
        // Token invalid ya expired — localStorage fallback
        setApiError(true);
        setStudentData(localFallback);
        return;
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();

      // localStorage update karo fresh data se
      if (data.name) localStorage.setItem("name", data.name);
      if (data.email) localStorage.setItem("email", data.email);

      setStudentData(data);
      setApiError(false);
    } catch (error) {
      console.error("Error fetching student data:", error);
      // Network error hone par bhi blank mat dikhao — localStorage use karo
      setApiError(true);
      setStudentData(localFallback);
    }
  };

  useEffect(() => {
    fetchStudentData();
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
      const response = await fetch(`${BASE_URL}/student/uploadPhoto`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${BearerToken}`,
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to upload photo");
      }

      setUploadStatus("Profile image updated!");
      setPhotoFile(null);
      fetchStudentData();
    } catch (error) {
      console.error("Error uploading photo:", error);
      setUploadStatus("Photo upload failed.");
    } finally {
      setUploading(false);
    }
  };

  // Data load hone tak skeleton
  if (!studentData) {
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
          {studentData.photo ? (
            <img
              src={`data:image/jpeg;base64,${studentData.photo}`}
              alt="Student Profile"
              className="w-16 h-16 rounded-full object-cover border-2 border-cyan-500/50 shadow-md"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-cyan-500/10 border-2 border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <i className="fa-solid fa-user-graduate text-2xl"></i>
            </div>
          )}
        </div>
        <div>
          <span className="text-[10px] text-cyan-400 font-extrabold tracking-wider uppercase">Student Profile</span>
          <h2 className="text-xl font-extrabold text-white mt-0.5">
            {studentData.name || "Enrolled Student"}
          </h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400 mt-1">
            <span className="flex items-center gap-1.5">
              <i className="fa-solid fa-hashtag text-[10px] text-zinc-600"></i>
              Enrollment No: {studentData.enrollmentNo || studentData.studentId || localFallback.enrollmentNo}
            </span>
            <span className="flex items-center gap-1.5">
              <i className="fa-solid fa-envelope text-[10px] text-zinc-600"></i>
              {studentData.email || "no-email@smartshala.com"}
            </span>
            {studentData.className && (
              <span className="flex items-center gap-1.5">
                <i className="fa-solid fa-school text-[10px] text-zinc-600"></i>
                {studentData.className}
              </span>
            )}
          </div>

          {/* API error warning */}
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
            id="student-profile-upload-file"
          />
          <label
            htmlFor="student-profile-upload-file"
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
            className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg text-xs font-bold transition disabled:opacity-50 cursor-pointer"
          >
            {uploading ? "Updating..." : "Upload"}
          </button>
        )}

        {uploadStatus && (
          <span className="text-[10px] text-cyan-400 font-semibold px-1">{uploadStatus}</span>
        )}
      </div>
    </div>
  );
};

export default StudentInfo;
