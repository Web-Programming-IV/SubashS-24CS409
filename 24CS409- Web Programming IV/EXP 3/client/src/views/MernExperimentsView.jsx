import { useState } from "react";
import { FlaskConical, CheckCircle2, Play, ExternalLink, Terminal } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "../api";

const EXPERIMENTS = [
  {
    num: 1,
    title: "Introduction to MERN Stack",
    objective: "Build a complete full-stack web application using MongoDB, Express.js, React.js, and Node.js with clean client/server separation.",
    tech: "MongoDB, Express.js, React 18, Vite, Node.js",
    module: "server.js, models.js, client/src/App.jsx",
    steps: [
      "Start the Express + Node.js API server on port 5000.",
      "Verify MongoDB connection and category seeding.",
      "Open the React + Vite frontend on port 5173.",
    ],
    expected: "Full-stack EchoVault dashboard loads live data from MongoDB via Express APIs.",
    status: "Implemented & Verified",
    targetTab: "overview",
  },
  {
    num: 2,
    title: "Building REST APIs",
    objective: "Implement RESTful endpoints with proper HTTP methods (GET, POST, PUT, PATCH, DELETE) and status codes (200, 201, 400, 401, 403, 404).",
    tech: "Express Router, Mongoose, JSON, HTTP Status Codes",
    module: "auth.js, questions.js, resources.js, community.js",
    steps: [
      "Send GET /api/questions and GET /api/resources.",
      "Submit POST /api/questions to create a help request (201).",
      "Update status or bookmark using PATCH/POST endpoints.",
    ],
    expected: "API returns structured JSON responses with accurate HTTP status codes.",
    status: "Implemented & Verified",
    targetTab: "questions",
    apiTest: "/questions?limit=3",
  },
  {
    num: 3,
    title: "Building Frontend with React",
    objective: "Create reusable React components, routing, responsive SaaS layout, forms, and interactive views.",
    tech: "React.js, React Router v6, Tailwind CSS, Lucide Icons, Framer Motion",
    module: "client/src/pages/Auth.jsx, Dashboard.jsx, views/*.jsx, components/*.jsx",
    steps: [
      "Navigate across Dashboard, Ask for Help, Knowledge Library, and Profiles using the sidebar.",
      "Toggle Dark/Light mode and collapse/expand the sidebar.",
    ],
    expected: "Responsive SaaS UI updates smoothly without page reloads.",
    status: "Implemented & Verified",
    targetTab: "library",
  },
  {
    num: 4,
    title: "JWT Authentication & Role-Based Access",
    objective: "Secure user registration, bcrypt password hashing, JWT token signing/verification, protected routes, and Admin RBAC.",
    tech: "jsonwebtoken, bcryptjs, Express Middleware",
    module: "auth.js, client/src/auth.jsx, client/src/App.jsx",
    steps: [
      "Register or sign in to receive a signed 7-day JWT.",
      "Protected endpoints verify the Bearer token in auth middleware.",
      "Admin-only routes enforce role === 'admin'.",
    ],
    expected: "Unauthorized requests return 401; non-admin access to admin routes returns 403.",
    status: "Implemented & Verified",
    targetTab: "profile",
    apiTest: "/auth/me",
  },
  {
    num: 5,
    title: "Form Validation & Error Handling",
    objective: "Validate inputs on both client and server, show field-level errors, loading spinners, and toast notifications.",
    tech: "React State Validation, Express Error Middleware, React Hot Toast",
    module: "pages/Auth.jsx, views/QuestionsViews.jsx, server.js",
    steps: [
      "Open Ask for Help and submit with an empty or short title.",
      "Observe inline field validation and toast error feedback.",
    ],
    expected: "Invalid submissions are blocked with clear messages; valid ones show loading states.",
    status: "Implemented & Verified",
    targetTab: "ask",
  },
  {
    num: 6,
    title: "Frontend and Backend Integration",
    objective: "Connect React pages to Express APIs using Fetch, persisting and retrieving real MongoDB records.",
    tech: "Fetch API, Vite Proxy, Express JSON API",
    module: "client/src/api.js, views/QuestionsViews.jsx, views/LibraryViews.jsx",
    steps: [
      "Create a question in Ask for Help or share a resource in Knowledge Library.",
      "Refresh the page to confirm data persists in MongoDB.",
    ],
    expected: "UI immediately reflects database changes and retains them across reloads.",
    status: "Implemented & Verified",
    targetTab: "library",
  },
  {
    num: 7,
    title: "Real-Time Web Application using WebSockets",
    objective: "Enable live team chat, online user presence count, and instant notifications using Socket.IO.",
    tech: "Socket.IO Server & Client, JWT Socket Handshake",
    module: "server.js, client/src/pages/Dashboard.jsx, views/CommunityAdminViews.jsx",
    steps: [
      "Open Community Discussions to view the Live Community Lounge.",
      "Send a chat message or open a second tab to see live online count.",
    ],
    expected: "Messages and notifications appear instantaneously across connected clients.",
    status: "Implemented & Verified",
    targetTab: "community",
  },
  {
    num: 8,
    title: "MongoDB Integration with React",
    objective: "Render live MongoDB collections (Users, Questions, Answers, Categories, Resources) in React views.",
    tech: "Mongoose Schemas, Populate, React Hooks",
    module: "models.js, questions.js, community.js, views/*.jsx",
    steps: [
      "Open Contributors to view real user reputation and answer counts.",
      "Open Browse Questions to inspect populated author and category data.",
    ],
    expected: "All cards, tables, and profiles render live documents from MongoDB.",
    status: "Implemented & Verified",
    targetTab: "contributors",
  },
  {
    num: 9,
    title: "Advanced MongoDB Operations",
    objective: "Demonstrate full-text search, multi-filter queries, sorting, pagination, and MongoDB aggregation pipelines.",
    tech: "MongoDB $text Index, $unwind, $group, $sort, Recharts",
    module: "questions.js, entries.js, community.js, components/AnalyticsView.jsx",
    steps: [
      "Open Analytics to view aggregation charts (by category, top tags, 7-day trend).",
      "Use Smart Search (⌘K) and category/difficulty filters in Browse Questions.",
    ],
    expected: "Aggregated counts and filtered search results update accurately from MongoDB.",
    status: "Implemented & Verified",
    targetTab: "analytics",
    apiTest: "/community/dashboard",
  },
  {
    num: 10,
    title: "Cloud Deployment Configuration",
    objective: "Prepare EchoVault for production deployment on Render (Backend), Vercel (Frontend), and MongoDB Atlas (Database).",
    tech: "render.yaml, vercel.json, VITE_API_URL, CORS, Express Static Dist",
    module: "render.yaml, client/vercel.json, .env.example, README.md",
    steps: [
      "Run npm run build in client/ to generate production bundle.",
      "Configure MONGO_URI, JWT_SECRET, and CLIENT_URL on Render; VITE_API_URL on Vercel.",
    ],
    expected: "Production build succeeds and Express serves static assets or connects cross-origin.",
    status: "Configured & Build Tested",
    targetTab: "admin",
    apiTest: "/health",
  },
];

