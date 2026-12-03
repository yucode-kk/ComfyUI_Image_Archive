import { fetchApi } from "./comfy";

const BASE = "/image-archive/api/v1";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetchApi(BASE + path, init);
  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const payload = await response.json();
      if (payload?.error?.message) message = payload.error.message;
    } catch {
      /* keep status text */
    }
    throw new Error(message);
  }
  return (await response.json()) as T;
}

export interface Counts {
  archives: number;
  images: number;
  workflow_records: number;
  ui_workflows: number;
  ui_workflow_assets: number;
  prompts: number;
  favorites: number;
}

export interface SamplingStage {
  index: number;
  node_id: string;
  node_type: string;
  values: Record<string, string | number | null>;
  extended?: Record<string, unknown>;
}

export interface SamplingInfo {
  seed?: number | string | null;
  steps?: number | string | null;
  cfg?: number | string | null;
  sampler?: string | null;
  scheduler?: string | null;
  denoise?: number | string | null;
  noise_seed?: number | string | null;
  start_at_step?: number | string | null;
  end_at_step?: number | string | null;
  add_noise?: string | null;
  return_with_leftover_noise?: string | null;
  source?: string;
  status?: "complete" | "partial" | "ambiguous" | "unavailable" | string;
  node_ids?: string[];
  missing_fields?: string[];
  stages?: SamplingStage[];
  stage_count?: number;
  fields?: Record<string, string>;
  sampler_node_id?: string | null;
  sampler_node_type?: string | null;
  node_id_source?: string | null;
}

export interface ImageItem {
  id: number;
  archive_id: number;
  prompt_id: string | null;
  filename: string;
  format: string | null;
  width: number | null;
  height: number | null;
  size_bytes: number | null;
  sha256: string | null;
  created_at: string | null;
  archived_at: string | null;
  positive_prompt: string | null;
  negative_prompt: string | null;
  seed: string | null;
  sampler: string | null;
  scheduler: string | null;
  steps: string | null;
  cfg: string | null;
  denoise: string | null;
  sampling?: SamplingInfo | null;
  metadata_source: string | null;
  favorite: boolean;
  folder_id: number | null;
  thumb_url?: string | null;
  file_url?: string | null;
  thumbnail_url?: string;
}

