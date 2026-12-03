/**
 * All plugin styles live in this string and are scoped under .ia-root, so the
 * ComfyUI shell is untouched. Injected once by ensureStyles().
 */
export const STYLES = `
.ia-root {
  --archive-bg: #090E1A;
  --archive-surface: #111A2B;
  --archive-raised: #17243A;
  --archive-border: #26364F;
  --archive-text: #E8F0FC;
  --archive-muted: #91A2BB;
  --archive-cyan: #39D8F2;
  --archive-violet: #9B7BFF;
  --archive-success: #35C98A;
  --archive-warning: #E9B65A;
  --archive-danger: #F07178;
  position: fixed; inset: 0; z-index: 9000;
  display: flex; flex-direction: column;
  background: var(--archive-bg); color: var(--archive-text);
  font: 13px/1.5 "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  text-align: left;
}
.ia-root *, .ia-root *::before, .ia-root *::after { box-sizing: border-box; }
.ia-root h1, .ia-root h2, .ia-root h3, .ia-root p { margin: 0; letter-spacing: 0; }
.ia-root button { font: inherit; color: inherit; cursor: pointer; }
.ia-root ::-webkit-scrollbar { width: 10px; height: 10px; }
.ia-root ::-webkit-scrollbar-thumb { background: #22304a; border-radius: 6px; }
.ia-root ::-webkit-scrollbar-track { background: transparent; }

/* top bar */
.ia-topbar { height: 56px; flex: 0 0 56px; display: flex; align-items: center; gap: 16px;
  padding: 0 16px; background: var(--archive-surface); border-bottom: 1px solid var(--archive-border); }
.ia-brand { display: flex; align-items: center; gap: 10px; min-width: 208px; }
.ia-brand-mark { width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center;
  background: linear-gradient(135deg, rgba(57,216,242,.18), rgba(155,123,255,.22));
  border: 1px solid #2b3f5e; color: var(--archive-cyan); font-size: 14px; }
.ia-brand-title { font-size: 14px; font-weight: 600; }
.ia-brand-sub { font-size: 10.5px; color: var(--archive-muted); }
.ia-search { position: relative; flex: 1 1 auto; max-width: 560px; }
.ia-search input { width: 100%; height: 32px; padding: 0 12px 0 30px; border-radius: 8px;
  background: #0c1524; border: 1px solid var(--archive-border); color: var(--archive-text); outline: none; }
.ia-search input:focus { border-color: #3a5d80; box-shadow: 0 0 0 3px rgba(57,216,242,.10); }
.ia-search-icon { position: absolute; left: 10px; top: 8px; color: var(--archive-muted); font-size: 12px; }
.ia-search-pop { position: absolute; z-index: 30; top: 38px; left: 0; right: 0; max-height: 60vh; overflow: auto;
  background: var(--archive-raised); border: 1px solid var(--archive-border); border-radius: 10px;
  box-shadow: 0 18px 40px rgba(2,6,14,.55); padding: 6px; }
.ia-search-group { padding: 6px 8px 3px; font-size: 10.5px; color: var(--archive-muted); text-transform: uppercase; letter-spacing: .08em; }
.ia-search-hit { display: flex; gap: 8px; align-items: center; padding: 7px 8px; border-radius: 7px; cursor: pointer; }
.ia-search-hit:hover { background: #1d2c44; }
.ia-search-hit img { width: 34px; height: 34px; object-fit: cover; border-radius: 6px; background: #0a1220; }
.ia-top-actions { display: flex; align-items: center; gap: 8px; margin-left: auto; }

/* shell */
.ia-shell { flex: 1 1 auto; display: flex; min-height: 0; }
.ia-sidebar { width: 224px; flex: 0 0 224px; display: flex; flex-direction: column; gap: 4px;
  padding: 12px 10px; background: var(--archive-surface); border-right: 1px solid var(--archive-border); }
.ia-nav { display: flex; align-items: center; gap: 10px; height: 36px; padding: 0 10px; border: 1px solid transparent;
  border-radius: 8px; background: transparent; color: var(--archive-muted); text-align: left; width: 100%; }
.ia-nav:hover { background: #16233a; color: var(--archive-text); }
.ia-nav.on { background: linear-gradient(90deg, rgba(57,216,242,.14), rgba(155,123,255,.08));
  border-color: #2c4460; color: var(--archive-text); box-shadow: inset 2px 0 0 var(--archive-cyan); }
.ia-nav-icon { width: 18px; text-align: center; font-size: 13px; opacity: .9; }
.ia-nav-count { margin-left: auto; font-size: 11px; color: var(--archive-muted); font-variant-numeric: tabular-nums; }
.ia-sidebar-foot { margin-top: auto; padding: 10px; border-top: 1px solid #1d2b42; font-size: 10.5px;
  color: var(--archive-muted); display: flex; flex-direction: column; gap: 4px; }
.ia-main { flex: 1 1 auto; min-width: 0; overflow: auto; position: relative; }
.ia-main-inner { padding: 18px 20px 40px; min-height: 100%; }

/* primitives */
.ia-chip { display: inline-flex; align-items: center; gap: 6px; height: 22px; padding: 0 8px; border-radius: 999px;
  border: 1px solid var(--archive-border); background: #0e1929; color: var(--archive-muted); font-size: 11px; white-space: nowrap; }
.ia-chip.good { color: #7ee0b4; border-color: #23624a; background: rgba(53,201,138,.08); }
.ia-chip.warn { color: var(--archive-warning); border-color: #5c4726; background: rgba(233,182,90,.08); }
.ia-chip.bad { color: var(--archive-danger); border-color: #5e2b33; background: rgba(240,113,120,.08); }
.ia-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--archive-muted); }
.ia-dot.good { background: var(--archive-success); box-shadow: 0 0 0 3px rgba(53,201,138,.14); }
.ia-dot.warn { background: var(--archive-warning); box-shadow: 0 0 0 3px rgba(233,182,90,.14); }
.ia-dot.bad { background: var(--archive-danger); box-shadow: 0 0 0 3px rgba(240,113,120,.14); }
.ia-btn { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 11px; border-radius: 7px;
  border: 1px solid var(--archive-border); background: #132033; color: var(--archive-text); font-size: 12px; }
.ia-btn:hover { border-color: #3a5578; background: #172741; }
.ia-btn:disabled { opacity: .45; cursor: not-allowed; }
.ia-btn.primary { border-color: #2c6b83; background: rgba(57,216,242,.14); color: #b8f2ff; }
.ia-btn.primary:hover { background: rgba(57,216,242,.2); }
.ia-btn.ghost { background: transparent; border-color: transparent; color: var(--archive-muted); }
.ia-btn.ghost:hover { color: var(--archive-text); background: #16233a; }
.ia-btn.danger { color: #ffb3b8; border-color: #5e2b33; background: rgba(240,113,120,.08); }
.ia-btn.sm { height: 24px; padding: 0 8px; font-size: 11px; }
.ia-icon-btn { width: 30px; height: 30px; display: grid; place-items: center; border-radius: 7px;
  border: 1px solid var(--archive-border); background: #132033; }
.ia-icon-btn:hover { border-color: #3a5578; }
.ia-icon-btn.on { color: var(--archive-warning); border-color: #5c4726; background: rgba(233,182,90,.1); }
.ia-field { display: flex; justify-content: space-between; gap: 12px; padding: 5px 0; border-bottom: 1px dashed #1b2a41; font-size: 12px; }
.ia-field:last-child { border-bottom: 0; }
.ia-field dt { color: var(--archive-muted); flex: 0 0 auto; }
.ia-field dd { margin: 0; text-align: right; word-break: break-word; min-width: 0; }
.ia-missing { color: #6f7f99; font-style: italic; }
.ia-mono { font-family: "Cascadia Code", Consolas, "SF Mono", monospace; font-size: 11.5px; }
.ia-clamp1 { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ia-clamp2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ia-clamp4 { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }

/* page chrome */
.ia-page-head { display: flex; align-items: flex-end; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
.ia-page-title { font-size: 19px; font-weight: 600; }
.ia-page-sub { color: var(--archive-muted); font-size: 11.5px; margin-top: 2px; }
.ia-page-actions { margin-left: auto; display: flex; gap: 8px; align-items: center; }
.ia-section { background: var(--archive-surface); border: 1px solid var(--archive-border); border-radius: 12px; padding: 14px; margin-bottom: 14px; }
.ia-section-head { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.ia-section-title { font-size: 12px; font-weight: 600; letter-spacing: .04em; color: #c8d6ea; }
.ia-section-head .ia-btn { margin-left: auto; }
.ia-cols { display: grid; gap: 14px; }
.ia-empty { padding: 26px 12px; text-align: center; color: var(--archive-muted); font-size: 12px;
  border: 1px dashed #24344d; border-radius: 10px; background: #0c1421; }
.ia-error { padding: 10px 12px; border-radius: 8px; border: 1px solid #5e2b33; background: rgba(240,113,120,.08);
  color: #ffc2c6; font-size: 12px; margin-bottom: 12px; }
.ia-loading { display: flex; align-items: center; gap: 8px; color: var(--archive-muted); font-size: 12px; padding: 18px; }
.ia-spin { width: 13px; height: 13px; border-radius: 50%; border: 2px solid #2a3c57; border-top-color: var(--archive-cyan);
  animation: ia-spin .8s linear infinite; }
@keyframes ia-spin { to { transform: rotate(360deg); } }
.ia-toast { position: fixed; right: 22px; bottom: 22px; z-index: 9500; max-width: 380px;
  padding: 10px 13px; border-radius: 9px; background: #172741; border: 1px solid #35507a;
  box-shadow: 0 16px 36px rgba(2,6,14,.6); font-size: 12px; }
.ia-toast.bad { border-color: #6b3038; background: #2a1620; color: #ffc2c6; }

/* stats */
.ia-stats { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; }
.ia-stat { background: var(--archive-raised); border: 1px solid var(--archive-border); border-radius: 10px; padding: 10px 12px; }
.ia-stat-label { color: var(--archive-muted); font-size: 10.5px; }
.ia-stat-value { font-size: 24px; font-weight: 600; font-variant-numeric: tabular-nums; margin-top: 2px; }
.ia-stat-hint { color: #6f7f99; font-size: 10px; margin-top: 2px; }

/* dashboard */
.ia-dash-grid { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: 14px; align-items: start; }
.ia-wf-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.ia-wf-card { background: var(--archive-raised); border: 1px solid var(--archive-border); border-radius: 10px;
  padding: 10px; display: flex; flex-direction: column; gap: 8px; min-height: 132px; }
.ia-wf-card:hover { border-color: #37516f; }
.ia-wf-name { font-size: 12px; font-weight: 600; }
.ia-wf-cover { width: 100%; height: 120px; overflow: hidden; border-radius: 8px; border: 1px solid var(--archive-border); background: #0a1220; padding: 0; cursor: pointer; }
.ia-wf-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ia-wf-meta { color: var(--archive-muted); font-size: 10.5px; display: flex; gap: 8px; flex-wrap: wrap; }
.ia-wf-actions { margin-top: auto; display: flex; gap: 6px; }
.ia-prompt-card { background: var(--archive-raised); border: 1px solid var(--archive-border); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; gap: 6px; }
.ia-thumb-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px; }
.ia-thumb { position: relative; border-radius: 8px; overflow: hidden; border: 1px solid var(--archive-border);
  background: #0a1220; aspect-ratio: 2 / 3; cursor: pointer; }
.ia-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .25s ease; }
.ia-thumb:hover img { transform: scale(1.03); }
.ia-thumb-badge { position: absolute; inset: auto 0 0 0; padding: 12px 7px 5px; font-size: 10px; color: #dbe7f7;
  background: linear-gradient(180deg, transparent, rgba(3,7,14,.85)); }

/* gallery */
.ia-toolbar { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 12px; }
.ia-input, .ia-select { height: 30px; padding: 0 9px; border-radius: 7px; background: #0c1524;
  border: 1px solid var(--archive-border); color: var(--archive-text); font-size: 12px; outline: none; }
.ia-input:focus, .ia-select:focus { border-color: #3a5d80; }
.ia-input.search { width: 260px; }
.ia-filterbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 10px 12px;
  border: 1px solid var(--archive-border); background: var(--archive-surface); border-radius: 10px; margin-bottom: 12px; }
.ia-filterbar label { display: flex; align-items: center; gap: 6px; color: var(--archive-muted); font-size: 11px; }
.ia-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; }
.ia-timeline-day { display: flex; flex-direction: column; gap: 10px; }
.ia-timeline-head { display: flex; align-items: center; gap: 8px; }
.ia-timeline-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--archive-cyan); flex: none; }
.ia-timeline-label { font-size: 12.5px; font-weight: 600; color: var(--archive-text); }
.ia-card { background: var(--archive-raised); border: 1px solid var(--archive-border); border-radius: 10px; overflow: hidden; display: flex; flex-direction: column; }
.ia-card:hover { border-color: #37516f; box-shadow: 0 8px 24px rgba(3,8,18,.45); }
.ia-card-media { position: relative; background: #080f1a; display: grid; place-items: center; aspect-ratio: 2 / 3; cursor: pointer; }
.ia-card-media img { max-width: 100%; max-height: 100%; object-fit: contain; display: block; }
.ia-card-hover { position: absolute; top: 6px; right: 6px; display: flex; gap: 4px; opacity: 0; transition: opacity .15s; }
.ia-card:hover .ia-card-hover, .ia-card.selected .ia-card-hover { opacity: 1; }
.ia-card-hover .ia-icon-btn { width: 26px; height: 26px; background: rgba(9,15,26,.82); backdrop-filter: blur(4px); }
.ia-card-body { padding: 8px 9px 9px; display: flex; flex-direction: column; gap: 3px; border-top: 1px solid #1c2b42; }
.ia-card-name { font-size: 11.5px; }
.ia-card-meta { color: var(--archive-muted); font-size: 10.5px; display: flex; gap: 8px; flex-wrap: wrap; }
.ia-card.selected { border-color: var(--archive-cyan); box-shadow: 0 0 0 2px rgba(57,216,242,.22); }
.ia-check { position: absolute; top: 6px; left: 6px; width: 20px; height: 20px; border-radius: 5px;
  border: 1px solid #466184; background: rgba(9,15,26,.8); display: grid; place-items: center; font-size: 11px; color: var(--archive-cyan); }
.ia-check.on { background: rgba(57,216,242,.2); border-color: var(--archive-cyan); }
.ia-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.ia-table th { text-align: left; font-weight: 500; color: var(--archive-muted); font-size: 10.5px;
  padding: 7px 9px; border-bottom: 1px solid var(--archive-border); text-transform: uppercase; letter-spacing: .05em; }
.ia-table td { padding: 7px 9px; border-bottom: 1px solid #182638; }
.ia-table tr:hover td { background: #141f33; }
.ia-pager { display: flex; align-items: center; gap: 8px; justify-content: flex-end; margin-top: 12px; color: var(--archive-muted); font-size: 11.5px; }
.ia-view-switch { display: flex; }
.ia-view-switch .ia-btn { border-radius: 0; margin-left: -1px; }
.ia-view-switch .ia-btn:first-child { border-radius: 7px 0 0 7px; margin-left: 0; }
.ia-view-switch .ia-btn:last-child { border-radius: 0 7px 7px 0; }
.ia-view-switch .ia-btn.primary { position: relative; z-index: 1; }
.ia-bulkbar { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; flex-wrap: wrap; gap: 8px;
  padding: 8px 12px; margin-bottom: 10px; border: 1px solid #2c6b83; background: var(--archive-surface);
  border-radius: 9px; font-size: 11.5px; box-shadow: 0 6px 18px rgba(3,8,18,.35); }
.ia-bulk-count { font-weight: 600; color: var(--archive-text); min-width: 74px; }
.ia-bulk-sep { width: 1px; height: 18px; background: var(--archive-border); }
.ia-bulk-group { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.ia-bulk-right { margin-left: auto; display: flex; align-items: center; gap: 8px; }
.ia-card.selecting .ia-card-media { cursor: cell; }
.ia-card.selecting .ia-check { width: 22px; height: 22px; }
.ia-table tr.selecting { cursor: pointer; }
.ia-table tr.selected td { background: rgba(57,216,242,.08); }

/* detail */
.ia-detail { display: grid; grid-template-columns: minmax(0, 1fr) 400px; gap: 16px; align-items: start; }
.ia-detail-stage { background: #070d17; border: 1px solid var(--archive-border); border-radius: 12px; padding: 10px;
  display: flex; flex-direction: column; gap: 10px; min-height: 420px; position: sticky; top: 12px; }
.ia-stage { position: relative; display: grid; place-items: center; min-height: 380px; background:
  radial-gradient(circle at 50% 30%, rgba(57,216,242,.05), transparent 60%), #060b14; border-radius: 8px; overflow: hidden; }
.ia-stage img { max-width: 100%; max-height: 66vh; object-fit: contain; cursor: zoom-in; display: block; }
.ia-stage.zoomed img { cursor: zoom-out; transform: scale(1.35); }
.ia-stage-nav { display: flex; align-items: center; gap: 8px; }
.ia-siblings { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; }
.ia-siblings img { width: 54px; height: 54px; object-fit: cover; border-radius: 6px; border: 1px solid var(--archive-border); cursor: pointer; }
.ia-side { display: flex; flex-direction: column; gap: 12px; }
.ia-group { background: var(--archive-surface); border: 1px solid var(--archive-border); border-radius: 11px; overflow: hidden; }
.ia-group-head { display: flex; align-items: center; gap: 8px; padding: 9px 11px; font-size: 11.5px; font-weight: 600;
  color: #c8d6ea; background: #0f1a2b; border-bottom: 1px solid #1c2b42; user-select: none; }
.ia-group-head .ia-btn { margin-left: auto; }
.ia-group-body { padding: 9px 11px 11px; display: flex; flex-direction: column; gap: 8px; }
.ia-prompt-body { font-size: 12px; color: #d6e3f5; background: #0c1626; border: 1px solid #1c2b42;
  border-radius: 8px; padding: 8px 9px; max-height: 170px; overflow: auto; white-space: pre-wrap; word-break: break-word; }
.ia-source-tag { font-size: 10px; color: #6f8bb0; border: 1px solid #24374f; border-radius: 5px; padding: 0 5px; }
.ia-tagline { display: flex; flex-wrap: wrap; gap: 5px; }
.ia-tag { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; padding: 2px 7px; border-radius: 999px;
  border: 1px solid #2b405c; background: #12203300; color: #a9bdd8; }
.ia-tag button { border: 0; background: none; color: #7d90ac; padding: 0; font-size: 11px; line-height: 1; }
.ia-lightbox { position: fixed; inset: 0; z-index: 9600; background: rgba(3,7,14,.94); display: grid; place-items: center; cursor: zoom-out; }
.ia-lightbox img { max-width: 96vw; max-height: 94vh; object-fit: contain; }
.ia-dialog { background: var(--archive-raised); border: 1px solid var(--archive-border); border-radius: 12px;
  padding: 16px; max-width: 760px; width: 92vw; max-height: 88vh; display: flex; flex-direction: column; cursor: default; }
.ia-dialog-body { overflow: auto; display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
.ia-dialog-thumb { width: 48px; height: 64px; object-fit: cover; border-radius: 6px; border: 1px solid var(--archive-border); }
.ia-split { display: grid; grid-template-columns: minmax(0, 380px) minmax(0, 1fr); gap: 14px; align-items: start; }
.ia-graph { width: 100%; height: 380px; background: #080f1a; border: 1px solid #1c2b42; border-radius: 9px; }
.ia-node-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 6px; font-size: 11px; }
.ia-node { border: 1px solid #22344d; border-radius: 7px; padding: 5px 7px; background: #0e1929; }
.ia-node-id { color: var(--archive-muted); font-size: 10px; }
.ia-kv-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 16px; }
.ia-pre { font: 11px/1.5 "Cascadia Code", Consolas, monospace; background: #0a1220; border: 1px solid #1c2b42;
  border-radius: 8px; padding: 8px; max-height: 240px; overflow: auto; white-space: pre-wrap; word-break: break-all; }
.ia-link { color: var(--archive-cyan); cursor: pointer; text-decoration: none; background: none; border: 0; padding: 0; font-size: inherit; }
.ia-link:hover { text-decoration: underline; }
.ia-prompt-masonry { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; }
.ia-prompt-text { font-size: 12px; color: #d6e3f5; white-space: pre-wrap; max-height: 128px; overflow: auto; word-break: break-word; }
.ia-prompt-cover { height: 132px; overflow: hidden; border-radius: 8px; border: 1px solid var(--archive-border); cursor: pointer; background: #0a1220; }
.ia-prompt-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ia-prompt-title { color: #e6f0fc; font-size: 13px; font-weight: 600; text-align: left; }
.ia-prompt-title-edit { display: flex; gap: 6px; }
.ia-prompt-title-edit .ia-input { min-width: 0; flex: 1; }
.ia-prompt-neg { color: #a9b3c4; }
.ia-badge-count { font-variant-numeric: tabular-nums; color: var(--archive-muted); font-size: 10.5px; }

/* sidebar tab panel */
.ia-root-panel { position: static; inset: auto; z-index: auto; display: block; background: transparent;
  color: var(--archive-text); font: 13px/1.5 "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; }
.ia-panel { display: flex; flex-direction: column; gap: 10px; padding: 12px; }
.ia-panel-head { display: flex; align-items: center; gap: 9px; }
.ia-panel-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.ia-panel-value { font-size: 19px; font-weight: 600; font-variant-numeric: tabular-nums; }
.ia-panel .ia-chip { align-self: flex-start; }
.ia-panel .ia-loading { padding: 6px 0; }
.ia-panel .ia-error { font-size: 11px; }

/* responsive */
@media (max-width: 1280px) {
  .ia-detail { grid-template-columns: minmax(0, 1fr) 350px; }
  .ia-thumb-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .ia-wf-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ia-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 1024px) {
  .ia-sidebar { width: 64px; flex-basis: 64px; padding: 10px 8px; }
  .ia-nav span.ia-nav-text, .ia-nav-count, .ia-sidebar-foot { display: none; }
  .ia-nav { justify-content: center; padding: 0; }
  .ia-brand { min-width: 44px; }
  .ia-brand-text { display: none; }
  .ia-dash-grid { grid-template-columns: minmax(0, 1fr); }
  .ia-detail { grid-template-columns: minmax(0, 1fr); }
}
`;

let injected = false;

export function ensureStyles(doc: Document = document): void {
  if (injected || doc.getElementById("image-archive-styles")) {
    injected = true;
    return;
  }
  const style = doc.createElement("style");
  style.id = "image-archive-styles";
  style.textContent = STYLES;
  doc.head.appendChild(style);
  injected = true;
}
