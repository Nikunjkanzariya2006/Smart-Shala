import { useState, useRef } from "react";
import axios from "axios";
import BASE_URL from "../api";
import * as XLSX from "xlsx";

// ============================================================
// StudentExcelUploader.jsx — REDESIGNED
// Matches SmartShala dark design system
// ============================================================

const ExcelUploader = () => {
  const BearerToken = localStorage.getItem("token");
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [previewData, setPreviewData] = useState([]);
  const [result, setResult] = useState(null); // { type: "success"|"error", message, count }
  const [dragOver, setDragOver] = useState(false);

  const handleFile = (selectedFile) => {
    if (!selectedFile) return;
    if (!selectedFile.name.toLowerCase().endsWith(".xlsx")) {
      setResult({ type: "error", message: "Only .xlsx files are allowed." });
      return;
    }
    setFile(selectedFile);
    setResult(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 });
      setPreviewData(jsonData.slice(0, 6));
    };
    reader.readAsArrayBuffer(selectedFile);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setResult(null);
    const formData = new FormData();
    formData.append("excel", file);
    try {
      const response = await axios.post(
        `${BASE_URL}/admin/register/uploadStudentsExcelSheet`,
        formData,
        {
          headers: { Authorization: `Bearer ${BearerToken}`, "Content-Type": "multipart/form-data" },
          onUploadProgress: (e) => e.total && setProgress(Math.round((e.loaded * 100) / e.total)),
        }
      );
      setResult({ type: "success", message: "Students registered successfully!", count: response.data?.count });
      setFile(null);
      setPreviewData([]);
    } catch (error) {
      setResult({ type: "error", message: error.response?.data?.message || error.response?.data?.error || "Upload failed. Please try again." });
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <span className="text-[10px] text-violet-400 font-extrabold tracking-wider uppercase">Bulk Registration</span>
        <h1 className="text-2xl font-extrabold text-white mt-1">Upload Student Excel</h1>
        <p className="text-xs text-zinc-400 mt-1">Import multiple students at once using a .xlsx spreadsheet.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload Zone */}
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-5">
          <h3 className="text-sm font-bold text-zinc-300 flex items-center gap-2">
            <i className="fa-solid fa-file-excel text-emerald-400"></i> Select File
          </h3>

          {/* Drag & Drop Zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${
              dragOver ? "border-violet-500 bg-violet-500/5" : "border-zinc-700 hover:border-zinc-500 hover:bg-zinc-800/40"
            }`}
          >
            <input ref={fileInputRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={(e) => handleFile(e.target.files[0])} />
            {file ? (
              <div className="space-y-2">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto">
                  <i className="fa-solid fa-file-excel text-emerald-400 text-xl"></i>
                </div>
                <p className="text-sm font-bold text-white truncate">{file.name}</p>
                <p className="text-[11px] text-zinc-500">{(file.size / 1024).toFixed(1)} KB</p>
                <button onClick={(e) => { e.stopPropagation(); setFile(null); setPreviewData([]); }}
                  className="text-[10px] text-rose-400 hover:text-rose-300 font-semibold cursor-pointer">
                  Remove file
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center mx-auto">
                  <i className="fa-solid fa-cloud-arrow-up text-zinc-400 text-xl"></i>
                </div>
                <p className="text-sm font-semibold text-zinc-300">Drag & drop or click to browse</p>
                <p className="text-[11px] text-zinc-600">.xlsx files only</p>
              </div>
            )}
          </div>

          {/* Progress */}
          {uploading && (
            <div className="space-y-2">
              <div className="flex justify-between text-[11px] text-zinc-400">
                <span>Uploading...</span><span>{progress}%</span>
              </div>
              <div className="w-full bg-zinc-800 rounded-full h-1.5">
                <div className="bg-violet-500 h-1.5 rounded-full transition-all" style={{ width: `${progress}%` }}></div>
              </div>
            </div>
          )}

          {/* Result Message */}
          {result && (
            <div className={`p-4 rounded-xl text-sm flex items-start gap-3 ${
              result.type === "success" ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
                : "bg-rose-500/10 border border-rose-500/20 text-rose-400"
            }`}>
              <i className={`fa-solid mt-0.5 ${result.type === "success" ? "fa-circle-check" : "fa-circle-exclamation"}`}></i>
              <div>
                <p className="font-semibold">{result.message}</p>
                {result.count && <p className="text-[11px] mt-0.5 opacity-80">{result.count} students registered.</p>}
              </div>
            </div>
          )}

          <button onClick={handleUpload} disabled={!file || uploading}
            className="w-full py-3 rounded-xl text-white font-bold bg-violet-600 hover:bg-violet-700 shadow-lg shadow-violet-500/20 active:scale-[0.98] transition-all disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer text-sm">
            {uploading ? <><i className="fa-solid fa-circle-notch animate-spin"></i> Uploading...</>
              : <><i className="fa-solid fa-cloud-arrow-up"></i> Upload & Register Students</>}
          </button>
        </div>

        {/* Preview + Instructions */}
        <div className="space-y-4">
          {/* Excel Preview */}
          {previewData.length > 0 && (
            <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3">
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                <i className="fa-solid fa-table text-violet-400"></i> Preview (first {previewData.length} rows)
              </h3>
              <div className="overflow-x-auto rounded-xl border border-zinc-800">
                <table className="w-full text-[11px] text-zinc-300">
                  <thead>
                    <tr className="bg-zinc-800">
                      {(previewData[0] || []).map((col, i) => (
                        <th key={i} className="px-3 py-2 text-left font-bold text-zinc-300 whitespace-nowrap">{col || `Col ${i+1}`}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.slice(1).map((row, ri) => (
                      <tr key={ri} className="border-t border-zinc-800 hover:bg-zinc-800/40">
                        {row.map((cell, ci) => (
                          <td key={ci} className="px-3 py-2 whitespace-nowrap text-zinc-400">{cell ?? ""}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Instructions */}
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3">
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
              <i className="fa-solid fa-circle-info text-violet-400"></i> Excel Format Guide
            </h3>
            <p className="text-[11px] text-zinc-500 leading-relaxed">Your .xlsx file must have these columns in order:</p>
            <div className="space-y-1.5">
              {["enrollmentNumber", "name", "email", "age", "gender (M/F)", "address", "class (number)"].map((col, i) => (
                <div key={i} className="flex items-center gap-2 text-[11px]">
                  <span className="w-5 h-5 rounded bg-violet-500/10 border border-violet-500/20 text-violet-400 text-[9px] font-bold flex items-center justify-center flex-shrink-0">{i+1}</span>
                  <span className="text-zinc-400 font-mono">{col}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExcelUploader;
