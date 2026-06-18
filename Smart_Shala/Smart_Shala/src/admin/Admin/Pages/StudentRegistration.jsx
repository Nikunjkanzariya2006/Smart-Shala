import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BASE_URL from '../../../api';

const StudentRegistration = () => {
  const navigate = useNavigate();
  const BearerToken = localStorage.getItem('token');
  const [formData, setFormData] = useState({
    photo: null,
    name: '',
    age: '',
    enrollmentNumber: '',
    address: '',
    gender: '',
    class: '',
    email: '',
  });
  const [photoPreview, setPhotoPreview] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData({ ...formData, photo: file });
      const reader = new FileReader();
      reader.onloadend = () => setPhotoPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePhoto = () => {
    setFormData({ ...formData, photo: null });
    setPhotoPreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMessage('');
    setErrorMessage('');

    // Validation — photo required
    if (!formData.photo) {
      setErrorMessage('Please select a profile photo before submitting.');
      setSubmitting(false);
      return;
    }

    // Enrollment number must be 7 digits
    const enrollStr = String(formData.enrollmentNumber).trim();
    if (enrollStr.length !== 7 || isNaN(Number(enrollStr))) {
      setErrorMessage('Enrollment number must be exactly 7 digits (e.g. 1000001).');
      setSubmitting(false);
      return;
    }

    // Build FormData — only send fields backend expects, skip null/empty
    const formDataToSend = new FormData();
    formDataToSend.append('photo', formData.photo);
    formDataToSend.append('name', formData.name.trim());
    formDataToSend.append('age', formData.age);
    formDataToSend.append('enrollmentNumber', enrollStr);
    formDataToSend.append('address', formData.address.trim());
    formDataToSend.append('gender', formData.gender);
    formDataToSend.append('class', formData.class);
    formDataToSend.append('email', formData.email.trim());

    try {
      const response = await fetch(`${BASE_URL}/admin/register/student`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${BearerToken}`,
          // Content-Type set mat karo — browser khud multipart boundary set karta hai
        },
        body: formDataToSend,
      });

      // Backend se actual error message nikalo
      let responseData = null;
      try {
        responseData = await response.json();
      } catch (_) {}

      if (!response.ok) {
        const backendMsg =
          responseData?.error ||
          responseData?.message ||
          `Server error (${response.status})`;
        throw new Error(backendMsg);
      }

      setSuccessMessage(
        `Student "${formData.name}" registered successfully! Login credentials have been sent to ${formData.email}.`
      );
      setFormData({
        photo: null,
        name: '',
        age: '',
        enrollmentNumber: '',
        address: '',
        gender: '',
        class: '',
        email: '',
      });
      setPhotoPreview(null);
      setTimeout(() => navigate('/'), 2500);

    } catch (error) {
      setErrorMessage(error.message || 'Registration failed. Please check all fields and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <h1 className="text-2xl font-extrabold text-white">Manual Student Registration</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Register a single student account manually. A random password will be auto-generated and emailed to the student.
        </p>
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

        {/* Photo Upload Card */}
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col items-center justify-center text-center space-y-4">
          <span className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">Profile Photo</span>

          <div className="relative w-36 h-36 rounded-full overflow-hidden bg-zinc-950 border-2 border-dashed border-zinc-800 flex items-center justify-center group">
            {photoPreview ? (
              <>
                <img src={photoPreview} alt="Student Preview" className="w-full h-full object-cover" />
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
            onChange={handlePhotoChange}
            className="hidden"
            id="student-photo-input"
          />
          <label
            htmlFor="student-photo-input"
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 rounded-xl text-xs font-bold border border-zinc-700 cursor-pointer transition"
          >
            {formData.photo ? 'Change Image' : 'Choose File'}
          </label>
          <p className="text-[10px] text-zinc-500">Supported: JPG, PNG, WEBP (Max 2MB)</p>
        </div>

        {/* Form Fields */}
        <div className="md:col-span-2 p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Full Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none"
                placeholder="Amit Sharma"
                required
              />
            </div>

            {/* Age */}
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Age (Years)</label>
              <input
                type="number"
                min="5"
                max="30"
                value={formData.age}
                onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none"
                placeholder="16"
                required
              />
            </div>

            {/* Enrollment Number */}
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Enrollment Number <span className="text-zinc-600 normal-case font-normal">(7 digits)</span>
              </label>
              <input
                type="text"
                value={formData.enrollmentNumber}
                onChange={(e) => setFormData({ ...formData, enrollmentNumber: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none"
                placeholder="e.g. 1000001"
                maxLength={7}
                required
              />
            </div>

            {/* Classroom */}
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Classroom / Grade</label>
              <select
                value={formData.class}
                onChange={(e) => setFormData({ ...formData, class: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:outline-none"
                required
              >
                <option value="">Select Class...</option>
                {[...Array(12)].map((_, i) => (
                  <option key={i + 1} value={i + 1}>Class {i + 1}</option>
                ))}
              </select>
            </div>

            {/* Gender */}
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Gender</label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:outline-none"
                required
              >
                <option value="">Select Gender...</option>
                <option value="M">Male</option>
                <option value="F">Female</option>
              </select>
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Email Address</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none"
                placeholder="student@example.com"
                required
              />
            </div>

            {/* Address */}
            <div className="col-span-full">
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Residential Address</label>
              <textarea
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none"
                placeholder="Street, City, Pin Code"
                rows="2"
                required
              />
            </div>

            {/* Info note — password auto generated */}
            <div className="col-span-full">
              <div className="p-3 rounded-xl bg-indigo-500/5 border border-indigo-500/20 text-indigo-300 text-xs flex items-start gap-2">
                <i className="fa-solid fa-circle-info mt-0.5 flex-shrink-0"></i>
                <span>
                  A secure password will be <strong>auto-generated</strong> and sent directly to the student's email along with their enrollment ID.
                </span>
              </div>
            </div>

          </div>

          <div className="flex justify-end pt-2">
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
                  <span>Register Student</span>
                </>
              )}
            </button>
          </div>
        </div>

      </form>
    </div>
  );
};

export default StudentRegistration;
