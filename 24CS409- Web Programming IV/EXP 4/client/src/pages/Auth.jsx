import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import {
  Mail, Lock, User, Eye, EyeOff, ArrowRight, Loader2,
  CheckCircle2, Sparkles, ShieldCheck, Zap, Layers, AlertCircle,
} from "lucide-react";
import { api } from "../api";
import { useAuth } from "../auth";
import { USER_TYPES } from "../constants";
import Logo from "../components/Logo";

function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: "", color: "bg-slate-200" };
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) && /[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const levels = [
    { label: "Weak", color: "bg-rose-500", text: "text-rose-600" },
    { label: "Fair", color: "bg-amber-500", text: "text-amber-600" },
    { label: "Good", color: "bg-teal-500", text: "text-teal-600" },
    { label: "Strong", color: "bg-indigo-600", text: "text-indigo-600" },
  ];
  return { score: Math.max(1, score), ...levels[Math.min(3, Math.max(0, score - 1))] };
}

function KnowledgeIllustration() {
  return (
    <svg viewBox="0 0 420 280" className="w-full max-w-md mx-auto drop-shadow-xl" fill="none">
      <defs>
        <linearGradient id="nodeGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A5B4FC" />
          <stop offset="100%" stopColor="#14B8A6" />
        </linearGradient>
      </defs>
      {/* Connection lines */}
      <g stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" strokeDasharray="4 4">
        <line x1="90" y1="75" x2="210" y2="140" />
        <line x1="330" y1="65" x2="210" y2="140" />
        <line x1="85" y1="205" x2="210" y2="140" />
        <line x1="325" y1="215" x2="210" y2="140" />
        <line x1="90" y1="75" x2="330" y2="65" />
        <line x1="85" y1="205" x2="325" y2="215" />
      </g>
      {/* Floating cards */}
      <rect x="30" y="42" width="120" height="58" rx="14" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.25)" />
      <circle cx="52" cy="71" r="10" fill="#14B8A6" fillOpacity="0.85" />
      <rect x="70" y="61" width="62" height="7" rx="3.5" fill="rgba(255,255,255,0.85)" />
      <rect x="70" y="74" width="44" height="5" rx="2.5" fill="rgba(255,255,255,0.45)" />

      <rect x="270" y="34" width="124" height="58" rx="14" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.25)" />
      <circle cx="292" cy="63" r="10" fill="#A78BFA" fillOpacity="0.9" />
      <rect x="310" y="53" width="66" height="7" rx="3.5" fill="rgba(255,255,255,0.85)" />
      <rect x="310" y="66" width="48" height="5" rx="2.5" fill="rgba(255,255,255,0.45)" />

      <rect x="26" y="178" width="122" height="58" rx="14" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.25)" />
      <circle cx="48" cy="207" r="10" fill="#818CF8" fillOpacity="0.9" />
      <rect x="66" y="197" width="64" height="7" rx="3.5" fill="rgba(255,255,255,0.85)" />
      <rect x="66" y="210" width="42" height="5" rx="2.5" fill="rgba(255,255,255,0.45)" />

      <rect x="266" y="184" width="126" height="58" rx="14" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.25)" />
      <circle cx="288" cy="213" r="10" fill="#34D399" fillOpacity="0.9" />
      <rect x="306" y="203" width="66" height="7" rx="3.5" fill="rgba(255,255,255,0.85)" />
      <rect x="306" y="216" width="48" height="5" rx="2.5" fill="rgba(255,255,255,0.45)" />

      {/* Center hub */}
      <circle cx="210" cy="140" r="38" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
      <circle cx="210" cy="140" r="24" fill="url(#nodeGrad)" />
      <path d="M202 140l6 6 12-13" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function AuthForm({ mode }) {
  const reg = mode === "register";
  const { login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({
    name: "",
    email: localStorage.getItem("ev_remember_email") || "",
    password: "",
    confirm: "",
    userType: "Student",
  });
  const [remember, setRemember] = useState(Boolean(localStorage.getItem("ev_remember_email")));
  const [terms, setTerms] = useState(false);
  const [errs, setErrs] = useState({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const strength = useMemo(() => getPasswordStrength(f.password), [f.password]);

  const validate = () => {
    const e = {};
    if (reg) {
      if (f.name.trim().length < 2) e.name = "Full name must be at least 2 characters";
      if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = "Enter a valid email address";
      if (f.password.length < 6) e.password = "Password must be at least 6 characters";
      if (f.confirm !== f.password) e.confirm = "Passwords do not match";
      if (!terms) e.terms = "Please accept the Terms & Conditions";
    } else {
      if (!f.email.trim()) e.email = "Please enter your email";
      if (!f.password) e.password = "Please enter your password";
    }
    return e;
  };

  async function submit(ev) {
    ev.preventDefault();
    setMsg("");
    const e = validate();
    setErrs(e);
    if (Object.keys(e).length) return;

    setBusy(true);
    try {
      const res = await api(`/auth/${mode}`, {
        method: "POST",
        body: { name: f.name, email: f.email, password: f.password, userType: f.userType },
      });
      if (!reg) {
        if (remember) localStorage.setItem("ev_remember_email", f.email);
        else localStorage.removeItem("ev_remember_email");
      }
      toast.success(reg ? `Welcome to EchoVault, ${res.user.name}!` : `Welcome back, ${res.user.name}!`);
      login(res);
      nav("/");
    } catch (err) {
      setErrs(err.fields || {});
      const message = err.message === "Failed to fetch" ? "Cannot reach the server. Is the backend running?" : err.message;
      setMsg(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#F8FAFC] dark:bg-slate-950">
      {/* Left Brand / Illustration Panel */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#4F46E5] via-[#6366F1] to-[#8B5CF6] p-12 text-white">
        <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-teal-400/20 blur-3xl" />

        <div className="relative z-10">
          <Logo light />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative z-10 my-auto py-8"
        >
          <KnowledgeIllustration />
          <div className="mt-8 max-w-md">
            <h1 className="text-3xl font-extrabold tracking-tight leading-tight">
              {reg ? "Build Your Team's Collective Memory" : "Welcome Back to EchoVault"}
            </h1>
            <p className="mt-3 text-base text-indigo-100/90 leading-relaxed">
              Your team&apos;s knowledge, all in one place. Capture solutions, technical reports, and architectural decisions effortlessly.
            </p>
            <div className="mt-7 grid grid-cols-1 gap-3 text-sm text-indigo-50">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15">
                  <Zap className="h-4 w-4 text-teal-300" />
                </span>
                Real-time Socket.IO collaboration &amp; live team feed
              </div>
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15">
                  <Layers className="h-4 w-4 text-teal-300" />
                </span>
                Full-text search across Solutions, Reports &amp; Decisions
              </div>
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15">
                  <ShieldCheck className="h-4 w-4 text-teal-300" />
                </span>
                JWT-secured workspace with role-based access
              </div>
            </div>
          </div>
        </motion.div>

        <div className="relative z-10 flex items-center justify-between text-xs text-indigo-100/75">
          <span>EchoVault — Preserve Ideas. Empower Teams.</span>
          <span>MERN Intelligence Hub</span>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, x: reg ? 16 : -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: reg ? -16 : 16 }}
              transition={{ duration: 0.25 }}
              className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-xl shadow-slate-200/50 dark:shadow-none"
            >
              <div className="mb-6">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 px-3 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300 mb-3">
                  <Sparkles className="h-3.5 w-3.5" />
                  {reg ? "Get Started Free" : "Team Workspace"}
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {reg ? "Create your account" : "Sign in to EchoVault"}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {reg ? "The first account created becomes the workspace admin." : "Enter any email and password to access your workspace."}
                </p>
              </div>

              {msg && (
                <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-900 px-3.5 py-3 text-sm text-rose-700 dark:text-rose-300" role="alert">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>{msg}</span>
                </div>
              )}

              <form onSubmit={submit} noValidate className="space-y-4">
                {reg && (
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                        Full Name
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Alex Rivera"
                          value={f.name}
                          onChange={(e) => setF({ ...f, name: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 py-2.5 pl-10 pr-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
                        />
                      </div>
                      {errs.name && <p className="mt-1 text-xs text-rose-600">{errs.name}</p>}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                        User Type
                      </label>
                      <select
                        value={f.userType}
                        onChange={(e) => setF({ ...f, userType: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                      >
                        {USER_TYPES.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      placeholder="you@company.com"
                      value={f.email}
                      onChange={(e) => setF({ ...f, email: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 py-2.5 pl-10 pr-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
                    />
                  </div>
                  {errs.email && <p className="mt-1 text-xs text-rose-600">{errs.email}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type={show ? "text" : "password"}
                      placeholder={reg ? "At least 6 characters" : "Enter your password"}
                      value={f.password}
                      onChange={(e) => setF({ ...f, password: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 py-2.5 pl-10 pr-11 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShow(!show)}
                      aria-label={show ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errs.password && <p className="mt-1 text-xs text-rose-600">{errs.password}</p>}

                  {reg && f.password && (
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-slate-500">Password strength</span>
                        <span className={`font-semibold ${strength.text}`}>{strength.label}</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map((n) => (
                          <div
                            key={n}
                            className={`h-1.5 rounded-full transition-all ${
                              n <= strength.score ? strength.color : "bg-slate-200 dark:bg-slate-700"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {reg && (
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type={show ? "text" : "password"}
                        placeholder="Repeat your password"
                        value={f.confirm}
                        onChange={(e) => setF({ ...f, confirm: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 py-2.5 pl-10 pr-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
                      />
                    </div>
                    {errs.confirm && <p className="mt-1 text-xs text-rose-600">{errs.confirm}</p>}
                  </div>
                )}

                {!reg ? (
                  <div className="flex items-center justify-between pt-1">
                    <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      Remember me
                    </label>
                    <button
                      type="button"
                      onClick={() => setForgotOpen(!forgotOpen)}
                      className="text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                    >
                      Forgot password?
                    </button>
                  </div>
                ) : (
                  <div>
                    <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={terms}
                        onChange={(e) => setTerms(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>
                        I agree to the <span className="font-medium text-indigo-600 dark:text-indigo-400">Terms of Service</span> and{" "}
                        <span className="font-medium text-indigo-600 dark:text-indigo-400">Privacy Policy</span>.
                      </span>
                    </label>
                    {errs.terms && <p className="mt-1 text-xs text-rose-600">{errs.terms}</p>}
                  </div>
                )}

                {forgotOpen && !reg && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50 dark:bg-indigo-950/50 dark:border-indigo-900 p-3 text-xs text-indigo-700 dark:text-indigo-300">
                    Workspace passwordless mode is enabled: you can sign in directly with your email and any password.
                  </div>
                )}

                <button
                  disabled={busy}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:opacity-95 active:scale-[0.99] disabled:opacity-60 transition"
                >
                  {busy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {reg ? "Creating account..." : "Signing in..."}
                    </>
                  ) : (
                    <>
                      {reg ? "Create account" : "Sign in to workspace"}
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
                {reg ? (
                  <>
                    Already have an account?{" "}
                    <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">
                      Sign in
                    </Link>
                  </>
                ) : (
                  <>
                    New to EchoVault?{" "}
                    <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">
                      Create an account
                    </Link>
                  </>
                )}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

export const Login = () => <AuthForm mode="login" />;
export const Register = () => <AuthForm mode="register" />;
