import clsx from "clsx";
import type { ReactNode } from "react";

import { SubtaskList } from "@/components/flow/subtask-list";
import { ProjectBadge } from "@/components/project/project-badge";
import {
  TASK_PRIORITIES,
  TASK_PRIORITY_LABELS,
  TASK_RELATION_LABELS,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  type Project,
  type Subtask,
  type Task,
} from "@/lib/domain/task-flow";
import {
  getStatusTone,
  type RelatedTask,
} from "@/lib/domain/task-flow-view";

type TaskDetailPanelProps = {
  task: Task | undefined;
  project: Project | undefined;
  projects: Project[];
  subtasks: Subtask[];
  relatedTasks: RelatedTask[];
  onTaskUpdate: (taskId: string, patch: EditableTaskPatch) => void;
  onTaskDelete: (taskId: string) => void;
};

type EditableTaskPatch = Partial<
  Pick<
    Task,
    | "projectId"
    | "title"
    | "summary"
    | "status"
    | "priority"
    | "progress"
    | "owner"
    | "tags"
    | "validatorRefs"
    | "artifactRefs"
  >
>;

export function TaskDetailPanel({
  task,
  project,
  projects,
  subtasks,
  relatedTasks,
  onTaskUpdate,
  onTaskDelete,
}: TaskDetailPanelProps) {
  if (!task || !project) {
    return (
      <aside className="flex h-full min-h-[480px] items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/70 p-6 text-center xl:min-h-0">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-slate-700">选择一个任务查看详情</p>
          <p className="text-sm text-slate-500">
            右侧会展示子任务、关联项目以及上下游关系，也可以直接编辑当前任务。
          </p>
          <p className="text-xs text-slate-400">双击画布空白处，可以在当前画布中快速新建任务。</p>
        </div>
      </aside>
    );
  }

  const incomingTasks = relatedTasks.filter((item) => item.direction === "incoming");
  const outgoingTasks = relatedTasks.filter((item) => item.direction === "outgoing");

  return (
    <aside className="flex h-full min-h-[480px] flex-col gap-4 overflow-y-auto rounded-3xl border border-slate-200 bg-white/80 p-4 shadow-sm shadow-slate-200/70 xl:min-h-0">
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={clsx(
                  "inline-flex rounded-full border px-2.5 py-1 text-xs font-medium",
                  getStatusTone(task.status),
                )}
              >
                {TASK_STATUS_LABELS[task.status]}
              </span>
              <ProjectBadge project={project} compact />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-500">
                任务编辑
              </p>
              <h2 className="mt-1 text-lg font-semibold text-slate-900">编辑当前节点</h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                标题、状态、项目和进度会实时同步到画布节点。
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onTaskDelete(task.id)}
            className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:border-rose-300 hover:bg-rose-100"
          >
            删除任务
          </button>
        </div>

        <div className="grid gap-3">
          <EditorField label="任务标题">
            <input
              value={task.title}
              onChange={(event) => onTaskUpdate(task.id, { title: event.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500"
            />
          </EditorField>

          <EditorField label="任务说明">
            <textarea
              value={task.summary}
              onChange={(event) => onTaskUpdate(task.id, { summary: event.target.value })}
              rows={4}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm leading-6 text-slate-900 outline-none focus:border-sky-500"
            />
          </EditorField>

          <div className="grid gap-3 sm:grid-cols-2">
            <EditorField label="所属项目">
              <select
                value={task.projectId}
                onChange={(event) => onTaskUpdate(task.id, { projectId: event.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500"
              >
                {projects.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.code} · {item.name}
                  </option>
                ))}
              </select>
            </EditorField>

            <EditorField label="状态">
              <select
                value={task.status}
                onChange={(event) =>
                  onTaskUpdate(task.id, { status: event.target.value as Task["status"] })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500"
              >
                {TASK_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {TASK_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </EditorField>

            <EditorField label="优先级">
              <select
                value={task.priority}
                onChange={(event) =>
                  onTaskUpdate(task.id, { priority: event.target.value as Task["priority"] })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500"
              >
                {TASK_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {TASK_PRIORITY_LABELS[priority]}
                  </option>
                ))}
              </select>
            </EditorField>

            <EditorField label="负责人">
              <input
                value={task.owner ?? ""}
                onChange={(event) => onTaskUpdate(task.id, { owner: event.target.value })}
                placeholder="未指派"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500"
              />
            </EditorField>
          </div>

          <EditorField label="进度">
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={task.progress}
                onChange={(event) =>
                  onTaskUpdate(task.id, { progress: Number(event.target.value) })
                }
                className="h-2 flex-1 accent-sky-500"
              />
              <input
                type="number"
                min={0}
                max={100}
                value={task.progress}
                onChange={(event) =>
                  onTaskUpdate(task.id, { progress: Number(event.target.value) })
                }
                className="w-20 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500"
              />
            </div>
          </EditorField>

          <div className="grid gap-3 sm:grid-cols-2">
            <EditorField label="标签">
              <input
                value={task.tags.join(", ")}
                onChange={(event) =>
                  onTaskUpdate(task.id, { tags: parseCommaSeparated(event.target.value) })
                }
                placeholder="例如：画布, 研发流"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500"
              />
            </EditorField>

            <EditorField label="验证器">
              <input
                value={task.validatorRefs.join(", ")}
                onChange={(event) =>
                  onTaskUpdate(task.id, { validatorRefs: parseCommaSeparated(event.target.value) })
                }
                placeholder="例如：schema-check"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500"
              />
            </EditorField>
          </div>

          <EditorField label="产物">
            <input
              value={task.artifactRefs.join(", ")}
              onChange={(event) =>
                onTaskUpdate(task.id, { artifactRefs: parseCommaSeparated(event.target.value) })
              }
              placeholder="例如：preview-recording"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500"
            />
          </EditorField>
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div>
          <p className="text-sm font-semibold text-slate-900">关联项目</p>
          <p className="text-xs text-slate-500">帮助你判断任务来自哪个项目、归属哪个平台。</p>
        </div>
        <ProjectBadge project={project} />
        <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-sm font-medium text-slate-900">{project.name}</p>
          <p className="text-sm leading-6 text-slate-600">{project.description}</p>
          <p className="text-xs text-slate-500">
            仓库：
            {" "}
            {project.repositoryUrl ? (
              <a
                href={project.repositoryUrl}
                className="text-sky-600 hover:text-sky-500"
                target="_blank"
                rel="noreferrer"
              >
                {project.repositoryUrl}
              </a>
            ) : (
              "未登记"
            )}
          </p>
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div>
          <p className="text-sm font-semibold text-slate-900">关系概览</p>
          <p className="text-xs text-slate-500">上下游关系来自画布中的边定义，便于定位依赖与阻塞。</p>
        </div>

        <RelationGroup
          title="上游任务"
          emptyLabel="暂无上游依赖"
          tasks={incomingTasks}
        />
        <RelationGroup
          title="下游任务"
          emptyLabel="暂无下游依赖"
          tasks={outgoingTasks}
        />
      </section>

      <SubtaskList subtasks={subtasks} />
    </aside>
  );
}

type EditorFieldProps = {
  label: string;
  children: ReactNode;
};

function EditorField({ label, children }: EditorFieldProps) {
  return (
    <label className="block space-y-1.5">
      <p className="text-xs text-slate-500">{label}</p>
      {children}
    </label>
  );
}

type RelationGroupProps = {
  title: string;
  emptyLabel: string;
  tasks: RelatedTask[];
};

function RelationGroup({ title, emptyLabel, tasks }: RelationGroupProps) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-500">
        {title}
      </p>
      {tasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 px-3 py-4 text-sm text-slate-500">
          {emptyLabel}
        </div>
      ) : (
        <ul className="space-y-2">
          {tasks.map((item) => (
            <li
              key={item.relation.id}
              className="rounded-2xl border border-slate-200 bg-slate-50 p-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">{item.task.title}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {item.label} · {TASK_RELATION_LABELS[item.relation.type]}
                  </p>
                </div>
                <span
                  className={clsx(
                    "rounded-full border px-2.5 py-1 text-xs",
                    getStatusTone(item.task.status),
                  )}
                >
                  {TASK_STATUS_LABELS[item.task.status]}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function parseCommaSeparated(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}
