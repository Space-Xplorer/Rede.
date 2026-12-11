/**
 * Thin API client — all HTTP calls go through here.
 * Never call axios or fetch directly from components or hooks.
 */
import axios from "axios";

export const apiClient = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
});

// ── Types (mirror the Pydantic schemas) ────────────────────────────────────

export interface JobListItem {
  id: number;
  company: string;
  title: string;
  location: string | null;
  season: string | null;
  family: string;
  level: string;
  level_label: string | null;
  score: number | null;
  card_reason: string | null;
  eligibility: string;
  eligibility_label: string | null;
  deadline: string | null;
  is_pasted: boolean;
  is_demo: boolean;
}

export interface BreakdownRow {
  label: string;
  mark: string;
  text: string;
}

export interface GapRow {
  skill: string;
  ask: string;
  reading: string;
  detail: string;
}

export interface Job extends JobListItem {
  breakdown: BreakdownRow[];
  gaps: GapRow[];
  deadline_note: string | null;
  stipend: string | null;
  source_url: string | null;
  source_label: string | null;
  jd_text: string | null;
  applicant_metric_state: string | null;
  applicant_metric_text: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobCreate {
  company: string;
  title: string;
  location?: string;
  season?: string;
  family?: string;
  level?: string;
  source_url?: string;
  source_label?: string;
  jd_text?: string;
  deadline?: string;
  deadline_note?: string;
  stipend?: string;
  eligibility?: string;
  eligibility_label?: string;
}

export interface Application {
  id: number;
  job_id: number;
  status: string;
  follow_up_date: string | null;
  note: string | null;
  rating_stars: number | null;
  rating_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationCreate {
  job_id: number;
  status?: string;
  follow_up_date?: string;
  note?: string;
}

export interface ApplicationUpdate {
  status?: string;
  follow_up_date?: string;
  note?: string;
  rating_stars?: number;
  rating_reason?: string;
}

export interface Task {
  id: number;
  title: string;
  category: string;
  column: string;
  today: boolean;
  scheduled_for: string | null;
  completed_at: string | null;
  job_id: number | null;
  goal_id: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  title: string;
  category?: string;
  column?: string;
  today?: boolean;
  scheduled_for?: string;
  job_id?: number;
  goal_id?: string;
}

export interface TaskUpdate {
  title?: string;
  category?: string;
  column?: string;
  today?: boolean;
  scheduled_for?: string;
  job_id?: number;
  goal_id?: string;
}

// ── Jobs ───────────────────────────────────────────────────────────────────

export const jobsApi = {
  list: (params?: { family?: string; include_demo?: boolean }) =>
    apiClient.get<JobListItem[]>("/jobs", { params }).then((r) => r.data),
  get: (id: number) => apiClient.get<Job>(`/jobs/${id}`).then((r) => r.data),
  create: (data: JobCreate) =>
    apiClient.post<Job>("/jobs", data).then((r) => r.data),
  update: (id: number, data: Partial<JobCreate>) =>
    apiClient.patch<Job>(`/jobs/${id}`, data).then((r) => r.data),
  delete: (id: number) => apiClient.delete(`/jobs/${id}`),
};

// ── Applications ───────────────────────────────────────────────────────────

export const applicationsApi = {
  list: () =>
    apiClient.get<Application[]>("/applications").then((r) => r.data),
  getByJob: (jobId: number) =>
    apiClient
      .get<Application>(`/applications/job/${jobId}`)
      .then((r) => r.data),
  upsert: (data: ApplicationCreate) =>
    apiClient.post<Application>("/applications", data).then((r) => r.data),
  update: (id: number, data: ApplicationUpdate) =>
    apiClient
      .patch<Application>(`/applications/${id}`, data)
      .then((r) => r.data),
  delete: (id: number) => apiClient.delete(`/applications/${id}`),
};

// ── Tasks ──────────────────────────────────────────────────────────────────

export const tasksApi = {
  list: (params?: {
    category?: string;
    today_only?: boolean;
    include_demo?: boolean;
  }) => apiClient.get<Task[]>("/tasks", { params }).then((r) => r.data),
  listCompleted: (days = 30) =>
    apiClient.get<Task[]>("/tasks/completed", { params: { days } }).then((r) => r.data),
  get: (id: number) => apiClient.get<Task>(`/tasks/${id}`).then((r) => r.data),
  create: (data: TaskCreate) =>
    apiClient.post<Task>("/tasks", data).then((r) => r.data),
  update: (id: number, data: TaskUpdate) =>
    apiClient.patch<Task>(`/tasks/${id}`, data).then((r) => r.data),
  delete: (id: number) => apiClient.delete(`/tasks/${id}`),
};

// ── Pipeline ───────────────────────────────────────────────────────────────

export interface PipelineRefreshResult {
  fetched?: number;
  added?: number;
  updated?: number;
  errors?: string[];
}

export const pipelineApi = {
  refresh: () =>
    apiClient.post<PipelineRefreshResult>("/pipeline/refresh").then((r) => r.data),
};
