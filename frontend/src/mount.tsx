import { createRoot, type Root } from "react-dom/client";

import { App } from "./App";
import { ensureStyles } from "./styles";

let host: HTMLDivElement | null = null;
let root: Root | null = null;

/** Open the workbench overlay. Repeat calls reuse the existing React root. */
export function openWorkspace(): void {
  ensureStyles();
  if (root) return;
  host = document.createElement("div");
  host.className = "ia-host";
  document.body.appendChild(host);
  root = createRoot(host);
  root.render(<App onClose={closeWorkspace} />);
}

/** Tear the overlay down completely: no listeners, no root, no leftover DOM. */
export function closeWorkspace(): void {
  if (root) {
    root.unmount();
    root = null;
  }
  host?.remove();
  host = null;
}

export function isOpen(): boolean {
  return root !== null;
}

/** Open the workbench in a fresh browser tab. The new tab re-loads ComfyUI,
 * detects the URL flag, and auto-opens the archive overlay. */
export function openInNewTab(): void {
  const url = new URL(window.location.href);
  url.searchParams.set("image-archive", "1");
  window.open(url.toString(), "_blank", "noopener,noreferrer");
}
