import { useState } from "react";
import { UploadCloud, FileText, Image as ImageIcon, X, Loader2, ExternalLink } from "lucide-react";
import toast from "react-hot-toast";
import { getToken } from "../api";

export function AttachmentPreview({ attachments = [] }) {
  const [previewPdf, setPreviewPdf] = useState(null);
  if (!attachments.length) return null;

  return (
    <div className="space-y-3">
      <div className="grid sm:grid-cols-2 gap-3">
        {attachments.map((att, i) => {
          const isImg = att.mime?.startsWith("image/");
          const isPdf = att.mime === "application/pdf";
          return (
            <div key={i} className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
              {isImg ? (
                <a href={att.url} target="_blank" rel="noreferrer" className="block">
                  <img src={att.url} alt={att.name} className="h-40 w-full object-cover hover:opacity-95 transition" />
                </a>
              ) : (
                <div className="flex items-center justify-between p-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="h-5 w-5 shrink-0 text-indigo-500" />
                    <span className="truncate text-xs font-medium text-slate-700 dark:text-slate-200">{att.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isPdf && (
                      <button
                        type="button"
                        onClick={() => setPreviewPdf(previewPdf === att.url ? null : att.url)}
                        className="rounded-lg bg-indigo-50 dark:bg-indigo-950 px-2 py-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300"
                      >
                        {previewPdf === att.url ? "Hide" : "Preview"}
                      </button>
                    )}
                    <a href={att.url} target="_blank" rel="noreferrer" className="rounded-lg p-1 text-slate-400 hover:text-indigo-600">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {previewPdf && (
        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
          <iframe src={previewPdf} title="PDF Preview" className="h-96 w-full bg-white" />
        </div>
      )}
    </div>
  );
}

export default function FileUploadBox({ attachments = [], setAttachments }) {
  const [uploading, setUploading] = useState(false);

  async function onSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/community/upload", {
        method: "POST",
        headers: { Authorization: "Bearer " + getToken() },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Upload failed");
      setAttachments((prev) => [...prev, data]);
      toast.success(`Uploaded ${data.name}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-2.5">
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 px-4 py-5 text-center hover:border-indigo-400 transition">
        {uploading ? <Loader2 className="h-6 w-6 animate-spin text-indigo-600" /> : <UploadCloud className="h-6 w-6 text-indigo-500" />}
        <span className="mt-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
          {uploading ? "Uploading…" : "Attach screenshot, PDF notes, or document (max 5MB)"}
        </span>
        <span className="text-[11px] text-slate-400">PNG, JPG, WEBP, GIF, PDF, TXT</span>
        <input type="file" className="hidden" onChange={onSelect} accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt" />
      </label>

      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {attachments.map((att, idx) => (
            <div key={idx} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs">
              {att.mime?.startsWith("image/") ? <ImageIcon className="h-3.5 w-3.5 text-teal-500" /> : <FileText className="h-3.5 w-3.5 text-indigo-500" />}
              <span className="max-w-[160px] truncate">{att.name}</span>
              <button type="button" onClick={() => setAttachments(attachments.filter((_, i) => i !== idx))} className="text-slate-400 hover:text-rose-500">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
