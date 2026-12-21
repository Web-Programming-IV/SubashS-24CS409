import { Bookmark, Eye, Pencil, Trash2, Lightbulb, FileText, GitBranch, StickyNote, ArrowUpRight } from "lucide-react";
import { plainSnippet } from "./RichEditor";

export const CATEGORY_META = {
  Solution: {
    icon: Lightbulb,
    badge: "bg-teal-50 text-teal-700 border-teal-200/80 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800",
    iconBg: "bg-teal-500/10 text-teal-600 dark:text-teal-400",
  },
  Report: {
    icon: FileText,
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800",
    iconBg: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
  },
  Decision: {
    icon: GitBranch,
    badge: "bg-purple-50 text-purple-700 border-purple-200/80 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800",
    iconBg: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  },
  Note: {
    icon: StickyNote,
    badge: "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
    iconBg: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
};

export function Avatar({ name = "?", size = "sm" }) {
  const initials = name
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const sz = size === "lg" ? "h-10 w-10 text-sm" : size === "md" ? "h-8 w-8 text-xs" : "h-6 w-6 text-[10px]";
  return (
    <span className={`inline-flex ${sz} shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] font-bold text-white shadow-sm`}>
      {initials}
    </span>
  );
}

export default function EntryCard({
  entry,
  currentUser,
  view = "grid",
  onView,
  onEdit,
  onDelete,
  onBookmark,
  onTagClick,
}) {
  const meta = CATEGORY_META[entry.category] || CATEGORY_META.Note;
  const Icon = meta.icon;
  const isBookmarked = (entry.bookmarks || []).some((id) => String(id) === String(currentUser.id));
  const canManage = String(entry.author?._id || entry.author) === String(currentUser.id) || currentUser.role === "admin";

  if (view === "list") {
    return (
      <div className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-800 transition">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.iconBg}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => onView(entry)}
                className="text-left text-base font-semibold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 truncate"
              >
                {entry.title}
              </button>
              <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${meta.badge}`}>
                {entry.category}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 line-clamp-1">{plainSnippet(entry.content, 160)}</p>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
                <Avatar name={entry.author?.name} size="sm" />
                {entry.author?.name || "Unknown"}
              </span>
              <span>· {new Date(entry.createdAt).toLocaleDateString()}</span>
              <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {entry.views || 0}</span>
              <div className="flex flex-wrap gap-1">
                {(entry.tags || []).map((t) => (
                  <button
                    key={t}
                    onClick={() => onTagClick?.(t)}
                    className="rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600"
                  >
                    #{t}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => onBookmark(entry._id)}
            title="Bookmark"
            className={`rounded-xl p-2 transition ${isBookmarked ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400" : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"}`}
          >
            <Bookmark className={`h-4 w-4 ${isBookmarked ? "fill-current" : ""}`} />
          </button>
          <button
            onClick={() => onView(entry)}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-indigo-600 hover:text-white transition"
          >
            View <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
          {canManage && (
            <>
              <button onClick={() => onEdit(entry)} title="Edit" className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800">
                <Pencil className="h-4 w-4" />
              </button>
              <button onClick={() => onDelete(entry._id)} title="Delete" className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40">
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:shadow-lg hover:shadow-indigo-500/5 hover:-translate-y-0.5 hover:border-indigo-200 dark:hover:border-indigo-800 transition-all">
      <div>
        <div className="flex items-start justify-between gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.badge}`}>
            <Icon className="h-3.5 w-3.5" />
            {entry.category}
          </span>
          <button
            onClick={() => onBookmark(entry._id)}
            title={isBookmarked ? "Remove bookmark" : "Bookmark"}
            className={`rounded-lg p-1.5 transition ${isBookmarked ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400" : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"}`}
          >
            <Bookmark className={`h-4 w-4 ${isBookmarked ? "fill-current" : ""}`} />
          </button>
        </div>

        <h3
          onClick={() => onView(entry)}
          className="mt-3.5 cursor-pointer text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 line-clamp-2 transition"
        >
          {entry.title}
        </h3>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 line-clamp-3 leading-relaxed">
          {plainSnippet(entry.content, 140)}
        </p>

        {entry.tags?.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {entry.tags.map((t) => (
              <button
                key={t}
                onClick={() => onTagClick?.(t)}
                className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950 dark:hover:text-indigo-300 transition"
              >
                #{t}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3.5">
        <div className="flex items-center gap-2 min-w-0">
          <Avatar name={entry.author?.name} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-slate-700 dark:text-slate-200">{entry.author?.name || "Unknown"}</p>
            <p className="text-[11px] text-slate-400">{new Date(entry.createdAt).toLocaleDateString()}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {canManage && (
            <>
              <button onClick={() => onEdit(entry)} title="Edit" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800">
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button onClick={() => onDelete(entry._id)} title="Delete" className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          <button
            onClick={() => onView(entry)}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition"
          >
            Details <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
