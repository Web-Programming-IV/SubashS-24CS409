import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  LayoutDashboard, HelpCircle, Search, Upload, BookOpen, GraduationCap, Briefcase,
  Users, Award, Bookmark, FolderHeart, Bell, BarChart3, UserCircle, Settings, Shield,
  LogOut, ChevronLeft, ChevronRight, Sun, Moon, Menu, X, Sparkles, CheckCircle2,
  Clock, MessageSquare, Flame, TrendingUp, ArrowRight, FlaskConical,
} from "lucide-react";
import { api, connectSocket } from "../api";
import { useAuth } from "../auth";
import { useTheme } from "../theme";
import { STATUS_COLORS } from "../constants";
import Logo from "../components/Logo";
import { Avatar } from "../components/EntryCard";
import AnalyticsView from "../components/AnalyticsView";
import { AskHelpView, BrowseQuestionsView, ContributorHubView, QuestionDetailView } from "../views/QuestionsViews";
import { KnowledgeLibraryView, ProfessionalHelpView, StudentLearningView } from "../views/LibraryViews";
import { AdminView, BookmarksOrContributionsView, CommunityView, ContributorsView, ProfileView } from "../views/CommunityAdminViews";
import MernExperimentsView from "../views/MernExperimentsView";

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good Morning";
  if (h < 17) return "Good Afternoon";
  return "Good Evening";
}

