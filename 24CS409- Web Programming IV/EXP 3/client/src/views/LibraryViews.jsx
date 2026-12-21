import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  BookOpen, Plus, Search, LayoutGrid, List, CheckCircle2, Bookmark, ThumbsUp,
  Eye, X, Loader2, GraduationCap, Briefcase, FileCode2, Sparkles,
} from "lucide-react";
import { api } from "../api";
import { CATEGORIES, DIFFICULTIES, DIFFICULTY_COLORS } from "../constants";
import CodeBlock from "../components/CodeBlock";
import FileUploadBox, { AttachmentPreview } from "../components/FileUploadBox";
import { Avatar } from "../components/EntryCard";

export function KnowledgeLibraryView({ user, onUserUpdate, defaultAudience = "All", title, subtitle }) {
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [resourceType, setResourceType] = useState("");
  const [sort, setSort] = useState("newest");
  const [viewMode, setViewMode] = useState("grid");
  const [modalOpen, setModalOpen] = useState(false);
  const [detail, setDetail] = useState(null);

  const [f, setF] = useState({
    title: "",
    description: "",
    content: "",
    codeSnippet: "",
    codeLanguage: "javascript",
    category: "Website Development",
    difficulty: "Beginner",
    audience: defaultAudience,
    resourceType: "Tutorial",
    tags: "",
  });
  const [attachments, setAttachments] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const p = new URLSearchParams({
      sort,
      ...(defaultAudience !== "All" && { audience: defaultAudience }),
      ...(q && { q }),
      ...(category && { category }),
      ...(difficulty && { difficulty }),
      ...(resourceType && { resourceType }),
    });
    try { setData(await api("/resources?" + p)); } catch (e) { toast.error(e.message); }
  }, [defaultAudience, q, category, difficulty, resourceType, sort]);

  useEffect(() => { load(); }, [load]);

  async function publish(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/resources", { method: "POST", body: { ...f, attachments } });
      toast.success("Knowledge resource published (+10 rep)!");
      setModalOpen(false);
      setAttachments([]);
      setF({ ...f, title: "", description: "", content: "", codeSnippet: "", tags: "" });
      load();
    } catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  }

  async function openDetail(r) {
    setDetail(r);
    try {
      const { views } = await api(`/resources/${r._id}/view`, { method: "POST" });
      setDetail((prev) => (prev && prev._id === r._id ? { ...prev, views } : prev));
    } catch {}
  }

  async function toggleComplete(id) {
    try {
      const res = await api(`/resources/${id}/complete`, { method: "POST" });
      onUserUpdate({ ...user, completedResources: res.completedResources });
      toast.success(res.completed ? "Marked as completed!" : "Removed from completed");
    } catch (err) { toast.error(err.message); }
  }

  async function toggleBookmark(id) {
    try {
      const res = await api(`/resources/${id}/bookmark`, { method: "POST" });
      toast.success(res.bookmarked ? "Saved to bookmarks" : "Removed bookmark");
      load();
    } catch (err) { toast.error(err.message); }
  }

  async function toggleLike(id) {
    try { await api(`/resources/${id}/like`, { method: "POST" }); load(); }
    catch (err) { toast.error(err.message); }
  }

  const completedSet = new Set((user.completedResources || []).map(String));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{title || "Knowledge Library"}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {subtitle || `Explore ${data.total} tutorials, notes, source code, and project guides across 26+ skills.`}
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] px-4 py-2.5 text-sm font-semibold text-white shadow-md"
        >
          <Plus className="h-4 w-4" /> Share Your Knowledge
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search tutorials, PDFs, code…"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 py-2 pl-9 pr-3 text-xs"
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs">
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs">
          <option value="">All Levels</option>
          {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={resourceType} onChange={(e) => setResourceType(e.target.value)} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs">
          <option value="">All Formats</option>
          {["Tutorial", "Notes", "Source Code", "Project Report", "Template", "Guide"].map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs">
          <option value="newest">Newest</option>
          <option value="popular">Most Popular</option>
          <option value="oldest">Oldest</option>
        </select>
        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800">
          <button onClick={() => setViewMode("grid")} className={`rounded-lg p-1.5 ${viewMode === "grid" ? "bg-white dark:bg-slate-900 text-indigo-600 shadow-sm" : "text-slate-400"}`}><LayoutGrid className="h-4 w-4" /></button>
          <button onClick={() => setViewMode("list")} className={`rounded-lg p-1.5 ${viewMode === "list" ? "bg-white dark:bg-slate-900 text-indigo-600 shadow-sm" : "text-slate-400"}`}><List className="h-4 w-4" /></button>
        </div>
      </div>

      {/* Cards */}
      <div className={viewMode === "grid" ? "grid md:grid-cols-2 xl:grid-cols-3 gap-5" : "space-y-3"}>
        {data.items.map((r) => {
          const isDone = completedSet.has(String(r._id));
          const isBookmarked = (r.bookmarks || []).some((id) => String(id) === String(user.id));
          return (
            <div key={r._id} className="flex flex-col justify-between rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:shadow-md transition">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">{r.category}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${DIFFICULTY_COLORS[r.difficulty] || ""}`}>{r.difficulty}</span>
                  </div>
                  <button onClick={() => toggleBookmark(r._id)} className={`rounded-lg p-1.5 ${isBookmarked ? "text-indigo-600 bg-indigo-50 dark:bg-indigo-950" : "text-slate-400"}`}>
                    <Bookmark className={`h-4 w-4 ${isBookmarked ? "fill-current" : ""}`} />
                  </button>
                </div>
                <h3 onClick={() => openDetail(r)} className="mt-3 cursor-pointer text-base font-bold text-slate-900 dark:text-white hover:text-indigo-600">{r.title}</h3>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 line-clamp-2">{r.description}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3 text-xs">
                <div className="flex items-center gap-2">
                  <Avatar name={r.author?.name} size="sm" />
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{r.author?.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => toggleLike(r._id)} className="inline-flex items-center gap-1 text-slate-500 hover:text-indigo-600">
                    <ThumbsUp className="h-3.5 w-3.5" /> {r.likes?.length || 0}
                  </button>
                  <button
                    onClick={() => toggleComplete(r._id)}
                    title="Mark learning progress"
                    className={`rounded-lg p-1 ${isDone ? "text-teal-600 bg-teal-50 dark:bg-teal-950" : "text-slate-400 hover:text-teal-600"}`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                  <button onClick={() => openDetail(r)} className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 font-semibold text-indigo-600 dark:text-indigo-300">Open</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {!data.items.length && (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center text-sm text-slate-400">
          No resources found yet. Click &ldquo;Share Your Knowledge&rdquo; to publish the first guide!
        </div>
      )}

      {/* Upload Resource Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <h3 className="text-lg font-bold">Share Knowledge Resource</h3>
              <button onClick={() => setModalOpen(false)} className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={publish} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <input placeholder="Resource Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm" />
              <textarea rows={2} placeholder="Short summary" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm" />
              <div className="grid sm:grid-cols-4 gap-3">
                <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs">
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select value={f.difficulty} onChange={(e) => setF({ ...f, difficulty: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs">
                  {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <select value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs">
                  {["All", "Student", "Professional"].map((a) => <option key={a} value={a}>For: {a}</option>)}
                </select>
                <select value={f.resourceType} onChange={(e) => setF({ ...f, resourceType: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs">
                  {["Tutorial", "Notes", "Source Code", "Project Report", "Template", "Guide"].map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <textarea rows={4} placeholder="Full tutorial, step-by-step guide, or notes…" value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm" />
              <textarea rows={3} placeholder="Optional source code snippet…" value={f.codeSnippet} onChange={(e) => setF({ ...f, codeSnippet: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-900 text-slate-100 px-3.5 py-2.5 font-mono text-xs" />
              <input placeholder="Tags (comma separated)" value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm" />
              <FileUploadBox attachments={attachments} setAttachments={setAttachments} />
              <button disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] px-5 py-2.5 text-sm font-semibold text-white">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} Publish Resource
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <div>
                <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-2.5 py-0.5 text-xs font-semibold text-indigo-600">{detail.category} · {detail.resourceType}</span>
                <h3 className="mt-2 text-xl font-bold">{detail.title}</h3>
                <p className="text-xs text-slate-400">By {detail.author?.name} · {detail.views || 0} views</p>
              </div>
              <button onClick={() => setDetail(null)} className="rounded-xl p-1.5 text-slate-400"><X className="h-5 w-5" /></button>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <p className="text-sm text-slate-600 dark:text-slate-300">{detail.description}</p>
              {detail.content && <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-100">{detail.content}</p>}
              <CodeBlock code={detail.codeSnippet} language={detail.codeLanguage} />
              <AttachmentPreview attachments={detail.attachments} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function StudentLearningView({ user, onUserUpdate, onAskHelp }) {
  const completedCount = (user.completedResources || []).length;
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#4F46E5] via-[#6366F1] to-[#8B5CF6] p-6 text-white shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <GraduationCap className="h-4 w-4" /> Student Learning Hub
            </span>
            <h2 className="mt-2 text-2xl font-extrabold">Learn Programming, Projects &amp; Study Skills</h2>
            <p className="mt-1 text-sm text-indigo-100">
              Beginner-friendly tutorials, college project ideas, study notes, and interview prep — no prior coding required.
            </p>
          </div>
          <div className="rounded-xl bg-white/15 px-4 py-3 text-center shrink-0">
            <p className="text-2xl font-extrabold">{completedCount}</p>
            <p className="text-[11px] text-indigo-100">Resources Completed</p>
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { icon: FileCode2, title: "Web Dev Starter Path", desc: "HTML, CSS, JavaScript & React step-by-step for college projects." },
          { icon: BookOpen, title: "Study Notes & Reports", desc: "Downloadable PDF notes and project documentation templates." },
          { icon: Sparkles, title: "Stuck on a Project?", desc: "Ask EchoVault and get guided by experienced developers." },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.title} className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
              <Icon className="h-5 w-5 text-indigo-600 mb-2" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{c.title}</h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{c.desc}</p>
            </div>
          );
        })}
      </div>

      <KnowledgeLibraryView
        user={user}
        onUserUpdate={onUserUpdate}
        defaultAudience="Student"
        title="Student Learning Resources"
        subtitle="Tutorials, project guidance, and notes tailored for school and college students."
      />
    </div>
  );
}

export function ProfessionalHelpView({ user, onUserUpdate, onAskHelp }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-r from-slate-900 to-indigo-950 p-6 text-white shadow-lg">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-teal-300">
            <Briefcase className="h-4 w-4" /> Working Professionals
          </span>
          <h2 className="mt-2 text-2xl font-extrabold">Workplace &amp; Technical Help Center</h2>
          <p className="mt-1 text-sm text-slate-300">
            Excel formulas, PowerPoint decks, Word documentation, software troubleshooting, and productivity guides.
          </p>
        </div>
        <button onClick={onAskHelp} className="shrink-0 rounded-xl bg-teal-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-teal-400">
          Request Workplace Help
        </button>
      </div>

      <KnowledgeLibraryView
        user={user}
        onUserUpdate={onUserUpdate}
        defaultAudience="Professional"
        title="Professional Resources & Templates"
        subtitle="Guides for Microsoft Excel, PowerPoint, Word, Office Work, and software troubleshooting."
      />
    </div>
  );
}
