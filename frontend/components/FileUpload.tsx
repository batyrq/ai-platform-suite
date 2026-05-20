"use client";
import { useRef, useState } from "react";

interface FileUploadProps {
  accept?: string;
  onFile: (file: File) => void;
  label?: string;
  description?: string;
}

export default function FileUpload({
  accept,
  onFile,
  label = "Upload File",
  description,
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFile = (file: File) => {
    setFileName(file.name);
    onFile(file);
  };

  return (
    <div
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        if (file) handleFile(file);
      }}
      className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all select-none ${
        isDragging
          ? "border-indigo-500 bg-indigo-900/20"
          : "border-gray-700 hover:border-gray-600 bg-gray-900/50"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />
      <div className="text-4xl mb-3">📁</div>
      <p className="text-gray-300 font-medium">{label}</p>
      {description && <p className="text-gray-500 text-sm mt-1">{description}</p>}
      {fileName ? (
        <div className="mt-3 inline-block bg-indigo-900/40 border border-indigo-700 rounded-lg px-3 py-1">
          <p className="text-indigo-300 text-sm">✓ {fileName}</p>
        </div>
      ) : (
        <p className="text-gray-600 text-xs mt-2">Drag & drop or click to browse</p>
      )}
    </div>
  );
}
