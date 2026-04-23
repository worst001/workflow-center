import { z } from "zod";

export const TASK_STATUSES = [
  "draft",
  "ready",
  "inProgress",
  "blocked",
  "review",
  "done",
] as const;

export const TASK_PRIORITIES = ["critical", "high", "medium", "low"] as const;

export const PROJECT_PLATFORMS = [
  "device",
  "simulator",
  "web",
  "backend",
  "tooling",
] as const;

export const TASK_RELATION_TYPES = [
  "dependsOn",
  "blocks",
  "parallel",
  "childOf",
] as const;

export const TASK_STATUS_LABELS: Record<(typeof TASK_STATUSES)[number], string> = {
  draft: "草稿",
  ready: "就绪",
  inProgress: "进行中",
  blocked: "阻塞",
  review: "待评审",
  done: "已完成",
};

export const TASK_PRIORITY_LABELS: Record<
  (typeof TASK_PRIORITIES)[number],
  string
> = {
  critical: "关键",
  high: "高",
  medium: "中",
  low: "低",
};

export const PROJECT_PLATFORM_LABELS: Record<
  (typeof PROJECT_PLATFORMS)[number],
  string
> = {
  device: "设备/固件",
  simulator: "模拟器",
  web: "Web 控制台",
  backend: "后端服务",
  tooling: "工具链",
};

export const TASK_RELATION_LABELS: Record<
  (typeof TASK_RELATION_TYPES)[number],
  string
> = {
  dependsOn: "依赖",
  blocks: "阻塞",
  parallel: "并行",
  childOf: "属于",
};

export const taskStatusSchema = z.enum(TASK_STATUSES);
export const taskPrioritySchema = z.enum(TASK_PRIORITIES);
export const projectPlatformSchema = z.enum(PROJECT_PLATFORMS);
export const taskRelationTypeSchema = z.enum(TASK_RELATION_TYPES);

export const flowPositionSchema = z.object({
  x: z.number(),
  y: z.number(),
});

export const projectSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  platform: projectPlatformSchema,
  description: z.string(),
  repositoryUrl: z.string().url().optional(),
});

export const subtaskSchema = z.object({
  id: z.string(),
  taskId: z.string(),
  title: z.string(),
  done: z.boolean(),
});

export const taskSchema = z.object({
  id: z.string(),
  boardId: z.string(),
  projectId: z.string(),
  title: z.string(),
  summary: z.string(),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  progress: z.number().min(0).max(100),
  owner: z.string().optional(),
  subtaskIds: z.array(z.string()).default([]),
  executionType: z.string().optional(),
  validatorRefs: z.array(z.string()).default([]),
  artifactRefs: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
});

export const taskRelationSchema = z.object({
  id: z.string(),
  sourceTaskId: z.string(),
  targetTaskId: z.string(),
  type: taskRelationTypeSchema,
  note: z.string().optional(),
});

export const flowBoardSchema = z.object({
  id: z.string(),
  name: z.string(),
  summary: z.string(),
  projectIds: z.array(z.string()),
  taskIds: z.array(z.string()),
  layout: z.record(z.string(), flowPositionSchema),
  viewport: z
    .object({
      x: z.number(),
      y: z.number(),
      zoom: z.number(),
    })
    .default({ x: 0, y: 0, zoom: 1 }),
});

export const workspaceDataSchema = z.object({
  projects: z.array(projectSchema),
  boards: z.array(flowBoardSchema),
  tasks: z.array(taskSchema),
  subtasks: z.array(subtaskSchema),
  relations: z.array(taskRelationSchema),
});

export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type TaskPriority = z.infer<typeof taskPrioritySchema>;
export type ProjectPlatform = z.infer<typeof projectPlatformSchema>;
export type TaskRelationType = z.infer<typeof taskRelationTypeSchema>;
export type FlowPosition = z.infer<typeof flowPositionSchema>;
export type Project = z.infer<typeof projectSchema>;
export type Subtask = z.infer<typeof subtaskSchema>;
export type Task = z.infer<typeof taskSchema>;
export type TaskRelation = z.infer<typeof taskRelationSchema>;
export type FlowBoard = z.infer<typeof flowBoardSchema>;
export type WorkspaceData = z.infer<typeof workspaceDataSchema>;

export type FlowFilters = {
  projectId: string | "all";
  status: TaskStatus | "all";
  platform: ProjectPlatform | "all";
  search: string;
};
