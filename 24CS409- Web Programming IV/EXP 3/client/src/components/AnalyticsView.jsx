import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, BarChart, Bar,
} from "recharts";

const COLORS = ["#6366F1", "#8B5CF6", "#14B8A6", "#F59E0B"];

export default function AnalyticsView({ stats }) {
  const perDay = (stats?.perDay || []).map((d) => ({ date: d._id.slice(5), entries: d.count }));
  const byCat = (stats?.byCategory || []).map((c) => ({ name: c._id || "Note", value: c.count }));
  const topTags = (stats?.topTags || []).map((t) => ({ tag: `#${t._id}`, count: t.count }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Knowledge Analytics</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Real-time insights powered by MongoDB aggregation pipelines.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Entries Created (Last 7 Days)</h3>
          <div className="h-64">
            {perDay.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={perDay}>
                  <defs>
                    <linearGradient id="evArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366F1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#64748B" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748B" }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="entries" stroke="#6366F1" strokeWidth={2.5} fill="url(#evArea)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">No entries created in the last 7 days.</div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">By Category</h3>
          <div className="h-64">
            {byCat.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={byCat} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={4}>
                    {byCat.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">No category data yet.</div>
            )}
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            {byCat.map((c, i) => (
              <span key={c.name} className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                {c.name} ({c.value})
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Top Knowledge Tags</h3>
        <div className="h-60">
          {topTags.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topTags}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
                <XAxis dataKey="tag" tick={{ fontSize: 12, fill: "#64748B" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748B" }} />
                <Tooltip />
                <Bar dataKey="count" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">No tags recorded yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}