export default function MernExperimentsView({ onNavigate }) {
  const [apiOutput, setApiOutput] = useState(null);

  async function runQuickTest(exp) {
    if (!exp.apiTest) {
      onNavigate(exp.targetTab);
      return;
    }
    try {
      const res = await api(exp.apiTest);
      setApiOutput({ num: exp.num, title: exp.title, endpoint: `/api${exp.apiTest}`, data: res });
      toast.success(`Experiment ${exp.num} API verified!`);
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#111827] via-[#1E1B4B] to-[#312E81] p-6 text-white shadow-lg">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-300">
          <FlaskConical className="h-4 w-4" /> Admin-Only Academic Verification
        </div>
        <h2 className="mt-2 text-2xl font-extrabold">MERN Experiment Demonstration</h2>
        <p className="mt-1 text-sm text-indigo-100">
          All 10 MERN Stack Lab Experiments integrated directly into EchoVault. Click &ldquo;Demonstrate&rdquo; on any card to open or test the live module.
        </p>
      </div>

      {apiOutput && (
        <div className="rounded-2xl border border-teal-300 dark:border-teal-800 bg-slate-900 p-4 text-xs text-slate-100 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-bold text-teal-400">
              <Terminal className="h-4 w-4" /> Live Output — Exp {apiOutput.num}: {apiOutput.endpoint}
            </span>
            <button onClick={() => setApiOutput(null)} className="text-slate-400 hover:text-white">Close</button>
          </div>
          <pre className="max-h-48 overflow-auto font-mono text-[11px] text-slate-300">
            {JSON.stringify(apiOutput.data, null, 2)}
          </pre>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-5">
        {EXPERIMENTS.map((exp) => (
          <div key={exp.num} className="flex flex-col justify-between rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-lg bg-indigo-50 dark:bg-indigo-950 px-2.5 py-1 text-xs font-extrabold text-indigo-600 dark:text-indigo-300">
                  Experiment {exp.num}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 dark:bg-teal-950 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {exp.status}
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{exp.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300"><b>Objective:</b> {exp.objective}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400"><b>Technologies:</b> {exp.tech}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400"><b>EchoVault Module:</b> <code className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">{exp.module}</code></p>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 text-xs space-y-1">
                <p className="font-semibold text-slate-700 dark:text-slate-200">Demonstration Steps:</p>
                <ol className="list-decimal pl-4 space-y-0.5 text-slate-600 dark:text-slate-300">
                  {exp.steps.map((s, i) => <li key={i}>{s}</li>)}
                </ol>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300"><b>Expected Output:</b> {exp.expected}</p>
            </div>

            <div className="flex items-center gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
              <button
                onClick={() => onNavigate(exp.targetTab)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-95"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Open Module
              </button>
              {exp.apiTest && (
                <button
                  onClick={() => runQuickTest(exp)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Play className="h-3.5 w-3.5 text-teal-500" /> Test API
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