export interface ImageDetail extends ImageItem {
  sha256: string | null;
  output_node_id: string | null;
  archive_relpath: string;
  archive_status: string;
  field_sources: Record<string, string>;
  tags: string[];
  models: { role: string; category: string; name: string; sha256: string | null; hash_status: string | null }[];
  assets: { name: string; role: string; archive_path: string; size_bytes: number | null; sha256: string | null; status: string | null; detail: string | null }[];
  workflows: { kind: string; source_relpath: string; availability: string; detail: string | null; workflow_asset_id: number }[];
  siblings: number[];
  prev_id: number | null;
  next_id: number | null;
  manifest: { prompt_id?: string; files?: { path: string; size_bytes: number; sha256: string }[] } | null;
  environment: Record<string, unknown> | null;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface WorkflowItem {
  id: number;
  workflow_id: number;
  kind: string;
  name: string;
  original_name: string | null;
  alias: string | null;
  availability: string;
  node_count: number;
  node_types: string[];
  content_hash: string;
  usage_count: number;
  image_count: number;
  model_count: number;
  last_used_at: string | null;
  version_count: number;
  default_version_id: number | null;
  cover_image_id?: number | null;
}

export interface WorkflowDetail extends WorkflowItem {
  legacy_asset_id: number;
  canonical_archive_id: number | null;
  canonical_relpath: string | null;
  api_availability: string | null;
  api_workflow_id: number | null;
  sources: { archive_id: number; prompt_id: string; created_at: string; archive_relpath: string; kind: string; availability: string; workflow_asset_id: number; cover_image_id: number | null }[];
  dependencies: { role: string; category: string; name: string; sha256: string | null; hash_status: string | null }[];
  images: number[];
  versions: { id: number; version_no: number; name: string | null; availability: string; node_count: number; created_at: string | null; normalized_hash: string | null }[];
}

export interface PromptItem {
  id: number;
  title: string | null;
  positive_text: string;
  negative_text: string;
  favorite: boolean;
  usage_count: number;
  image_count: number;
  first_seen_at: string | null;
  last_used_at: string | null;
  thumb_url: string | null;
}

export interface PromptDetail extends PromptItem {
  images: number[];
  archives: { id: number; prompt_id: string; created_at: string }[];
}

export interface TagItem { id: number; name: string; image_count?: number }
export interface FolderItem { id: number; name: string; image_count?: number }

export interface DashboardWorkflow {
  id: number;
  name: string;
  node_count: number;
  node_types: string[];
  usage_count: number;
  last_used_at: string | null;
  cover_image_id: number | null;
}

export interface DashboardData {
  overview: Counts;
  recent_images: ImageItem[];
  recent_workflows: DashboardWorkflow[];
  favorite_prompts: PromptItem[];
  index: { last_scan: string | null; last_scan_stats: string | null; schema_version: string | null };
  recent_errors: { archive_relpath: string; index_status: string; index_error: string | null }[];
}

export interface Coverage {
  checked_at: string;
  available: boolean;
  error: string | null;
  history_total: number | null;
  archived_total: number;
  unarchived_count: number | null;
  unarchived: string[];
  note: string;
}

export interface HealthStatus {
  ok: boolean;
  plugin_version: string;
  started_at: string | null;
  config_ok: boolean;
  config_error: string | null;
  archive_root: string | null;
  catalog_path: string | null;
  catalog_error: string | null;
  workspace_mode: string;
  index: {
    scanning: boolean;
    scan_interval_seconds: number;
    last_scan: Record<string, unknown> | null;
    catalog_error: string | null;
    fts: boolean;
    catalog_path: string | null;
  };
  comfyui: { reachable: boolean | null; url: string | null; error: string | null };
  archiver: {
    auto_start: boolean;
    running: boolean;
    blocked: string | null;
    error: string | null;
    config_path: string | null;
    state: Record<string, unknown> | null;
  };
  recent_errors?: { archive_relpath: string; index_status: string; index_error: string | null }[];
}

export interface SearchResult {
  query: string;
  images: ImageItem[];
  workflows: { id: number; name: string; node_count: number; availability: string }[];
  prompts: { id: number; positive_text: string; negative_text: string; favorite: number }[];
}

export interface ImageFilters {
  samplers: string[];
  models: { name: string; role: string; category: string; image_count: number }[];
  tags: { name: string; image_count: number }[];
  folders: { id: number; name: string; image_count: number }[];
  metadata_sources: string[];
}

export interface ReviewItem {
  id: number;
  image_id: number;
  field: string;
  auto_value: string | null;
  evidence: Record<string, unknown> | null;
  status: string;
  reviewer: string | null;
  before_value: string | null;
  after_value: string | null;
  review_reason: string | null;
  created_at: string | null;
  reviewed_at: string | null;
  filename?: string;
  image_relpath?: string;
}

export interface DeletionPreview {
  job_id: number;
  total_items: number;
  items: { kind: string; target_path: string; image_relpath: string; image_id: number }[];
}

export interface DeletionResult {
  status: string;
  job_id: number;
  success?: number;
  skipped?: number;
  failed?: number;
}

export interface DeletionJob {
  job: Record<string, unknown>;
  items: Record<string, unknown>[];
}

export interface BackupItem {
  id: number;
  kind: string;
  path: string;
  sha256: string | null;
  size_bytes: number | null;
  integrity_ok: boolean;
  created_at: string | null;
  retained?: number;
}

function qs(params: Record<string, unknown>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

export const api = {
  health: () => request<HealthStatus>("/health"),
  dashboard: () => request<DashboardData>("/dashboard/summary"),
  coverage: () => request<Coverage>("/dashboard/coverage"),
  status: () => request<HealthStatus>("/dashboard/status"),
  indexStatus: () => request<{ scanning: boolean; last_scan: Record<string, unknown> | null; stats?: Counts }>("/admin/index-status"),
  reindex: (force = false) =>
    request<{ accepted: boolean }>("/admin/reindex", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ force }),
    }),
  search: (q: string) => request<SearchResult>(`/search${qs({ q, limit: 5 })}`),
  images: (params: Record<string, unknown>) => request<Paged<ImageItem>>(`/images${qs(params)}`),
  imageIds: (params: Record<string, unknown>) => request<{ ids: number[]; total: number }>(`/images/ids${qs(params)}`),
  image: (id: number) => request<ImageDetail>(`/images/${id}`),
  filters: () => request<ImageFilters>("/images/filters"),
  annotateImage: (id: number, body: Record<string, unknown>) =>
    request<{ id: number; favorite: boolean; folder_id: number | null; tags: string[] }>(`/images/${id}/annotations`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  annotateBatch: (body: Record<string, unknown>) =>
    request<{ updated: number }>("/images/annotations/batch", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  workflows: (params: Record<string, unknown>) => request<Paged<WorkflowItem>>(`/workflows${qs(params)}`),
  workflow: (id: number) => request<WorkflowDetail>(`/workflows/${id}`),
  renameWorkflow: (id: number, alias: string) =>
    request<{ id: number; workflow_id: number; original_name: string | null; alias: string | null; name: string }>(
      `/workflows/${id}/annotations`,
      { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ alias }) },
    ),
  workflowFile: async (id: number, kind: "ui" | "api") => {
    const response = await fetchApi(`${BASE}/workflows/${id}/file${qs({ kind })}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as Record<string, unknown>;
  },
  prompts: (params: Record<string, unknown>) => request<Paged<PromptItem>>(`/prompts${qs(params)}`),
  prompt: (id: number) => request<PromptDetail>(`/prompts/${id}`),
  annotatePrompt: (id: number, favorite: boolean) =>
    request<{ id: number; favorite: boolean; title: string | null }>(`/prompts/${id}/annotations`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ favorite }),
    }),
  renamePrompt: (id: number, title: string) =>
    request<{ id: number; favorite: boolean; title: string | null }>(`/prompts/${id}/annotations`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    }),
  tags: () => request<{ items: TagItem[] }>("/tags"),
  folders: () => request<{ items: FolderItem[] }>("/folders"),
  createTag: (name: string) =>
    request<TagItem>("/tags", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) }),
  createFolder: (name: string) =>
    request<FolderItem>("/folders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) }),
  deleteTag: (id: number) => request<{ deleted: boolean }>(`/tags/${id}`, { method: "DELETE" }),
  deleteFolder: (id: number) => request<{ deleted: boolean }>(`/folders/${id}`, { method: "DELETE" }),
  reviews: (status?: string) => request<Paged<ReviewItem>>(`/reviews${qs({ status })}`),
  resolveReview: (id: number, body: Record<string, unknown>) =>
    request<Record<string, unknown>>(`/reviews/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  resolveReviewBatch: (body: Record<string, unknown>) =>
    request<{ resolved: number; requested: number }>("/reviews/batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  deletionPreview: (ids: number[]) =>
    request<DeletionPreview>("/images/delete/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    }),
  deleteExecute: (jobId: number) =>
    request<DeletionResult>("/images/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ job_id: jobId }),
    }),
  deletionStatus: (jobId: number) => request<DeletionJob>(`/deletions/${jobId}`),
  unlinkImage: (id: number) =>
    request<{ unlinked: boolean; image_id: number }>(`/images/${id}/unlink`, { method: "POST" }),
  backups: () => request<{ items: BackupItem[] }>("/admin/backups"),
  createBackup: () => request<Record<string, unknown>>("/admin/backups", { method: "POST" }),
  restoreBackup: (id: number) =>
    request<Record<string, unknown>>(`/admin/backups/${id}/restore`, { method: "POST" }),
};
