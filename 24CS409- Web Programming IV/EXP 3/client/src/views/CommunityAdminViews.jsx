import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Award, UserPlus, UserCheck, Send, Shield, Trash2, CheckCircle2, XCircle,
  Plus, Bookmark, BookOpen, HelpCircle, Save,
} from "lucide-react";
import { api } from "../api";
import { CATEGORIES, STATUS_COLORS, USER_TYPES } from "../constants";
import { Avatar } from "../components/EntryCard";

export function ContributorsView({ user, onUserUpdate }) {
  const [list, setList] = useState([]);
  const load = useCallback(() => { api("/auth/contributors").then(setList).catch(() => {}); }, []);
  useEffect(() => { load(); }, [load]);

  const followingSet = new Set((user.following || []).map(String));

  async function toggleFollow(id) {
    try {
      const res = await api(`/auth/users/${id}/follow`, { method: "POST" });
      const nextFollowing = res.following
        ? [...(user.following || []), id]
        : (user.following || []).filter((x) => String(x) !== String(id));
      onUserUpdate({ ...user, following: nextFollowing });
      toast.success(res.following ? "Following contributor" : "Unfollowed");
      load();
    } catch (err) { toast.error(err.message); }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Contributor Profiles &amp; Leaderboard</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">Ranked by genuine accepted solutions, helpful answers, and shared resources.</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {list.map((c, idx) => {
          const isMe = String(c._id) === String(user.id);
          const isFollowing = followingSet.has(String(c._id));
          return (
            <div key={c._id} className="flex flex-col justify-between rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={c.name} size="lg" />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">{c.name}</h3>
                        {idx < 3 && <Award className="h-4 w-4 text-amber-500" />}
                      </div>
                      <p className="text-xs text-slate-500">{c.userType}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-2.5 py-1 text-xs font-bold text-indigo-600 dark:text-indigo-300">
                    {c.reputation || 0} rep
                  </span>
                </div>

                {c.bio && <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{c.bio}</p>}
                {c.skills?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {c.skills.slice(0, 5).map((s) => (
                      <span key={s} className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">{s}</span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 space-y-3 border-t border-slate-100 dark:border-slate-800 pt-3">
                <div className="grid grid-cols-3 text-center text-xs">
                  <div><p className="font-bold text-slate-900 dark:text-white">{c.answersCount}</p><p className="text-[11px] text-slate-400">Answers</p></div>
                  <div><p className="font-bold text-teal-600">{c.helpfulCount}</p><p className="text-[11px] text-slate-400">Accepted</p></div>
                  <div><p className="font-bold text-slate-900 dark:text-white">{c.resourcesCount}</p><p className="text-[11px] text-slate-400">Resources</p></div>
                </div>
                {!isMe && (
                  <button
                    onClick={() => toggleFollow(c._id)}
                    className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                      isFollowing
                        ? "border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                        : "bg-indigo-600 text-white hover:bg-indigo-500"
                    }`}
                  >
                    {isFollowing ? <><UserCheck className="h-3.5 w-3.5" /> Following</> : <><UserPlus className="h-3.5 w-3.5" /> Follow</>}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CommunityView({ chat, text, setText, onSendChat, online, onOpenQuestion }) {
  const [questions, setQuestions] = useState([]);
  useEffect(() => { api("/questions?limit=8").then((r) => setQuestions(r.items || [])).catch(() => {}); }, []);

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Community Discussions</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Active questions, peer help, and collaborative problem solving.</p>
        </div>
        {questions.map((q) => (
          <div
            key={q._id}
            onClick={() => onOpenQuestion(q._id)}
            className="cursor-pointer rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm hover:border-indigo-300 transition"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-indigo-600">{q.category}</span>
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_COLORS[q.status]}`}>{q.status}</span>
            </div>
            <h3 className="mt-1.5 font-bold text-slate-900 dark:text-white">{q.title}</h3>
            <p className="mt-1 text-xs text-slate-500 line-clamp-2">{q.description}</p>
            <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
              <span>{q.author?.name} · {q.author?.userType}</span>
              <span>{q.answersCount || 0} answers · {q.views || 0} views</span>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm flex flex-col h-[520px]">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="font-bold text-slate-900 dark:text-white">Live Community Lounge</h3>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-600">
            <span className="h-2 w-2 rounded-full bg-teal-500 animate-pulse" /> {online} online
          </span>
        </div>
        <div className="flex-1 overflow-y-auto py-3 space-y-2 text-xs">
          {chat.map((m, i) => (
            <div key={i} className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2.5">
              <span className="font-bold text-indigo-600 dark:text-indigo-400">{m.name}</span>
              <span className="ml-1.5 text-[10px] text-slate-400">{m.userType}</span>
              <p className="mt-0.5 text-slate-700 dark:text-slate-200">{m.text}</p>
            </div>
          ))}
          {!chat.length && <p className="text-center text-slate-400 py-8">Start a live conversation with online members…</p>}
        </div>
        <form onSubmit={onSendChat} className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message…" className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs" />
          <button className="rounded-xl bg-indigo-600 px-3.5 py-2 text-white"><Send className="h-4 w-4" /></button>
        </form>
      </div>
    </div>
  );
}

export function BookmarksOrContributionsView({ mode, onOpenQuestion }) {
  const [questions, setQuestions] = useState([]);
  const [resources, setResources] = useState([]);
  const flag = mode === "bookmarks" ? "bookmarked=true" : "mine=true";

  useEffect(() => {
    api(`/questions?${flag}`).then((r) => setQuestions(r.items || [])).catch(() => {});
    api(`/resources?${flag}`).then((r) => setResources(r.items || [])).catch(() => {});
  }, [flag]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          {mode === "bookmarks" ? "My Bookmarks" : "My Contributions"}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {mode === "bookmarks" ? "Questions and learning resources you saved for later." : "Questions you asked and resources you shared."}
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-bold"><HelpCircle className="h-4 w-4 text-indigo-500" /> Questions ({questions.length})</h3>
          {questions.map((q) => (
            <button key={q._id} onClick={() => onOpenQuestion(q._id)} className="block w-full text-left rounded-xl border border-slate-200/80 dark:border-slate-800 p-3 hover:border-indigo-400">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{q.title}</p>
              <p className="text-xs text-slate-400 mt-1">{q.category} · {q.status}</p>
            </button>
          ))}
          {!questions.length && <p className="text-xs text-slate-400">No questions here yet.</p>}
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-bold"><BookOpen className="h-4 w-4 text-teal-500" /> Knowledge Resources ({resources.length})</h3>
          {resources.map((r) => (
            <div key={r._id} className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{r.title}</p>
              <p className="text-xs text-slate-400 mt-1">{r.category} · {r.resourceType}</p>
            </div>
          ))}
          {!resources.length && <p className="text-xs text-slate-400">No resources here yet.</p>}
        </div>
      </div>
    </div>
  );
}

export function ProfileView({ user, onUserUpdate }) {
  const [f, setF] = useState({
    name: user.name || "",
    userType: user.userType || "Student",
    skills: (user.skills || []).join(", "),
    experience: user.experience || "",
    bio: user.bio || "",
  });
  const [busy, setBusy] = useState(false);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api("/auth/profile", { method: "PATCH", body: f });
      onUserUpdate(res.user);
      toast.success("Profile updated!");
    } catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">My Profile</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">Your skills power Knowledge Matching so you get relevant questions to solve.</p>
      </div>

      <form onSubmit={save} className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <Avatar name={user.name} size="lg" />
          <div>
            <p className="font-bold text-slate-900 dark:text-white">{user.name}</p>
            <p className="text-xs text-slate-400">{user.email} · {user.reputation || 0} reputation · {(user.completedResources || []).length} tutorials completed</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Full Name</label>
            <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">User Type</label>
            <select value={f.userType} onChange={(e) => setF({ ...f, userType: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm">
              {USER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Skills (comma separated)</label>
          <input placeholder="React, JavaScript, Python, Excel" value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm" />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Experience / Expertise</label>
          <input placeholder="e.g., 3rd Year CS Student or Full-Stack Developer" value={f.experience} onChange={(e) => setF({ ...f, experience: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm" />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Bio</label>
          <textarea rows={3} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm" />
        </div>

        <button disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] px-5 py-2.5 text-sm font-semibold text-white">
          <Save className="h-4 w-4" /> Save Profile
        </button>
      </form>
    </div>
  );
}

export function AdminView() {
  const [data, setData] = useState(null);
  const [newCat, setNewCat] = useState("");
  const [newGroup, setNewGroup] = useState("General");

  const load = useCallback(() => {
    api("/community/admin/overview").then(setData).catch((e) => toast.error(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);

  if (!data) return <div className="py-12 text-center text-sm text-slate-400">Loading Admin Dashboard…</div>;

  async function updateUser(id, patch) {
    try { await api(`/community/admin/users/${id}`, { method: "PATCH", body: patch }); toast.success("Updated user"); load(); }
    catch (e) { toast.error(e.message); }
  }

  async function addCat(e) {
    e.preventDefault();
    if (!newCat.trim()) return;
    try { await api("/community/admin/categories", { method: "POST", body: { name: newCat, group: newGroup } }); setNewCat(""); toast.success("Category added"); load(); }
    catch (err) { toast.error(err.message); }
  }

  async function delCat(id) {
    try { await api(`/community/admin/categories/${id}`, { method: "DELETE" }); load(); }
    catch (err) { toast.error(err.message); }
  }

  async function handleReport(id, status, removeContent = false) {
    try { await api(`/community/admin/reports/${id}`, { method: "PATCH", body: { status, removeContent } }); toast.success("Report updated"); load(); }
    catch (err) { toast.error(err.message); }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <Shield className="h-6 w-6 text-indigo-600" />
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Admin Management Dashboard</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage users, categories, reported content, and platform moderation.</p>
        </div>
      </div>

      {/* Users */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm overflow-x-auto">
        <h3 className="text-base font-bold mb-3">Users ({data.users.length})</h3>
        <table className="w-full text-left text-xs">
          <thead className="text-slate-400 border-b border-slate-100 dark:border-slate-800">
            <tr><th className="py-2">Name</th><th>Email</th><th>Type</th><th>Role</th><th>Status</th><th>Action</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.users.map((u) => (
              <tr key={u._id}>
                <td className="py-2.5 font-semibold">{u.name}</td>
                <td>{u.email}</td>
                <td>{u.userType}</td>
                <td>
                  <select value={u.role} onChange={(e) => updateUser(u._id, { role: e.target.value })} className="rounded-lg border px-2 py-1 bg-slate-50 dark:bg-slate-800">
                    <option value="user">user</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
                <td>{u.isBanned ? <span className="text-rose-600 font-semibold">Suspended</span> : <span className="text-teal-600 font-semibold">Active</span>}</td>
                <td>
                  <button onClick={() => updateUser(u._id, { isBanned: !u.isBanned })} className="rounded-lg border px-2.5 py-1 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800">
                    {u.isBanned ? "Unban" : "Suspend"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Reported Content */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
        <h3 className="text-base font-bold">Reported Content ({data.reports.length})</h3>
        {data.reports.map((r) => (
          <div key={r._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3 text-xs">
            <div>
              <p className="font-semibold">{r.targetType} · Status: <span className="uppercase">{r.status}</span></p>
              <p className="text-slate-500">Reason: {r.reason} (by {r.reporter?.name})</p>
            </div>
            {r.status === "pending" && (
              <div className="flex items-center gap-2">
                <button onClick={() => handleReport(r._id, "resolved", true)} className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white">
                  <Trash2 className="h-3.5 w-3.5" /> Remove Content
                </button>
                <button onClick={() => handleReport(r._id, "dismissed", false)} className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold">
                  <XCircle className="h-3.5 w-3.5" /> Dismiss
                </button>
              </div>
            )}
          </div>
        ))}
        {!data.reports.length && <p className="text-xs text-slate-400">No pending reports.</p>}
      </div>

      {/* Categories */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
        <h3 className="text-base font-bold">Manage Categories ({data.categories.length})</h3>
        <form onSubmit={addCat} className="flex flex-wrap gap-2">
          <input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="New category name" className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs" />
          <input value={newGroup} onChange={(e) => setNewGroup(e.target.value)} placeholder="Group" className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs" />
          <button className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white"><Plus className="h-3.5 w-3.5" /> Add</button>
        </form>
        <div className="flex flex-wrap gap-2">
          {data.categories.map((c) => (
            <span key={c._id} className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-medium">
              {c.name}
              <button onClick={() => delCat(c._id)} className="text-slate-400 hover:text-rose-500">×</button>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
