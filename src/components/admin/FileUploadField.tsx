"use client";

import { useState, type ChangeEvent } from "react";
import { Loader2, Upload } from "lucide-react";

interface FileUploadFieldProps {
  label: string;
  kind: "image" | "video" | "document";
  accept: string;
  onUploaded: (url: string, filename: string) => void;
}

export function FileUploadField({
  label,
  kind,
  accept,
  onUploaded,
}: FileUploadFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", kind);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed");
      } else {
        onUploaded(data.file.url, data.file.filename);
      }
    } catch {
      setError("Network error during upload");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-1">
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-purple-500/50 bg-purple-500/5 px-3.5 py-2 text-xs font-medium text-purple-600 dark:text-cyan-300 transition hover:bg-purple-500/15">
        {uploading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Upload className="h-3.5 w-3.5" />
        )}
        <span>{uploading ? "Uploading..." : label}</span>
        <input
          type="file"
          accept={accept}
          onChange={handleFile}
          disabled={uploading}
          className="hidden"
        />
      </label>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
