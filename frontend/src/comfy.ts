// ComfyUI runtime modules. They exist only inside the running ComfyUI server;
// Vite keeps these specifiers external so the bundle resolves them at runtime.
// @ts-expect-error - provided by ComfyUI
import { app } from "../../scripts/app.js";
// @ts-expect-error - provided by ComfyUI
import { api } from "../../scripts/api.js";

export const comfyApp: any = app;
export const comfyApi: any = api;

export function fetchApi(path: string, init?: RequestInit): Promise<Response> {
  if (comfyApi?.fetchApi) return comfyApi.fetchApi(path, init);
  return fetch(path, init);
}

export interface Toast {
  severity?: "success" | "info" | "warn" | "error";
  summary?: string;
  detail?: string;
  life?: number;
}

export function toast(message: Toast): void {
  const service = comfyApp?.extensionManager?.toast;
  if (service?.add) {
    try {
      service.add({ life: 4000, ...message });
      return;
    } catch {
      /* fall through to console */
    }
  }
  const line = [message.summary, message.detail].filter(Boolean).join(" — ");
  if (message.severity === "error") console.error("[图片档案馆]", line);
  else console.info("[图片档案馆]", line);
}

export async function loadWorkflowGraph(data: unknown): Promise<void> {
  if (!data || typeof data !== "object") throw new Error("工作流 JSON 为空");
  const graph = data as { nodes?: unknown; links?: unknown; _status?: string };
  if (graph._status === "not_available") throw new Error("该归档没有可用的 UI Workflow");
  if (!Array.isArray(graph.nodes) || !Array.isArray(graph.links)) {
    throw new Error("JSON 结构不是 UI Workflow（缺少 nodes/links）");
  }
  if (!loadWorkflowInNewTabSupported()) {
    throw new Error("当前 ComfyUI 版本不支持在独立标签页加载历史工作流，已禁用以避免覆盖当前画布");
  }
  await loadWorkflowInNewTab(data);
}

/**
 * Whether the running frontend exposes a "load this workflow into a separate
 * tab" API. ComfyUI 1.x only exposes ``app.loadGraphData`` (which wipes the
 * current canvas) to extensions; the asset-panel "open in new tab" is internal.
 * We probe for a public new-tab loader and fall back to *disabled*, never to
 * overwriting the canvas.
 */
export function loadWorkflowInNewTabSupported(): boolean {
  const app = comfyApp as Record<string, unknown> | null | undefined;
  const store = comfyApp?.extensionManager?.workflow;
  return typeof app?.openWorkflowInNewTab === "function"
    || (typeof store?.createNewTemporary === "function" && typeof app?.loadGraphData === "function");
}

async function loadWorkflowInNewTab(data: unknown): Promise<void> {
  const app = comfyApp as {
    openWorkflowInNewTab?: (data: unknown) => Promise<void> | void;
    loadGraphData?: (
      data: unknown,
      clean?: boolean,
      restoreView?: boolean,
      workflow?: unknown,
    ) => Promise<boolean | void> | boolean | void;
  };
  if (typeof app?.openWorkflowInNewTab === "function") {
    await app.openWorkflowInNewTab(data);
    return;
  }
  const store = comfyApp?.extensionManager?.workflow;
  if (typeof store?.createNewTemporary === "function" && typeof app?.loadGraphData === "function") {
    const graph = data as { name?: unknown };
    const base = typeof graph.name === "string" && graph.name.trim() ? graph.name.trim() : "Archive Workflow";
    const filename = base.toLowerCase().endsWith(".json") ? base : `${base}.json`;
    const workflow = store.createNewTemporary(filename, data);
    const loaded = await app.loadGraphData(data, true, true, workflow);
    if (loaded === false) throw new Error("ComfyUI 未能加载工作流，请查看缺失节点或模型提示");
    return;
  }
  throw new Error("当前 ComfyUI 版本不支持独立标签页加载，已保留当前画布");
}

interface QueueSnapshot {
  name: string | null;
  nameSource: string;
  identityKey: string | null;
}

/**
 * Resolve the active workflow's name via the new frontend's workflow store.
 * Returns ``null`` name with ``unknown`` source when the capability is absent,
 * so the backend History fallback (``name_source='unknown'``) takes over.
 */
export function resolveActiveWorkflowSnapshot(): QueueSnapshot {
  const store = comfyApp?.extensionManager?.workflow;
  const active = store?.activeWorkflow;
  if (!active) return { name: null, nameSource: "unknown", identityKey: null };
  const filename = typeof active.filename === "string" && active.filename ? active.filename : null;
  const path = typeof active.path === "string" && active.path ? active.path : null;
  if (filename && !/^Unsaved Workflow/i.test(filename)) {
    return { name: filename, nameSource: "saved", identityKey: path || filename };
  }
  // 未保存：新前端临时工作流的名字是 "Unsaved Workflow (N)"，没有用户可辨别的名称
  return { name: null, nameSource: "unsaved", identityKey: null };
}

/**
 * Best-effort Queue capture: post a workflow-name snapshot for a prompt id.
 * No-op when ``api.addEventListener`` is absent, and never throws — a capture
 * failure must not block generation or the History fallback.
 */
export async function captureQueueSnapshot(promptId: string): Promise<void> {
  try {
    if (typeof comfyApi?.addEventListener !== "function" || typeof comfyApi?.fetchApi !== "function") {
      return;
    }
    const snapshot = resolveActiveWorkflowSnapshot();
    await comfyApi.fetchApi("/image-archive/api/v1/queue/capture", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt_id: promptId,
        name: snapshot.name,
        name_source: snapshot.nameSource,
        captured_at: new Date().toISOString(),
        identity_key: snapshot.identityKey,
      }),
    });
  } catch {
    /* best-effort: History fallback still registers the run */
  }
}

export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  document.execCommand("copy");
  area.remove();
}
