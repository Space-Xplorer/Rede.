/**
 * Thin API client — all HTTP calls go through here.
 * Never call axios or fetch directly from components or hooks.
 */
import axios from "axios";

export const apiClient = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
});

/** Only allow http:// or https:// URLs in external anchor tags (blocks javascript:/data: XSS). */
export function safeHttpUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : undefined;
}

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
  posted_at: string | null;
  stipend: string | null;
  source_label: string | null;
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
  rating_stars?: number;
  rating_reason?: string;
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
  skipped?: number;
  pruned?: number;
  errors?: string[];
}

export const pipelineApi = {
  refresh: () =>
    apiClient.post<PipelineRefreshResult>("/pipeline/refresh").then((r) => r.data),
};

// ── Profile (YAML-backed context for scorer & LLM) ─────────────────────────

export type EvidenceLevel = "production" | "project" | "coursework" | "none";

export interface ProfileSkill {
  name: string;
  evidence: EvidenceLevel;
}

export interface ProfileProject {
  name: string;
  description: string;
  tech: string[];
  status: "active" | "completed" | "ongoing" | "paused";
}

export interface ProfileExperience {
  title: string;
  company: string;
  type: "internship" | "part-time" | "full-time" | "research";
  start: string;
  end: string | null;
  description: string;
}

export interface ProfileConfig {
  name: string;
  email: string;
  education: {
    degree: string;
    institution: string;
    graduation_month: number;
    graduation_year: number;
    cgpa: number | null;
    cgpa_scale: number;
  };
  target: {
    role_types: string[];
    level: "fresher" | "intern" | "junior" | "mid" | "senior";
    locations: string[];
    domains: string[];
    domains_excluded: string[];
    open_to_relocation: boolean;
    seeking_summer_internship: boolean;
    seeking_graduate_role: boolean;
  };
  skills: ProfileSkill[];
  projects: ProfileProject[];
  experience: ProfileExperience[];
  scoring: {
    full_time_years: number;
    internship_months: number;
    priority_skills: string[];
    preferred_families: string[];
    preferred_companies?: string[];
  };
}

export interface ProfilePayload {
  profile: ProfileConfig;
  source_file: string;
  is_example: boolean;
}

export const profileApi = {
  get: () => apiClient.get<ProfilePayload>("/profile").then((r) => r.data),
  update: (profile: ProfileConfig) =>
    apiClient.put<ProfilePayload>("/profile", profile).then((r) => r.data),
};

// ── Agent (bounded on-demand assistant) ────────────────────────────────────

export interface PlanDayResponse {
  plan: string;
  used_llm: boolean;
  tasks_count: number;
  jobs_count: number;
  followups_count: number;
}

export const agentApi = {
  planDay: (user_note = "") =>
    apiClient.post<PlanDayResponse>("/agent/plan-day", { user_note }).then((r) => r.data),
};

// ── News (10 curated CS / Science / Substack / DEV Community picks) ────────

export interface NewsItem {
  title: string;
  url: string;
  source: string;
  summary: string;
  tags: string[];
  published_at: string | null;
  reading_time_minutes: number | null;
  relevance_score: number;
  relevance_reason: string;
}

export interface NewsResponse {
  items: NewsItem[];
  cached: boolean;
}

export const newsApi = {
  list: () => apiClient.get<NewsResponse>("/news").then((r) => r.data),
  refresh: () => apiClient.post<NewsResponse>("/news/refresh").then((r) => r.data),
};

// ── Habits ─────────────────────────────────────────────────────────────────

export type HabitStatus = "open" | "done" | "missed" | "paused";

export interface HabitItem {
  id: number;
  title: string;
  days: Record<string, HabitStatus>;
  streak: number | null;
  streak_withheld: boolean;
}

export const habitsApi = {
  list: () => apiClient.get<HabitItem[]>("/habits").then((r) => r.data),
  create: (title: string) => apiClient.post<HabitItem>("/habits", { title }).then((r) => r.data),
  log: (id: number, date: string, status: HabitStatus) =>
    apiClient.put<HabitItem>(`/habits/${id}/log`, { date, status }).then((r) => r.data),
  delete: (id: number) => apiClient.delete(`/habits/${id}`),
};

// ── Settings & Sources ─────────────────────────────────────────────────────

export interface SettingsStatus {
  groq_configured: boolean;
  groq_primary_model: string;
  adzuna_configured: boolean;
  mcp_enabled: boolean;
  jobs_count: number;
  applications_count: number;
  tasks_count: number;
}

export interface BoardTarget {
  token: string;
  name: string;
  preferred: boolean;
}

export interface SourcesConfig {
  max_jobs_per_board: number;
  max_total_per_refresh: number;
  title_keywords: string[];
  greenhouse: BoardTarget[];
  lever: BoardTarget[];
  ashby: BoardTarget[];
  remotive: {
    enabled: boolean;
    category: string;
    limit: number;
  };
}

export const settingsApi = {
  status: () => apiClient.get<SettingsStatus>("/settings/status").then((r) => r.data),
  getSources: () => apiClient.get<SourcesConfig>("/settings/sources").then((r) => r.data),
  updateSources: (cfg: SourcesConfig) =>
    apiClient.put<SourcesConfig>("/settings/sources", cfg).then((r) => r.data),
  exportJson: () => apiClient.get<Record<string, unknown>>("/settings/export").then((r) => r.data),
  clearUntracked: () =>
    apiClient.post<{ deleted: number }>("/settings/clear-untracked").then((r) => r.data),
};
