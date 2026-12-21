import { useEffect, useRef } from "react";
import { Bold, Italic, Underline, Heading2, List, ListOrdered, Code, Link2 } from "lucide-react";

export function plainSnippet(html = "", max = 140) {
  const txt = String(html).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return txt.length > max ? txt.slice(0, max) + "…" : txt;
}

export function sanitizeHtml(html = "") {
  const doc = new DOMParser().parseFromString(String(html), "text/html");
  doc.querySelectorAll("script,style,iframe,object,embed").forEach((el) => el.remove());
  doc.querySelectorAll("*").forEach((el) => {
    for (const attr of [...el.attributes]) {
      if (attr.name.startsWith("on") || (attr.name === "href" && /^\s*javascript:/i.test(attr.value))) {
        el.removeAttribute(attr.name);
      }
    }
  });
  return doc.body.innerHTML;
}

export default function RichEditor({ value, onChange, placeholder = "Write your solution, report, or decision…" }) {
  const ref = useRef(null);

  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) {
      ref.current.innerHTML = value || "";
    }
  }, [value]);

  const exec = (cmd, arg = null) => {
    ref.current?.focus();
    document.execCommand(cmd, false, arg);
    onChange(ref.current?.innerHTML || "");
  };

  const addLink = () => {
    const url = window.prompt("Enter URL (https://...)");
    if (url) exec("createLink", url);
  };

  const tools = [
    { icon: Bold, label: "Bold", fn: () => exec("bold") },
    { icon: Italic, label: "Italic", fn: () => exec("italic") },
    { icon: Underline, label: "Underline", fn: () => exec("underline") },
    { icon: Heading2, label: "Heading", fn: () => exec("formatBlock", "H2") },
    { icon: List, label: "Bullet List", fn: () => exec("insertUnorderedList") },
    { icon: ListOrdered, label: "Numbered List", fn: () => exec("insertOrderedList") },
    { icon: Code, label: "Code Block", fn: () => exec("formatBlock", "PRE") },
    { icon: Link2, label: "Insert Link", fn: addLink },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10 transition">
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/60 px-2.5 py-1.5">
        {tools.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.label}
              type="button"
              title={t.label}
              onMouseDown={(e) => {
                e.preventDefault();
                t.fn();
              }}
              className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400 transition"
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={(e) => onChange(e.currentTarget.innerHTML)}
        className="prose-entry min-h-[150px] max-h-[280px] overflow-y-auto px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400"
      />
    </div>
  );
}
