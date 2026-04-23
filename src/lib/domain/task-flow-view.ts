import type {
  FlowFilters,
  Project,
  Task,
  TaskRelation,
  TaskStatus,
  Subtask,
} from "@/lib/domain/task-flow";

export function buildLookup<T extends { id: string }>(items: T[]): Record<string, T> {
  return Object.fromEntries(items.map((item) => [item.id, item])) as Record<string, T>;
}

export function matchesTaskFilters(
  task: Task,
  project: Project | undefined,
  filters: FlowFilters,
): boolean {
  const normalizedSearch = filters.search.trim().toLowerCase();
  const matchesSearch =
    normalizedSearch.length === 0 ||
    task.title.toLowerCase().includes(normalizedSearch) ||
    task.summary.toLowerCase().includes(normalizedSearch) ||
    task.tags.some((tag) => tag.toLowerCase().includes(normalizedSearch));

  const matchesProject =
    filters.projectId === "all" || task.projectId === filters.projectId;

  const matchesStatus = filters.status === "all" || task.status === filters.status;

  const matchesPlatform =
    filters.platform === "all" || project?.platform === filters.platform;

  return matchesSearch && matchesProject && matchesStatus && matchesPlatform;
}

export function countCompletedSubtasks(subtasks: Subtask[]): number {
  return subtasks.filter((subtask) => subtask.done).length;
}

export function getStatusTone(status: TaskStatus): string {
  switch (status) {
    case "done":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "inProgress":
      return "border-sky-200 bg-sky-50 text-sky-700";
    case "blocked":
      return "border-rose-200 bg-rose-50 text-rose-700";
    case "ready":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "review":
      return "border-violet-200 bg-violet-50 text-violet-700";
    case "draft":
    default:
      return "border-slate-200 bg-slate-100 text-slate-700";
  }
}

export function getPriorityTone(priority: Task["priority"]): string {
  switch (priority) {
    case "critical":
      return "text-rose-700";
    case "high":
      return "text-amber-700";
    case "medium":
      return "text-slate-700";
    case "low":
    default:
      return "text-slate-500";
  }
}

export type RelatedTask = {
  task: Task;
  direction: "incoming" | "outgoing";
  relation: TaskRelation;
  label: string;
};

export function getRelatedTasks(
  currentTask: Task,
  tasksById: Record<string, Task>,
  relations: TaskRelation[],
): RelatedTask[] {
  const relatedTasks: RelatedTask[] = [];

  relations.forEach((relation) => {
    if (relation.sourceTaskId === currentTask.id) {
      const relatedTask = tasksById[relation.targetTaskId];

      if (!relatedTask) {
        return;
      }

      relatedTasks.push({
        task: relatedTask,
        direction: "outgoing",
        relation,
        label: getRelationLabelForDirection(relation, "outgoing"),
      });
      return;
    }

    if (relation.targetTaskId === currentTask.id) {
      const relatedTask = tasksById[relation.sourceTaskId];

      if (!relatedTask) {
        return;
      }

      relatedTasks.push({
        task: relatedTask,
        direction: "incoming",
        relation,
        label: getRelationLabelForDirection(relation, "incoming"),
      });
    }
  });

  return relatedTasks;
}

function getRelationLabelForDirection(
  relation: TaskRelation,
  direction: "incoming" | "outgoing",
): string {
  switch (relation.type) {
    case "dependsOn":
      return direction === "incoming" ? "前置任务" : "后续任务";
    case "blocks":
      return direction === "incoming" ? "阻塞来源" : "当前阻塞";
    case "parallel":
      return "并行任务";
    case "childOf":
      return direction === "incoming" ? "父任务" : "子任务";
    default:
      return "关联任务";
  }
}
