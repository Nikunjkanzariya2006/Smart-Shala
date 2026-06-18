import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import BASE_URL from "../../api";

const TeacherRegistrationForm = () => {
  const navigate = useNavigate();
  const BearerToken = localStorage.getItem("token");
  const [formData, setFormData] = useState({
    name: "",
    id: "",
    photo: null,
    address: "",
    gender: "",
    age: "",
    email: "",
    password: "",
  });
  const [photoPreview, setPhotoPreview] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (name === "photo") {
      const file = files[0];
      if (file) {
        setFormData((prev) => ({ ...prev, [name]: file }));
        const reader = new FileReader();
        reader.onloadend = () => {
          setPhotoPreview(reader.result);
        };
        reader.readAsDataURL(file);
      }
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleRemovePhoto = () => {
    setFormData((prev) => ({ ...prev, photo: null }));
    setPhotoPreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMessage("");
    setErrorMessage("");

    const data = new FormData();
    Object.keys(formData).forEach((key) => {
      if (key === "photo" && !formData[key]) return;
      data.append(key, formData[key]);
    });

    try {
      const response = await axios.post(
        `${BASE_URL}/admin/register/teacher`,
        data,
        {
          headers: {
            Authorization: `Bearer ${BearerToken}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );
      setSuccessMessage("Teacher registered successfully in the system database!");
      setFormData({
        name: "",
        id: "",
        photo: null,
        address: "",
        gender: "",
        age: "",
        email: "",
        password: "",
      });
      setPhotoPreview(null);
      setTimeout(() => {
        navigate("/");
      }, 2000);
    } catch (error) {
      console.error("Error registering teacher:", error);
      setErrorMessage(error.response?.data?.message || "Registration failed. Ensure the ID is unique.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <h1 className="text-2xl font-extrabold text-white">Manual Teacher Registration</h1>
        <p className="text-xs text-zinc-400 mt-1">Add a single teacher profile manually. They can then be assigned to class subjects.</p>
      </div>

      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm flex items-center gap-3 animate-fade-in">
          <i className="fa-solid fa-circle-check text-base"></i>
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm flex items-center gap-3 animate-fade-in">
          <i className="fa-solid fa-circle-exclamation text-base"></i>
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Photo Upload Card (Left 1 Col) */}
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col items-center justify-center text-center space-y-4">
          <span className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">Teacher Photo</span>
          
          <div className="relative w-36 h-36 rounded-full overflow-hidden bg-zinc-950 border-2 border-dashed border-zinc-800 flex items-center justify-center group">
            {photoPreview ? (
              <>
                <img src={photoPreview} alt="Teacher Preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-rose-400 transition cursor-pointer"
                >
                  <i className="fa-solid fa-trash-can text-lg"></i>
                </button>
              </>
            ) : (
              <div className="flex flex-col items-center text-zinc-600">
                <i className="fa-solid fa-cloud-arrow-up text-3xl mb-1"></i>
                <span className="text-[10px] uppercase font-bold">Upload</span>
              </div>
            )}
          </div>
          
          <input
            type="file"
            accept="image/*"
            name="photo"
            onChange={handleChange}
            className="hidden"
            id="teacher-photo-input"
            required={!formData.photo}
          />
          
          <label
            htmlFor="teacher-photo-input"
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 rounded-xl text-xs font-bold border border-zinc-700 cursor-pointer transition"
          >
            {formData.photo ? "Change Image" : "Choose File"}
          </label>
          <p className="text-[10px] text-zinc-500">Supported formats: JPG, PNG, WEBP (Max 2MB)</p>
        </div>

        {/* Detailed Registration Form Fields (Right 2 Cols) */}
        <div className="md:col-span-2 p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Teacher Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-650 text-sm focus:outline-none transition-all"
                placeholder="Nikunj Kanzariya"
                required
              />
            </div>

            {/* Teacher ID */}
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Teacher ID (numeric)</label>
              <input
                type="number"
                name="id"
                max={999999}
                value={formData.id}
                onChange={handleChange}
                onInput={(e) => {
                  if (e.target.value.length > 6) {
                    e.target.value = e.target.value.slice(0, 6);
                  }
                }}
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-650 text-sm focus:outline-none transition-all"
                placeholder="6-digit ID (e.g. 100001)"
                required
              />
            </div>

            {/* Age */}
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Age (Years)</label>
              <input
                type="number"
                name="age"
                min="18"
                max="100"
                value={formData.age}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-650 text-sm focus:outline-none transition-all"
                placeholder="35"
                required
              />
            </div>

            {/* Gender Select */}
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Gender</label>
              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-805 text-white text-sm focus:outline-none transition-all"
                required
              >
                <option value="">Select Gender...</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Email Address</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-650 text-sm focus:outline-none transition-all"
                placeholder="teacher@example.com"
                required
                pattern="[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$"
                title="Please enter a valid email address"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Access Password</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-650 text-sm focus:outline-none transition-all"
                placeholder="••••••••"
                required
              />
            </div>

            {/* Address */}
            <div className="col-span-full">
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Residential Address</label>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-650 text-sm focus:outline-none transition-all"
                placeholder="Street details, City, Pin"
                rows="2"
                required
              />
            </div>

          </div>

          <div className="flex justify-end pt-4">
            <button
              type="submit"
              disabled={submitting}
              className="w-full md:w-auto px-8 py-3.5 rounded-xl text-white font-bold gradient-bg hover:opacity-90 shadow-lg shadow-indigo-500/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? (
                <>
                  <i className="fa-solid fa-circle-notch animate-spin"></i>
                  <span>Registering...</span>
                </>
              ) : (
                <>
                  <i className="fa-solid fa-user-plus"></i>
                  <span>Register Teacher</span>
                </>
              )}
            </button>
          </div>
        </div>

      </form>
    </div>
  );
};

export default TeacherRegistrationForm;
