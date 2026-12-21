import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  HelpCircle, Sparkles, Search, CheckCircle2, MessageSquare, ThumbsUp, Bookmark,
  Flag, Send, Code2, ArrowLeft, Eye, Loader2, Bot, Award, Filter,
} from "lucide-react";
import { api } from "../api";
import { CATEGORIES, DIFFICULTIES, DIFFICULTY_COLORS, STATUS_COLORS, USER_TYPES } from "../constants";
import CodeBlock from "../components/CodeBlock";
import FileUploadBox, { AttachmentPreview } from "../components/FileUploadBox";
import { Avatar } from "../components/EntryCard";

export function AskHelpView({ user, onCreated, onOpenQuestion }) {
  const [f, setF] = useState({
    title: "",
    description: "",
    category: "Website Development",
    skillsRequired: "",
    difficulty: "Beginner",
    userType: user.userType || "Student",
    tags: "",
    visibility: "public",
  });
  const [attachments, setAttachments] = useState([]);
  const [related, setRelated] = useState([]);
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(async () => {
      if (f.title.trim().length < 3) { setRelated([]); return; }
      try {
        setRelated(await api(`/questions/related?q=${encodeURIComponent(f.title)}&category=${encodeURIComponent(f.category)}`));
      } catch {}
    }, 350);
    return () => clearTimeout(t);
  }, [f.title, f.category]);

  async function submit(e) {
    e.preventDefault();
    setErrs({});
    setBusy(true);
    try {
      const q = await api("/questions", { method: "POST", body: { ...f, attachments } });
      toast.success("Your help request is live!");
      onCreated(q);
    } catch (err) {
      setErrs(err.fields || {});
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
        <div className="mb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/70 px-3 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
            <HelpCircle className="h-3.5 w-3.5" /> Ask EchoVault
          </span>
          <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">Ask for Help</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Don&apos;t know how to do something? Describe your task or problem and our community will help.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">Question Title</label>
            <input
              placeholder="e.g., I need help creating a college project website"
              value={f.title}
              onChange={(e) => setF({ ...f, title: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
            {errs.title && <p className="mt-1 text-xs text-rose-600">{errs.title}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">Detailed Description</label>
            <textarea
              rows={5}
              placeholder="Explain what you're trying to build or solve, what you've tried, and where you're stuck…"
              value={f.description}
              onChange={(e) => setF({ ...f, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
            {errs.description && <p className="mt-1 text-xs text-rose-600">{errs.description}</p>}
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">Category</label>
              <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 py-2.5 text-sm">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">Difficulty</label>
              <select value={f.difficulty} onChange={(e) => setF({ ...f, difficulty: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 py-2.5 text-sm">
                {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">Your Role</label>
              <select value={f.userType} onChange={(e) => setF({ ...f, userType: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 py-2.5 text-sm">
                {USER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">Technology / Skills Required</label>
              <input
                placeholder="HTML, CSS, JavaScript"
                value={f.skillsRequired}
                onChange={(e) => setF({ ...f, skillsRequired: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">Tags</label>
              <input
                placeholder="college-project, beginner, frontend"
                value={f.tags}
                onChange={(e) => setF({ ...f, tags: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">Attachments (Screenshot or Document)</label>
            <FileUploadBox attachments={attachments} setAttachments={setAttachments} />
          </div>

          <button
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:opacity-95 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Submit Help Request
          </button>
        </form>
      </div>

      {/* Related Questions */}
      <div className="space-y-4">
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white mb-3">
            <Sparkles className="h-4 w-4 text-indigo-500" /> Related Questions
          </div>
          {related.length ? (
            <div className="space-y-2.5">
              {related.map((r) => (
                <button
                  key={r._id}
                  onClick={() => onOpenQuestion(r._id)}
                  className="block w-full text-left rounded-xl border border-slate-200/80 dark:border-slate-800 p-3 hover:border-indigo-300 transition"
                >
                  <p className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-2">{r.title}</p>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                    <span>{r.category}</span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_COLORS[r.status] || ""}`}>{r.status}</span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">Start typing your question title to see similar questions that may already have answers.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function BrowseQuestionsView({ user, onOpenQuestion, onAskHelp, initialFilter = {} }) {
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [q, setQ] = useState(initialFilter.q || "");
  const [category, setCategory] = useState(initialFilter.category || "");
  const [status, setStatus] = useState(initialFilter.status || "");
  const [difficulty, setDifficulty] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    const p = new URLSearchParams({
      page,
      sort,
      ...(q && { q }),
      ...(category && { category }),
      ...(status && { status }),
      ...(difficulty && { difficulty }),
    });
    try { setData(await api("/questions?" + p)); } catch (e) { toast.error(e.message); }
  }, [page, q, category, status, difficulty, sort]);

  useEffect(() => { load(); }, [load]);

  async function toggleBookmark(e, id) {
    e.stopPropagation();
    try {
      const res = await api(`/questions/${id}/bookmark`, { method: "POST" });
      toast.success(res.bookmarked ? "Saved to bookmarks" : "Removed bookmark");
      load();
    } catch (err) { toast.error(err.message); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Browse Questions</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{data.total} community help requests</p>
        </div>
        <button onClick={onAskHelp} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] px-4 py-2.5 text-sm font-semibold text-white shadow-md">
          <HelpCircle className="h-4 w-4" /> Ask for Help
        </button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="Search questions, skills, or tags…"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 py-2 pl-9 pr-3 text-xs focus:outline-none"
          />
        </div>
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs">
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs">
          <option value="">All Statuses</option>
          {["Open", "In Progress", "Answered", "Solved", "Closed"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={difficulty || sort} onChange={(e) => {
          if (["newest", "oldest", "popular"].includes(e.target.value)) setSort(e.target.value);
          else setDifficulty(e.target.value);
          setPage(1);
        }} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs">
          <option value="newest">Newest first</option>
          <option value="popular">Most viewed</option>
          <option value="oldest">Oldest first</option>
          {DIFFICULTIES.map((d) => <option key={d} value={d}>Level: {d}</option>)}
        </select>
      </div>

      <div className="space-y-3">
        {data.items.map((item) => {
          const bookmarked = (item.bookmarks || []).some((id) => String(id) === String(user.id));
          return (
            <div
              key={item._id}
              onClick={() => onOpenQuestion(item._id)}
              className="cursor-pointer rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:shadow-md hover:border-indigo-300 dark:hover:border-indigo-800 transition"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_COLORS[item.status] || ""}`}>{item.status}</span>
                    <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">{item.category}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${DIFFICULTY_COLORS[item.difficulty] || ""}`}>{item.difficulty}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.title}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2">{item.description}</p>
                </div>
                <button
                  onClick={(e) => toggleBookmark(e, item._id)}
                  className={`rounded-xl p-2 ${bookmarked ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-950" : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"}`}
                >
                  <Bookmark className={`h-4 w-4 ${bookmarked ? "fill-current" : ""}`} />
                </button>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-3 text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  <Avatar name={item.author?.name} size="sm" />
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{item.author?.name}</span>
                  <span>· {item.author?.userType || item.userType}</span>
                  <span>· {new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" /> {item.answersCount || 0} answers</span>
                  <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {item.views || 0}</span>
                </div>
              </div>
            </div>
          );
        })}
        {!data.items.length && (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center text-sm text-slate-400">
            No questions match your filters yet.
          </div>
        )}
      </div>

      {data.pages > 1 && (
        <div className="flex items-center justify-between">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-xl border px-4 py-2 text-xs font-semibold disabled:opacity-40">Previous</button>
          <span className="text-xs text-slate-500">Page {data.page} of {data.pages}</span>
          <button disabled={page >= data.pages} onClick={() => setPage(page + 1)} className="rounded-xl border px-4 py-2 text-xs font-semibold disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  );
}

export function QuestionDetailView({ questionId, user, onBack }) {
  const [detail, setDetail] = useState(null);
  const [explanation, setExplanation] = useState("");
  const [codeSnippet, setCodeSnippet] = useState("");
  const [codeLanguage, setCodeLanguage] = useState("javascript");
  const [attachments, setAttachments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setDetail(await api(`/questions/${questionId}`)); }
    catch (e) { toast.error(e.message); }
  }, [questionId]);

  useEffect(() => { load(); }, [load]);

  if (!detail) return <div className="py-12 text-center text-sm text-slate-400">Loading question…</div>;
  const { question, answers, comments } = detail;
  const isOwner = String(question.author?._id) === String(user.id) || user.role === "admin";

  async function submitAnswer(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/questions/${question._id}/answers`, {
        method: "POST",
        body: { explanation, codeSnippet, codeLanguage, attachments },
      });
      toast.success("Solution posted (+5 reputation)!");
      setExplanation("");
      setCodeSnippet("");
      setAttachments([]);
      load();
    } catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  }

  async function generateAIHelper() {
    setBusy(true);
    try {
      const skills = (question.skillsRequired || []).join(", ") || question.category;
      const draft = `AI Study Helper Suggestion for "${question.title}":\n\n1. Break the problem into small steps focusing on ${skills}.\n2. Start with a minimal working prototype and test each piece.\n3. Review the EchoVault Knowledge Library under "${question.category}" for starter templates.`;
      await api(`/questions/${question._id}/answers`, {
        method: "POST",
        body: { explanation: draft, codeSnippet: "", codeLanguage: "text", isAI: true },
      });
      toast.success("AI Study Helper posted a clearly labeled draft!");
      load();
    } catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  }

  async function acceptAnswer(aid) {
    try {
      await api(`/questions/${question._id}/answers/${aid}/accept`, { method: "POST" });
      toast.success("Marked as Accepted Solution!");
      load();
    } catch (err) { toast.error(err.message); }
  }

  async function likeAnswer(aid) {
    try { await api(`/questions/${question._id}/answers/${aid}/like`, { method: "POST" }); load(); }
    catch (err) { toast.error(err.message); }
  }

  async function updateStatus(status) {
    try { await api(`/questions/${question._id}/status`, { method: "PATCH", body: { status } }); toast.success(`Status: ${status}`); load(); }
    catch (err) { toast.error(err.message); }
  }

  async function addComment(e) {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      await api("/community/comments", { method: "POST", body: { targetType: "Question", targetId: question._id, text: commentText } });
      setCommentText("");
      load();
    } catch (err) { toast.error(err.message); }
  }

  async function reportTarget(targetType, targetId) {
    const reason = window.prompt("Why are you reporting this content?");
    if (!reason) return;
    try { await api("/community/reports", { method: "POST", body: { targetType, targetId, reason } }); toast.success("Report submitted to moderators"); }
    catch (err) { toast.error(err.message); }
  }

  return (
    <div className="space-y-6">
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-500">
        <ArrowLeft className="h-4 w-4" /> Back to Questions
      </button>

      {/* Question Card */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${STATUS_COLORS[question.status] || ""}`}>{question.status}</span>
            <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-3 py-0.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300">{question.category}</span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${DIFFICULTY_COLORS[question.difficulty] || ""}`}>{question.difficulty}</span>
          </div>
          <div className="flex items-center gap-2">
            {isOwner && (
              <select
                value={question.status}
                onChange={(e) => updateStatus(e.target.value)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold"
              >
                {["Open", "In Progress", "Answered", "Solved", "Closed"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            )}
            <button onClick={() => reportTarget("Question", question._id)} title="Report" className="rounded-xl p-2 text-slate-400 hover:text-rose-500">
              <Flag className="h-4 w-4" />
            </button>
          </div>
        </div>

        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{question.title}</h1>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-200">{question.description}</p>

        {question.skillsRequired?.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Skills needed:</span>
            {question.skillsRequired.map((s) => (
              <span key={s} className="rounded-lg bg-teal-50 dark:bg-teal-950/60 px-2.5 py-0.5 text-xs font-medium text-teal-700 dark:text-teal-300">{s}</span>
            ))}
          </div>
        )}

        <AttachmentPreview attachments={question.attachments} />

        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Avatar name={question.author?.name} size="sm" />
            <span className="font-semibold text-slate-700 dark:text-slate-200">{question.author?.name}</span>
            <span>· {question.author?.userType}</span>
          </div>
          <span>{question.views} views · {new Date(question.createdAt).toLocaleString()}</span>
        </div>

        {/* Comments */}
        <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Discussion ({comments.length})</p>
          {comments.map((c) => (
            <div key={c._id} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-slate-900 dark:text-white">{c.author?.name}:</span>
              <span>{c.text}</span>
            </div>
          ))}
          <form onSubmit={addComment} className="flex gap-2">
            <input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Add a clarifying comment…"
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs"
            />
            <button className="rounded-xl bg-slate-900 dark:bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white">Comment</button>
          </form>
        </div>
      </div>

      {/* Answers */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Solutions ({answers.length})</h3>
          <button
            type="button"
            onClick={generateAIHelper}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/50 px-3 py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100"
          >
            <Bot className="h-3.5 w-3.5" /> Get AI Study Hint
          </button>
        </div>

        {answers.map((a) => (
          <div
            key={a._id}
            className={`rounded-2xl border p-5 shadow-sm space-y-4 ${
              a.isAccepted
                ? "border-teal-400 bg-teal-50/30 dark:border-teal-700 dark:bg-teal-950/20"
                : "border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Avatar name={a.author?.name} size="md" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{a.author?.name}</span>
                    {a.isAI && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 dark:bg-purple-950 px-2 py-0.5 text-[10px] font-bold text-purple-700 dark:text-purple-300">
                        <Bot className="h-3 w-3" /> AI-Generated Hint
                      </span>
                    )}
                    {a.isAccepted && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 dark:bg-teal-900 px-2.5 py-0.5 text-[11px] font-bold text-teal-700 dark:text-teal-200">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Accepted Solution
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400">{a.author?.userType} · {a.author?.reputation || 0} rep · {new Date(a.createdAt).toLocaleString()}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => likeAnswer(a._id)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <ThumbsUp className="h-3.5 w-3.5 text-indigo-500" /> {a.likes?.length || 0}
                </button>
                {isOwner && !a.isAccepted && (
                  <button
                    onClick={() => acceptAnswer(a._id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-500"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Accept Solution
                  </button>
                )}
              </div>
            </div>

            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-200">{a.explanation}</p>
            <CodeBlock code={a.codeSnippet} language={a.codeLanguage} />
            <AttachmentPreview attachments={a.attachments} />
          </div>
        ))}
      </div>

      {/* Upload Solution Form */}
      <form onSubmit={submitAnswer} className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">Share Your Solution</h3>
        <textarea
          rows={4}
          placeholder="Explain the solution step by step so anyone can follow along…"
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
        />
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Code2 className="h-4 w-4" /> Source Code (Optional)
            </label>
            <select value={codeLanguage} onChange={(e) => setCodeLanguage(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-xs">
              {["html", "css", "javascript", "jsx", "python", "java", "cpp", "sql", "bash"].map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <textarea
            rows={4}
            placeholder="Paste helpful code snippet here…"
            value={codeSnippet}
            onChange={(e) => setCodeSnippet(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-900 text-slate-100 px-3.5 py-2.5 font-mono text-xs focus:outline-none"
          />
        </div>
        <FileUploadBox attachments={attachments} setAttachments={setAttachments} />
        <button disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] px-5 py-2.5 text-sm font-semibold text-white shadow-md">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Award className="h-4 w-4" />}
          Submit Solution
        </button>
      </form>
    </div>
  );
}

export function ContributorHubView({ user, onOpenQuestion }) {
  const [matched, setMatched] = useState([]);
  const [unanswered, setUnanswered] = useState([]);
  const [skillFilter, setSkillFilter] = useState("");

  useEffect(() => {
    api("/questions/matched").then(setMatched).catch(() => {});
  }, []);

  useEffect(() => {
    const p = new URLSearchParams({ unanswered: "true", ...(skillFilter && { skill: skillFilter }) });
    api("/questions?" + p).then((r) => setUnanswered(r.items || [])).catch(() => {});
  }, [skillFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Upload Solution — Knowledge Contributors</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Browse unanswered questions, filter by technology, and earn reputation by helping others.
        </p>
      </div>

      {/* Knowledge Matching */}
      <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-900 bg-gradient-to-r from-indigo-50/70 to-purple-50/60 dark:from-indigo-950/30 dark:to-purple-950/20 p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-sm font-bold text-indigo-900 dark:text-indigo-200">
            <Sparkles className="h-4 w-4 text-indigo-600" /> Knowledge Matching For You
          </div>
          <span className="text-xs text-slate-500">
            {user.skills?.length ? `Based on your skills: ${user.skills.join(", ")}` : "Add skills in your Profile for personalized matches"}
          </span>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {matched.map((q) => (
            <button
              key={q._id}
              onClick={() => onOpenQuestion(q._id)}
              className="text-left rounded-xl border border-white/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm hover:border-indigo-400 transition"
            >
              <span className="text-[11px] font-semibold text-indigo-600">{q.category}</span>
              <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white line-clamp-2">{q.title}</p>
              <p className="mt-2 text-xs text-slate-400">Asked by {q.author?.name}</p>
            </button>
          ))}
          {!matched.length && <p className="text-xs text-slate-500">No open matched questions right now.</p>}
        </div>
      </div>

      {/* Filter by technology */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Filter className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
            placeholder="Filter by technology (e.g., React, Python, Excel)…"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 pl-9 pr-3 text-xs"
          />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {unanswered.map((q) => (
          <div key={q._id} className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">{q.category}</span>
                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_COLORS[q.status]}`}>{q.status}</span>
              </div>
              <h3 className="mt-2.5 text-base font-bold text-slate-900 dark:text-white">{q.title}</h3>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{q.description}</p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3">
              <span className="text-xs text-slate-400">by {q.author?.name}</span>
              <button
                onClick={() => onOpenQuestion(q._id)}
                className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Write Solution
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
