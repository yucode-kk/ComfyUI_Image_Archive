import { captureQueueSnapshot, comfyApi, comfyApp } from "./comfy";
import { closeWorkspace, isOpen, openWorkspace } from "./mount";
import { renderSidebar, unmountSidebar } from "./sidebar";
import { ensureStyles } from "./styles";

const TAB_ID = "image-archive";

/** ComfyUI 0.45 exposes registerSidebarTab on extensionManager; older builds do not. */
function sidebarSupported(): boolean {
  return typeof comfyApp?.extensionManager?.registerSidebarTab === "function";
}

/**
 * Best-effort Queue capture: when the server starts executing a prompt, post a
 * workflow-name snapshot for its prompt_id. This is supplementary to the
 * History fallback — absence of the event API silently disables it.
 */
function installQueueCapture(): void {
  try {
    if (typeof comfyApi?.addEventListener !== "function") {
      console.info("[图片档案馆] 当前前端没有 api.addEventListener，Queue 名称捕获已禁用；" +
        "运行记录仍由 History 归档兜底。");
      return;
    }
    comfyApi.addEventListener("execution_start", (event: CustomEvent) => {
      const promptId = event?.detail?.prompt_id;
      if (typeof promptId === "string" && promptId) {
        void captureQueueSnapshot(promptId);
      }
    });
  } catch {
    /* capability probe only; never break the extension setup */
  }
}

comfyApp.registerExtension({
  name: "ImageArchive.Workbench",
  async setup() {
    ensureStyles();
    installQueueCapture();
    if (new URLSearchParams(window.location.search).get("image-archive") === "1") {
      openWorkspace();
    }
    if (!sidebarSupported()) {
      console.warn(
        "[图片档案馆] 当前 ComfyUI 前端没有 app.extensionManager.registerSidebarTab，" +
          "侧边栏入口已跳过；仍可在控制台执行 window.__imageArchiveOpen() 打开工作台。",
      );
      return;
    }
    comfyApp.extensionManager.registerSidebarTab({
      id: TAB_ID,
      title: "图片档案馆",
      tooltip: "浏览归档的历史生成图片、工作流与提示词",
      icon: "pi pi-images",
      type: "custom",
      render: (el: HTMLElement) => renderSidebar(el),
      destroy: () => unmountSidebar(),
    });
  },
});

// Console escape hatch for frontends without the sidebar API, and for debugging.
(window as unknown as Record<string, unknown>).__imageArchiveOpen = () => openWorkspace();
(window as unknown as Record<string, unknown>).__imageArchiveClose = () => closeWorkspace();

window.addEventListener("beforeunload", () => {
  if (isOpen()) closeWorkspace();
});
