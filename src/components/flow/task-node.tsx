import clsx from "clsx";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";

import { ProjectBadge } from "@/components/project/project-badge";
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  type Project,
  type Task,
} from "@/lib/domain/task-flow";
import { getPriorityTone, getStatusTone } from "@/lib/domain/task-flow-view";

export type TaskNodeData = {
  task: Task;
  project: Project;
  completedSubtasks: number;
  totalSubtasks: number;
  isSelected: boolean;
  onSelect: (taskId: string) => void;
};

export type TaskFlowNode = Node<TaskNodeData, "task">;

export function TaskNode({ data }: NodeProps<TaskFlowNode>) {
  const { task, project, completedSubtasks, totalSubtasks, isSelected, onSelect } = data;

  return (
    <>
      <Handle
        type="target"
        position={Position.Left}
        className="!h-3 !w-3 !border-2 !border-white !bg-slate-400"
      />
      <button
        type="button"
        onClick={() => onSelect(task.id)}
        className={clsx(
          "w-[250px] rounded-2xl border bg-white p-4 text-left shadow-md shadow-slate-200/80 transition-all hover:-translate-y-0.5 hover:border-sky-300/70",
          isSelected
            ? "border-sky-400 ring-2 ring-sky-200"
            : "border-slate-200",
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <span
              className={clsx(
                "inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium",
                getStatusTone(task.status),
              )}
            >
              {TASK_STATUS_LABELS[task.status]}
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">{task.title}</p>
              <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                {task.summary}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500">进度</p>
            <p className="text-lg font-semibold text-slate-900">{task.progress}%</p>
          </div>
        </div>

        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className={clsx(
              "h-full rounded-full",
              task.status === "blocked"
                ? "bg-rose-400"
                : task.status === "done"
                  ? "bg-emerald-400"
                  : "bg-sky-400",
            )}
            style={{ width: `${task.progress}%` }}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <ProjectBadge project={project} compact />
          <span className={clsx("text-xs font-medium", getPriorityTone(task.priority))}>
            {TASK_PRIORITY_LABELS[task.priority]}
          </span>
          <span className="text-xs text-slate-500">
            子任务 {completedSubtasks}/{totalSubtasks}
          </span>
        </div>
      </button>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-3 !w-3 !border-2 !border-white !bg-slate-400"
      />
    </>
  );
}
