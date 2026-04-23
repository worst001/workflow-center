import clsx from "clsx";

import { countCompletedSubtasks } from "@/lib/domain/task-flow-view";
import type { Subtask } from "@/lib/domain/task-flow";

type SubtaskListProps = {
  subtasks: Subtask[];
};

export function SubtaskList({ subtasks }: SubtaskListProps) {
  const completedCount = countCompletedSubtasks(subtasks);

  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">子任务清单</p>
          <p className="text-xs text-slate-500">
            采用 Skill 文档式 checklist，便于快速判断执行密度。
          </p>
        </div>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700">
          {completedCount}/{subtasks.length}
        </span>
      </div>

      <ul className="space-y-2">
        {subtasks.map((subtask, index) => (
          <li
            key={subtask.id}
            className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
          >
            <div
              className={clsx(
                "mt-0.5 flex h-5 w-5 items-center justify-center rounded-full border text-[11px] font-semibold",
                subtask.done
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-slate-300 bg-white text-slate-500",
              )}
            >
              {subtask.done ? "✓" : index + 1}
            </div>
            <div className="space-y-1">
              <p
                className={clsx(
                  "text-sm",
                  subtask.done ? "text-slate-800" : "text-slate-700",
                )}
              >
                {subtask.title}
              </p>
              <p className="text-xs text-slate-500">
                {subtask.done ? "已完成" : "待推进"}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
