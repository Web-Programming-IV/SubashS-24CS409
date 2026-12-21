import { Sparkles } from "lucide-react";

export default function Logo({ light = false, collapsed = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] text-white shadow-md shadow-indigo-500/25">
        <Sparkles className="h-5 w-5" />
      </div>
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span className={`text-lg font-bold tracking-tight ${light ? "text-white" : "text-slate-900 dark:text-white"}`}>
            EchoVault
          </span>
          <span className={`text-[10px] font-medium tracking-wide ${light ? "text-indigo-200/80" : "text-slate-500 dark:text-slate-400"}`}>
            Preserve Ideas. Empower Teams.
          </span>
        </div>
      )}
    </div>
  );
}
