import clsx from "clsx";

import {
  PROJECT_PLATFORM_LABELS,
  type Project,
} from "@/lib/domain/task-flow";

type ProjectBadgeProps = {
  project: Project;
  compact?: boolean;
};

export function ProjectBadge({ project, compact = false }: ProjectBadgeProps) {
  return (
    <div
      className={clsx(
        "inline-flex items-center rounded-full border border-slate-200 bg-slate-50 text-slate-700",
        compact ? "gap-1 px-2 py-1 text-[11px]" : "gap-2 px-3 py-1.5 text-xs",
      )}
    >
      <span className="font-semibold text-slate-900">{project.code}</span>
      <span className="text-slate-400">/</span>
      <span>{PROJECT_PLATFORM_LABELS[project.platform]}</span>
    </div>
  );
}