export default function Dashboard() {
  const { user, updateUser, logout } = useAuth();
  const { dark, toggleTheme } = useTheme();

  const [tab, setTab] = useState("overview");
  const [selectedQuestionId, setSelectedQuestionId] = useState(null);
  const [searchFilter, setSearchFilter] = useState({});
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [profileMenu, setProfileMenu] = useState(false);
  const [notifMenu, setNotifMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState("");
  const [recentSearches, setRecentSearches] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ev_recent_searches")) || []; } catch { return []; }
  });

  const [dash, setDash] = useState(null);
  const [entryStats, setEntryStats] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [online, setOnline] = useState(0);
  const [chat, setChat] = useState([]);
  const [text, setText] = useState("");

  const sock = useRef();
  const searchRef = useRef();

  const navItems = useMemo(() => {
    const items = [
      { id: "overview", label: "Dashboard", icon: LayoutDashboard },
      { id: "ask", label: "Ask for Help", icon: HelpCircle },
      { id: "questions", label: "Browse Questions", icon: Search },
      { id: "contribute", label: "Upload Solution", icon: Upload },
      { id: "library", label: "Knowledge Library", icon: BookOpen },
      { id: "student", label: "Student Learning", icon: GraduationCap },
      { id: "professional", label: "Professional Help", icon: Briefcase },
      { id: "community", label: "Community", icon: Users },
      { id: "contributors", label: "Contributors", icon: Award },
      { id: "bookmarks", label: "My Bookmarks", icon: Bookmark },
      { id: "contributions", label: "My Contributions", icon: FolderHeart },
      { id: "notifications", label: "Notifications", icon: Bell },
      { id: "analytics", label: "Analytics", icon: BarChart3 },
      { id: "profile", label: "User Profile", icon: UserCircle },
      { id: "settings", label: "Settings", icon: Settings },
    ];
    if (user.role === "admin") {
      items.push({ id: "admin", label: "Admin Dashboard", icon: Shield });
      items.push({ id: "experiments", label: "MERN Experiments", icon: FlaskConical });
    }
    return items;
  }, [user.role]);

  const loadAll = useCallback(async () => {
    try {
      const [d, s, n] = await Promise.all([
        api("/community/dashboard"),
        api("/entries/stats").catch(() => null),
        api("/community/notifications").catch(() => []),
      ]);
      setDash(d);
      setEntryStats(s);
      setNotifications(Array.isArray(n) ? n : []);
    } catch (e) {
      toast.error(e.message);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const s = connectSocket();
    sock.current = s;
    s.on("presence", setOnline);
    s.on("chat", (m) => setChat((c) => [...c.slice(-49), m]));
    s.on("question:new", () => loadAll());
    s.on("question:updated", () => loadAll());
    s.on("resource:new", () => loadAll());
    s.on("notification:new", (n) => {
      setNotifications((prev) => [n, ...prev]);
      toast.success(n.message);
    });
    return () => s.disconnect();
  }, [loadAll]);

  const openQuestion = (id) => {
    setSelectedQuestionId(id);
    setTab("question-detail");
  };

  const runSmartSearch = (term) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recentSearches.filter((x) => x !== clean)].slice(0, 6);
    setRecentSearches(next);
    localStorage.setItem("ev_recent_searches", JSON.stringify(next));
    setSearchFilter({ q: clean });
    setSearchOpen(false);
    setTab("questions");
  };

  const markAllRead = async () => {
    try {
      await api("/community/notifications/read-all", { method: "POST" });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {}
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const sendChat = (e) => {
    e.preventDefault();
    if (text.trim()) sock.current.emit("chat", text);
    setText("");
  };

  const counts = dash?.counts || {};
  const statCards = [
    { label: "Total Questions", value: counts.totalQuestions ?? 0, icon: HelpCircle, color: "from-indigo-500 to-purple-500" },
    { label: "Total Solutions", value: counts.totalSolutions ?? 0, icon: CheckCircle2, color: "from-teal-500 to-emerald-500" },
    { label: "Pending Questions", value: counts.pendingQuestions ?? 0, icon: Clock, color: "from-amber-500 to-orange-500" },
    { label: "Solved Questions", value: counts.solvedQuestions ?? 0, icon: Sparkles, color: "from-emerald-500 to-teal-500" },
    { label: "My Questions", value: counts.myQuestions ?? 0, icon: MessageSquare, color: "from-blue-500 to-indigo-500" },
    { label: "My Answers", value: counts.myAnswers ?? 0, icon: Award, color: "from-purple-500 to-pink-500" },
    { label: "Active Contributors", value: counts.activeContributors ?? 0, icon: Users, color: "from-indigo-600 to-blue-600" },
    { label: "Online Now", value: online, icon: TrendingUp, color: "from-teal-600 to-cyan-500" },
  ];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#111827] text-slate-300">
      <div className="flex flex-col min-h-0 flex-1">
        <div className="flex items-center justify-between px-4 py-4 border-b border-slate-800/80">
          <Logo light collapsed={collapsed} />
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          <button onClick={() => setMobileNav(false)} className="lg:hidden rounded-lg p-1 text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-3 flex-1 overflow-y-auto space-y-0.5 px-2.5 pb-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id || (tab === "question-detail" && item.id === "questions");
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  setSearchFilter({});
                  setMobileNav(false);
                  if (item.id === "notifications") markAllRead();
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition ${
                  active
                    ? "bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] text-white shadow-md shadow-indigo-500/20"
                    : "text-slate-400 hover:bg-slate-800/70 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && item.id === "notifications" && unreadCount > 0 && (
                  <span className="ml-auto rounded-full bg-teal-500 px-1.5 py-0.5 text-[10px] font-bold text-white">{unreadCount}</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-800/80 p-3 space-y-2">
        <div className={`flex items-center gap-2.5 rounded-xl bg-slate-800/50 p-2 ${collapsed ? "justify-center" : ""}`}>
          <Avatar name={user.name} size="md" />
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{user.name}</p>
              <span className="inline-block rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-300">
                {user.userType || user.role}
              </span>
            </div>
          )}
        </div>
        <button
          onClick={logout}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 ${collapsed ? "justify-center" : ""}`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Log out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100">
      <aside className={`hidden lg:block shrink-0 transition-all duration-200 ${collapsed ? "w-20" : "w-64"}`}>
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {mobileNav && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileNav(false)} />
          <div className="relative w-64 max-w-[80vw] h-full z-10">{SidebarContent}</div>
        </div>
      )}

      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 sm:px-8 py-3">
          <div className="flex items-center gap-3 flex-1 max-w-xl relative">
            <button onClick={() => setMobileNav(true)} className="lg:hidden rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
              <Menu className="h-5 w-5" />
            </button>
            <form
              onSubmit={(e) => { e.preventDefault(); runSmartSearch(globalQuery); }}
              className="relative flex-1"
            >
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                ref={searchRef}
                value={globalQuery}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Smart Search: questions, tutorials, Python, Excel…"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800 py-2 pl-10 pr-16 text-sm focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none"
              />
              <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 hidden sm:inline-flex rounded border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                ⌘K
              </kbd>
            </form>

            {searchOpen && (
              <div className="absolute left-0 right-0 top-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-xl z-40 space-y-2.5 text-xs">
                {recentSearches.length > 0 && (
                  <div>
                    <p className="font-bold uppercase tracking-wider text-[10px] text-slate-400 mb-1.5">Recent Searches</p>
                    <div className="flex flex-wrap gap-1.5">
                      {recentSearches.map((s) => (
                        <button key={s} onMouseDown={() => runSmartSearch(s)} className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 hover:text-indigo-600">{s}</button>
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <p className="font-bold uppercase tracking-wider text-[10px] text-slate-400 mb-1.5">Popular Topics</p>
                  <div className="flex flex-wrap gap-1.5">
                    {["React.js", "Python", "Website Development", "Microsoft Excel", "College Projects"].map((p) => (
                      <button key={p} onMouseDown={() => runSmartSearch(p)} className="rounded-lg bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1 text-indigo-600 dark:text-indigo-300">{p}</button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button onClick={toggleTheme} className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
              {dark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="relative">
              <button onClick={() => { setNotifMenu(!notifMenu); setProfileMenu(false); markAllRead(); }} className="relative rounded-xl border border-slate-200 dark:border-slate-700 p-2">
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white">{unreadCount}</span>}
              </button>
              {notifMenu && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-xl z-40">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800 text-xs">
                    <span className="font-bold">Notifications</span>
                    <button onClick={() => { setTab("notifications"); setNotifMenu(false); }} className="text-indigo-600 font-semibold">View all</button>
                  </div>
                  <div className="mt-2 max-h-60 overflow-y-auto space-y-1.5 text-xs">
                    {notifications.slice(0, 5).map((n) => (
                      <div key={n._id} className="rounded-xl p-2 hover:bg-slate-50 dark:hover:bg-slate-800">
                        <p>{n.message}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{new Date(n.createdAt).toLocaleString()}</p>
                      </div>
                    ))}
                    {!notifications.length && <p className="py-4 text-center text-slate-400">No notifications yet.</p>}
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button onClick={() => { setProfileMenu(!profileMenu); setNotifMenu(false); }} className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 py-1 pl-1.5 pr-2.5">
                <Avatar name={user.name} size="sm" />
                <span className="hidden sm:inline text-xs font-semibold">{user.name}</span>
              </button>
              {profileMenu && (
                <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 shadow-xl z-40 text-xs">
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                    <p className="font-bold">{user.name}</p>
                    <p className="text-slate-400 truncate">{user.email}</p>
                  </div>
                  <button onClick={() => { setTab("profile"); setProfileMenu(false); }} className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800">
                    <UserCircle className="h-3.5 w-3.5" /> My Profile
                  </button>
                  <button onClick={logout} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40">
                    <LogOut className="h-3.5 w-3.5" /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-8">
          {tab === "overview" && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
              {/* Welcome Hero */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-r from-white via-white to-indigo-50/70 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/30 p-6 shadow-sm">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950 px-3 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                    <Sparkles className="h-3.5 w-3.5" /> Share Knowledge. Solve Problems. Grow Together.
                  </span>
                  <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {greeting()}, {user.name}!
                  </h1>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Don&apos;t know how to do something? Ask EchoVault. Someone who knows can help you.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 shrink-0">
                  <button
                    onClick={() => setTab("ask")}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:opacity-95"
                  >
                    <HelpCircle className="h-4 w-4" /> Ask for Help
                  </button>
                  <button
                    onClick={() => setTab("library")}
                    className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-800 px-5 py-3 text-sm font-semibold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-slate-700"
                  >
                    <BookOpen className="h-4 w-4" /> Share Your Knowledge
                  </button>
                </div>
              </div>

              {/* 8 Statistics Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {statCards.map((c) => {
                  const Icon = c.icon;
                  return (
                    <div key={c.label} className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{c.label}</span>
                        <span className={`flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br ${c.color} text-white`}>
                          <Icon className="h-4 w-4" />
                        </span>
                      </div>
                      <p className="mt-2.5 text-2xl font-extrabold text-slate-900 dark:text-white">{c.value}</p>
                    </div>
                  );
                })}
              </div>

              {/* Recent Questions + Latest Solutions */}
              <div className="grid lg:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold">Recently Uploaded Questions</h2>
                    <button onClick={() => setTab("questions")} className="text-xs font-semibold text-indigo-600">Browse all →</button>
                  </div>
                  {(dash?.recentQuestions || []).map((q) => (
                    <button key={q._id} onClick={() => openQuestion(q._id)} className="block w-full text-left rounded-xl border border-slate-100 dark:border-slate-800 p-3 hover:border-indigo-300 transition">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-indigo-600">{q.category}</span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_COLORS[q.status]}`}>{q.status}</span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white line-clamp-1">{q.title}</p>
                      <p className="mt-1 text-[11px] text-slate-400">Asked by {q.author?.name} · {new Date(q.createdAt).toLocaleDateString()}</p>
                    </button>
                  ))}
                  {!(dash?.recentQuestions || []).length && <p className="text-xs text-slate-400 py-6 text-center">No questions yet. Ask the first question!</p>}
                </div>

                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold">Latest Solutions</h2>
                    <button onClick={() => setTab("contribute")} className="text-xs font-semibold text-indigo-600">Help someone →</button>
                  </div>
                  {(dash?.latestSolutions || []).map((a) => (
                    <button key={a._id} onClick={() => a.question?._id && openQuestion(a.question._id)} className="block w-full text-left rounded-xl border border-slate-100 dark:border-slate-800 p-3 hover:border-teal-300 transition">
                      <p className="text-xs font-semibold text-teal-600">{a.author?.name} answered {a.question?.title || "a question"}</p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{a.explanation}</p>
                    </button>
                  ))}
                  {!(dash?.latestSolutions || []).length && <p className="text-xs text-slate-400 py-6 text-center">No solutions posted yet.</p>}
                </div>
              </div>

              {/* Trending Topics, Recommended Resources, Popular Contributors */}
              <div className="grid lg:grid-cols-3 gap-6">
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
                  <h3 className="flex items-center gap-2 text-sm font-bold"><Flame className="h-4 w-4 text-amber-500" /> Trending Topics</h3>
                  <div className="flex flex-wrap gap-2">
                    {(dash?.trendingTags || []).map((t) => (
                      <button key={t._id} onClick={() => runSmartSearch(t._id)} className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-semibold hover:text-indigo-600">
                        #{t._id} ({t.count})
                      </button>
                    ))}
                    {!(dash?.trendingTags || []).length && <p className="text-xs text-slate-400">Tags appear as questions are posted.</p>}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold">Recommended Resources</h3>
                    <button onClick={() => setTab("library")} className="text-xs font-semibold text-indigo-600">Library</button>
                  </div>
                  {(dash?.recommendedResources || []).map((r) => (
                    <div key={r._id} className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5 text-xs">
                      <p className="font-semibold text-slate-900 dark:text-white">{r.title}</p>
                      <p className="text-[11px] text-slate-400">{r.category} · by {r.author?.name}</p>
                    </div>
                  ))}
                  {!(dash?.recommendedResources || []).length && <p className="text-xs text-slate-400">Share a tutorial to feature it here.</p>}
                </div>

                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold">Popular Contributors</h3>
                    <button onClick={() => setTab("contributors")} className="text-xs font-semibold text-indigo-600">Leaderboard</button>
                  </div>
                  {(dash?.popularContributors || []).map((c) => (
                    <div key={c._id} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <Avatar name={c.name} size="sm" />
                        <div>
                          <p className="font-semibold">{c.name}</p>
                          <p className="text-[10px] text-slate-400">{c.userType}</p>
                        </div>
                      </div>
                      <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 text-[11px] font-bold text-indigo-600">{c.reputation || 0} rep</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {tab === "ask" && <AskHelpView user={user} onCreated={(q) => openQuestion(q._id)} onOpenQuestion={openQuestion} />}
          {tab === "questions" && <BrowseQuestionsView user={user} initialFilter={searchFilter} onOpenQuestion={openQuestion} onAskHelp={() => setTab("ask")} />}
          {tab === "question-detail" && selectedQuestionId && <QuestionDetailView questionId={selectedQuestionId} user={user} onBack={() => setTab("questions")} />}
          {tab === "contribute" && <ContributorHubView user={user} onOpenQuestion={openQuestion} />}
          {tab === "library" && <KnowledgeLibraryView user={user} onUserUpdate={updateUser} />}
          {tab === "student" && <StudentLearningView user={user} onUserUpdate={updateUser} onAskHelp={() => setTab("ask")} />}
          {tab === "professional" && <ProfessionalHelpView user={user} onUserUpdate={updateUser} onAskHelp={() => setTab("ask")} />}
          {tab === "community" && <CommunityView chat={chat} text={text} setText={setText} onSendChat={sendChat} online={online} onOpenQuestion={openQuestion} />}
          {tab === "contributors" && <ContributorsView user={user} onUserUpdate={updateUser} />}
          {tab === "bookmarks" && <BookmarksOrContributionsView mode="bookmarks" onOpenQuestion={openQuestion} />}
          {tab === "contributions" && <BookmarksOrContributionsView mode="contributions" onOpenQuestion={openQuestion} />}
          {tab === "analytics" && <AnalyticsView stats={entryStats} />}
          {tab === "profile" && <ProfileView user={user} onUserUpdate={updateUser} />}
          {tab === "admin" && user.role === "admin" && <AdminView />}
          {tab === "experiments" && user.role === "admin" && <MernExperimentsView onNavigate={(t) => setTab(t)} />}

          {tab === "notifications" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">Notifications</h2>
                <button onClick={markAllRead} className="rounded-xl border px-3.5 py-2 text-xs font-semibold">Mark all read</button>
              </div>
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                {notifications.map((n) => (
                  <div key={n._id} className="flex items-center justify-between p-4 text-sm">
                    <span>{n.message}</span>
                    <span className="text-xs text-slate-400">{new Date(n.createdAt).toLocaleString()}</span>
                  </div>
                ))}
                {!notifications.length && <p className="p-8 text-center text-sm text-slate-400">No notifications yet.</p>}
              </div>
            </div>
          )}

          {tab === "settings" && (
            <div className="max-w-xl space-y-4">
              <h2 className="text-2xl font-bold">Settings</h2>
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">Dark / Light Mode</p>
                    <p className="text-xs text-slate-400">Switch workspace theme</p>
                  </div>
                  <button onClick={toggleTheme} className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold">
                    {dark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
                    {dark ? "Light Mode" : "Dark Mode"}
                  </button>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-4">
                  <div>
                    <p className="font-semibold text-sm">Edit Skills &amp; Bio</p>
                    <p className="text-xs text-slate-400">Update your Knowledge Matching profile</p>
                  </div>
                  <button onClick={() => setTab("profile")} className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
                    Open Profile <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
