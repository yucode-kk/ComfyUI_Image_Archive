import { api } from "./api";
import { loadWorkflowGraph, loadWorkflowInNewTabSupported, toast } from "./comfy";

/**
 * Load a historical UI workflow into a separate tab. When the running frontend
 * has no separate-tab loader we refuse and tell the user why — never fall back
 * to ``loadGraphData``, which would wipe unsaved edits on the current canvas.
 */
export async function loadWorkflowToCanvas(workflowId: number): Promise<boolean> {
  if (!loadWorkflowInNewTabSupported()) {
    toast({
      severity: "warn",
      summary: "当前版本不支持独立标签页加载",
      detail: "为避免覆盖当前画布，已禁用加载；可用「下载 UI JSON」拿到文件后手动导入。",
    });
    return false;
  }
  try {
    const data = await api.workflowFile(workflowId, "ui");
    await loadWorkflowGraph(data);
    toast({ severity: "success", summary: "工作流已在新标签页打开", detail: "未执行，是否运行由你决定" });
    return true;
  } catch (error) {
    toast({
      severity: "error",
      summary: "工作流加载失败",
      detail: error instanceof Error ? error.message : String(error),
    });
    return false;
  }
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function downloadWorkflow(
  workflowId: number,
  kind: "ui" | "api",
  name: string,
): Promise<void> {
  try {
    const data = await api.workflowFile(workflowId, kind);
    const suffix = kind === "ui" ? "workflow" : "workflow_api";
    downloadJson(`${name.replace(/[\\/:*?"<>|]/g, "_")}.${suffix}.json`, data);
  } catch (error) {
    toast({
      severity: "error",
      summary: "下载失败",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
}
