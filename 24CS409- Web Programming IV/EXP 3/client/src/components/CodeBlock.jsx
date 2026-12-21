import { useState } from "react";
import { Check, Copy, Code2 } from "lucide-react";

export default function CodeBlock({ code = "", language = "javascript" }) {
  const [copied, setCopied] = useState(false);
  if (!code || !code.trim()) return null;

  const copy = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0F172A] text-slate-100 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3.5 py-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-300 uppercase tracking-wider">
          <Code2 className="h-3.5 w-3.5" /> {language || "code"}
        </span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-700 hover:text-white transition"
        >
          {copied ? <><Check className="h-3 w-3 text-teal-400" /> Copied</> : <><Copy className="h-3 w-3" /> Copy</>}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-xs leading-relaxed font-mono text-slate-200">
        <code>{code}</code>
      </pre>
    </div>
  );
}
