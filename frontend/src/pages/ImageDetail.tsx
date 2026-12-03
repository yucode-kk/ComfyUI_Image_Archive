import { useCallback, useMemo, useState } from "react";

import { api, type ImageDetail as ImageDetailData } from "../api";
import { downloadWorkflow, loadWorkflowToCanvas } from "../actions";
import { toast } from "../comfy";
import {
  Chip,
  CopyButton,
  Empty,
  ErrorBox,
  Field,
  Lightbox,
  NodeGraph,
  Section,
  Spinner,
  cx,
  fmtBytes,
  fmtDate,
  fmtRelative,
  sourceLabel,
  useAsync,
} from "../ui";

function sourceTag(field: string, sources: Record<string, string>): string | null {
  const source = sources[field];
  if (!source || source === "unknown") return null;
  return sourceLabel(source);
}

const SAMPLING_STATUS: Record<string, { label: string; tone: "good" | "warn" | "bad" }> = {
  complete: { label: "完整", tone: "good" },
  partial: { label: "部分", tone: "warn" },
  ambiguous: { label: "歧义", tone: "warn" },
  unavailable: { label: "未记录", tone: "bad" },
};

const SAMPLING_FIELD_LABELS: Record<string, string> = {
  seed: "Seed", steps: "Steps", cfg: "CFG", sampler: "Sampler",
  scheduler: "Scheduler", denoise: "Denoise",
};

function stageLine(stage: { node_type?: string; values?: Record<string, unknown>; extended?: Record<string, unknown> }): string {
  const values = Object.entries(stage.values ?? {})
    .filter(([, value]) => value !== null && value !== undefined && value !== "")
    .map(([key, value]) => `${SAMPLING_FIELD_LABELS[key] ?? key}=${String(value)}`);
  const extended = Object.entries(stage.extended ?? {})
    .filter(([, value]) => value !== null && value !== undefined && value !== "")
    .map(([key, value]) => `${key}=${String(value)}`);
  return [...values, ...extended].join(" · ") || "该阶段没有可解析字段";
}

function EnvironmentTable({ data }: { data: Record<string, unknown> | null }) {
  if (!data) return <Empty hint="归档任务没有 environment.json">未记录环境快照</Empty>;
  const rows: [string, unknown][] = [
    ["捕获时间", data.captured_at],
    ["归档器版本", data.archiver_version],
    ["操作系统", data.os],
    ["Python", data.python],
    ["ComfyUI", data.comfyui_version],
    ["PyTorch", data.pytorch_version],
    ["CUDA", data.cuda_version],
    ["前端版本", data.comfyui_frontend_version],
  ];
  const devices = Array.isArray(data.devices) ? (data.devices as Record<string, unknown>[]) : [];
  const git = (data.comfyui_git ?? null) as Record<string, unknown> | null;
  const nodes = Array.isArray(data.custom_nodes) ? (data.custom_nodes as Record<string, unknown>[]) : [];
  return (
    <div>
      <div className="ia-kv-grid">
        {rows.map(([label, value]) => (
          <Field key={label} label={label} value={value === null || value === undefined ? null : String(value)} />
        ))}
        {git?.commit ? <Field label="ComfyUI commit" value={String(git.commit).slice(0, 12)} mono /> : null}
      </div>
      {devices.length ? (
        <div style={{ marginTop: 8 }}>
          <div className="ia-section-title" style={{ marginBottom: 4 }}>
            设备
          </div>
          {devices.map((device, index) => (
            <Field
              key={index}
              label={`${String(device.type ?? "device")}:${String(device.index ?? index)}`}
              value={`${String(device.name ?? "")} · 显存 ${fmtBytes(Number(device.vram_total ?? 0))}`}
            />
          ))}
        </div>
      ) : null}
      <Field label="自定义节点快照" value={nodes.length ? `${nodes.length} 个` : null} />
    </div>
  );
}

export function ImageDetail({
  imageId,
  navIds = [],
  onBack,
  onOpen,
}: {
  imageId: number;
  navIds?: number[];
  onBack: () => void;
  onOpen: (id: number, navIds?: number[]) => void;
}) {
  const detail = useAsync<ImageDetailData>(() => api.image(imageId), [imageId]);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [tagDraft, setTagDraft] = useState("");
  const [graphOpen, setGraphOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const uiWorkflow = useMemo(() => detail.data?.workflows.find((item) => item.kind === "ui") ?? null, [detail.data]);
  const apiWorkflow = useMemo(() => detail.data?.workflows.find((item) => item.kind === "api") ?? null, [detail.data]);

  const graph = useAsync<Record<string, unknown> | null>(
    () => (graphOpen && uiWorkflow?.workflow_asset_id ? api.workflowFile(uiWorkflow.workflow_asset_id, "ui") : Promise.resolve(null)),
    [graphOpen, uiWorkflow?.workflow_asset_id],
  );

  const patch = useCallback(
    async (body: Record<string, unknown>, message: string) => {
      setBusy(true);
      try {
        await api.annotateImage(imageId, body);
        toast({ severity: "success", summary: message });
        detail.reload();
      } catch (error) {
        toast({
          severity: "error",
          summary: "保存失败",
          detail: error instanceof Error ? error.message : String(error),
        });
      } finally {
        setBusy(false);
      }
    },
    [imageId, detail],
  );

  if (detail.loading && !detail.data) return <Spinner label="读取图片详情…" />;
  if (detail.error) return <ErrorBox error={detail.error} onRetry={detail.reload} />;
  const image = detail.data;
  if (!image) return <Empty>图片不存在</Empty>;

  const original = image.file_url ?? "";
  const index = navIds.length ? navIds.indexOf(imageId) : -1;
  const prevId = index > 0 ? navIds[index - 1] : image.prev_id;
  const nextId = index >= 0 && index < navIds.length - 1 ? navIds[index + 1] : image.next_id;
  const sources = image.field_sources ?? {};
  const sampling = image.sampling ?? null;
  const samplingStatus = sampling?.status
    ?? (image.seed || image.steps || image.cfg || image.sampler ? "partial" : "unavailable");
  const samplingMeta = SAMPLING_STATUS[samplingStatus] ?? SAMPLING_STATUS.unavailable;
  const samplingSource = sampling?.source && sampling.source !== "unknown"
    ? sourceLabel(sampling.source)
    : sourceTag("seed", sources);
  const samplingMissing = sampling?.missing_fields ?? [];
  const samplingStages = sampling?.stages ?? [];

  return (
    <div>
      <div className="ia-page-head">
        <div style={{ minWidth: 0 }}>
          <button className="ia-btn ghost sm" onClick={onBack}>
            ← 返回图片库
          </button>
          <div className="ia-page-title ia-clamp1" title={image.filename} style={{ marginTop: 6 }}>
            {image.filename}
          </div>
          <div className="ia-page-sub">
            {image.width && image.height ? `${image.width}×${image.height}` : "尺寸未记录"} · {fmtBytes(image.size_bytes)} ·{" "}
            {image.format ?? "格式未记录"} · 归档 {fmtDate(image.archived_at)}
          </div>
        </div>
        <div className="ia-page-actions">
          <button
            className={cx("ia-icon-btn", image.favorite && "on")}
            title={image.favorite ? "取消收藏" : "收藏"}
            disabled={busy}
            onClick={() => void patch({ favorite: !image.favorite }, image.favorite ? "已取消收藏" : "已收藏")}
          >
            {image.favorite ? "★" : "☆"}
          </button>
          <CopyButton text={image.positive_prompt ?? ""} label="复制提示词" />
          <button
            className="ia-btn sm primary"
            disabled={!uiWorkflow || uiWorkflow.availability !== "available" || busy}
            onClick={() => uiWorkflow && void loadWorkflowToCanvas(uiWorkflow.workflow_asset_id)}
          >
            加载工作流
          </button>
          <button
            className="ia-btn sm ghost"
            disabled={busy}
            title="只解除工作流/运行与这张图的关联，不删除任何文件"
            onClick={async () => {
              if (!window.confirm("解除这张图与工作流/运行的关联？文件不会被删除，后续重新扫描可能再次关联。")) return;
              setBusy(true);
              try {
                await api.unlinkImage(imageId);
                toast({ severity: "success", summary: "已解除关联" });
                detail.reload();
              } catch (error) {
                toast({
                  severity: "error",
                  summary: "解除关联失败",
                  detail: error instanceof Error ? error.message : String(error),
                });
              } finally {
                setBusy(false);
              }
            }}
          >
            解除关联
          </button>
          <button
            className="ia-btn sm ghost"
            disabled={busy}
            title="永久删除这张图片的档案记录与相关副本"
            onClick={async () => {
              if (!window.confirm("永久删除这张图片？将清理档案馆副本、对应原始 output 和直接关联的 temp，不可撤销。")) return;
              setBusy(true);
              try {
                const preview = await api.deletionPreview([imageId]);
                const result = await api.deleteExecute(preview.job_id);
                const failed = result.failed ?? 0;
                toast({
                  severity: failed > 0 ? "error" : "success",
                  summary: failed > 0 ? `删除部分失败（${failed} 项）` : "已删除",
                });
                onBack();
              } catch (error) {
                toast({
                  severity: "error",
                  summary: "删除失败",
                  detail: error instanceof Error ? error.message : String(error),
                });
                setBusy(false);
              }
            }}
          >
            删除
          </button>
        </div>
      </div>

      <div className="ia-detail">
        <div className="ia-detail-stage">
          <div className="ia-stage">
            <img src={original} alt={image.filename} onClick={() => setLightbox(original)} />
          </div>
          <div className="ia-stage-nav">
            <button className="ia-btn sm" disabled={!prevId} onClick={() => prevId && onOpen(prevId, navIds)}>
              ← 上一张
            </button>
            <button className="ia-btn sm" disabled={!nextId} onClick={() => nextId && onOpen(nextId, navIds)}>
              下一张 →
            </button>
            <span className="ia-card-meta" style={{ marginLeft: "auto" }}>
              {image.siblings.length ? `同任务另有 ${image.siblings.length} 张` : "该任务只有这一张输出"}
            </span>
          </div>
          {image.siblings.length ? (
            <div className="ia-siblings">
              {image.siblings.map((id) => (
                <img
                  key={id}
                  src={`/image-archive/api/v1/images/${id}/thumbnail`}
                  alt={`图片 ${id}`}
                  onClick={() => onOpen(id, navIds)}
                  title={`打开图片 ${id}`}
                />
              ))}
            </div>
          ) : null}
          <div className="ia-card-meta">
            <span className="ia-mono">{image.archive_relpath}</span>
          </div>
        </div>

        <div className="ia-side">
          <Section title="基础信息">
            <Field label="文件名" value={image.filename} />
            <Field label="格式" value={image.format} />
            <Field label="分辨率" value={image.width && image.height ? `${image.width} × ${image.height}` : null} />
            <Field label="大小" value={fmtBytes(image.size_bytes)} />
            <Field label="生成时间" value={fmtDate(image.created_at)} />
            <Field label="归档时间" value={fmtDate(image.archived_at)} />
            <Field label="prompt_id" value={image.prompt_id} mono />
            <Field label="SHA-256" value={image.sha256} mono title={image.sha256 ?? undefined} />
            <Field label="归档状态" value={image.archive_status === "ok" ? "正常" : image.archive_status} />
          </Section>

          <Section
            title="提示词"
            actions={
              <>
                <CopyButton text={image.positive_prompt ?? ""} label="复制正向" />
                <CopyButton text={image.negative_prompt ?? ""} label="复制反向" />
              </>
            }
          >
            <div className="ia-card-meta">
              <span>字段来源</span>
              <span className="ia-source-tag">{sourceTag("positive", sources) ?? "未记录"}</span>
            </div>
            <div className="ia-prompt-body">{image.positive_prompt || "未记录"}</div>
            <div className="ia-card-meta" style={{ marginTop: 4 }}>
              <span>反向提示词</span>
              <span className="ia-source-tag">{sourceTag("negative", sources) ?? "未记录"}</span>
            </div>
            <div className="ia-prompt-body ia-prompt-neg">{image.negative_prompt || "未记录"}</div>
          </Section>

          <Section title="采样参数">
            <div className="ia-kv-grid">
              <Field label="Seed" value={image.seed} mono />
              <Field label="Steps" value={image.steps} />
              <Field label="CFG" value={image.cfg} />
              <Field label="Sampler" value={image.sampler} />
              <Field label="Scheduler" value={image.scheduler} />
              <Field label="Denoise" value={image.denoise} />
            </div>
            <div className="ia-card-meta">
              <span>参数状态</span>
              <Chip tone={samplingMeta.tone}>{samplingMeta.label}</Chip>
            </div>
            <div className="ia-card-meta">
              <span>参数来源</span>
              <span className="ia-source-tag">{samplingSource ?? "未记录"}</span>
            </div>
            {samplingMissing.length ? (
              <div className="ia-card-meta">
                <span>缺失字段</span>
                <span className="ia-source-tag">{samplingMissing.join("、")}</span>
              </div>
            ) : null}
            {samplingStatus === "ambiguous" ? (
              <div className="ia-prompt-body" style={{ fontSize: 11 }}>
                工作流中存在多条采样链，无法确定这张图属于哪一条，所以没有套用任何一组参数。
              </div>
            ) : null}
            {samplingStatus === "unavailable" ? (
              <div className="ia-prompt-body" style={{ fontSize: 11 }}>
                图片、通用元数据和 History API Graph 里都没有可确定的采样信息。
              </div>
            ) : null}
            {sampling?.sampler_node_id ? (
              <div className="ia-card-meta">
                <span>采样节点</span>
                <span className="ia-source-tag">
                  {sampling.sampler_node_type ?? "unknown"} #{sampling.sampler_node_id}
                  {sampling.node_id_source === "filename_prefix" ? "（按文件名前缀关联）" : ""}
                </span>
              </div>
            ) : null}
            {samplingStages.length > 1 ? (
              <div style={{ marginTop: 8 }}>
                <div className="ia-section-title" style={{ marginBottom: 4 }}>
                  多阶段采样（{samplingStages.length} 段）
                </div>
                {samplingStages.map((stage) => (
                  <div key={`${stage.node_id}-${stage.index}`} className="ia-field">
                    <dt style={{ minWidth: 0 }}>
                      第 {stage.index + 1} 段 · {stage.node_type} #{stage.node_id}
                    </dt>
                    <dd className="ia-mono" style={{ whiteSpace: "normal" }}>{stageLine(stage)}</dd>
                  </div>
                ))}
              </div>
            ) : null}
          </Section>

          <Section title={`模型引用 (${image.models.length})`} defaultOpen={image.models.length > 0}>
            {image.models.length === 0 ? (
              <Empty hint="归档 metadata 没有记录模型引用">未记录模型</Empty>
            ) : (
              image.models.map((model) => (
                <div key={`${model.role}-${model.name}`} className="ia-field">
                  <dt style={{ minWidth: 0 }}>
                    <div className="ia-clamp1" title={model.name}>
                      {model.name}
                    </div>
                    <div style={{ fontSize: 10, color: "#6f8bb0" }}>
                      {model.category ?? model.role} · {model.hash_status ?? "哈希未记录"}
                    </div>
                  </dt>
                  <dd className="ia-mono" title={model.sha256 ?? ""}>
                    {model.sha256 ? model.sha256.slice(0, 10) : "—"}
                  </dd>
                </div>
              ))
            )}
          </Section>

          <Section title={`输入素材 (${image.assets.length})`} defaultOpen={image.assets.length > 0}>
            {image.assets.length === 0 ? (
              <Empty hint="该任务没有复制输入素材，或归档时未记录">未记录输入素材</Empty>
            ) : (
              image.assets.map((asset) => (
                <div key={asset.name} className="ia-field">
                  <dt style={{ minWidth: 0 }}>
                    <div className="ia-clamp1" title={asset.name}>
                      {asset.name}
                    </div>
                    <div style={{ fontSize: 10, color: "#6f8bb0" }}>
                      {asset.role} · {fmtBytes(asset.size_bytes)} · {asset.status ?? "状态未记录"}
                    </div>
                  </dt>
                  <dd className="ia-mono">{asset.sha256 ? asset.sha256.slice(0, 10) : "—"}</dd>
                </div>
              ))
            )}
          </Section>

          <Section title="Workflow">
            <div className="ia-field">
              <dt>UI Workflow</dt>
              <dd>
                {uiWorkflow ? (
                  <Chip tone={uiWorkflow.availability === "available" ? "good" : "warn"}>
                    {uiWorkflow.availability === "available" ? "可用" : uiWorkflow.availability}
                  </Chip>
                ) : (
                  <Chip tone="warn">未记录</Chip>
                )}
              </dd>
            </div>
            <div className="ia-field">
              <dt>API Prompt Graph</dt>
              <dd>
                {apiWorkflow ? (
                  <Chip tone={apiWorkflow.availability === "available" ? "good" : "warn"}>
                    {apiWorkflow.availability === "available" ? "可用" : apiWorkflow.availability}
                  </Chip>
                ) : (
                  <Chip tone="warn">未记录</Chip>
                )}
              </dd>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button
                className="ia-btn sm primary"
                disabled={!uiWorkflow || uiWorkflow.availability !== "available"}
                onClick={() => uiWorkflow && void loadWorkflowToCanvas(uiWorkflow.workflow_asset_id)}
              >
                加载到画布
              </button>
              <button
                className="ia-btn sm"
                disabled={!uiWorkflow || uiWorkflow.availability !== "available"}
                onClick={() => uiWorkflow && setGraphOpen((value) => !value)}
              >
                {graphOpen ? "收起节点图" : "只读节点图"}
              </button>
              <button
                className="ia-btn sm"
                disabled={!uiWorkflow}
                onClick={() =>
                  uiWorkflow && void downloadWorkflow(uiWorkflow.workflow_asset_id, "ui", image.filename)
                }
              >
                下载 UI JSON
              </button>
              <button
                className="ia-btn sm"
                disabled={!apiWorkflow}
                onClick={() =>
                  apiWorkflow && void downloadWorkflow(apiWorkflow.workflow_asset_id, "api", image.filename)
                }
              >
                下载 API JSON
              </button>
            </div>
            {graphOpen ? (
              graph.loading ? (
                <Spinner label="读取工作流…" />
              ) : graph.error ? (
                <ErrorBox error={graph.error} onRetry={graph.reload} />
              ) : (
                <NodeGraph data={graph.data} height={300} />
              )
            ) : null}
          </Section>

          <Section title="Environment" defaultOpen={false}>
            <EnvironmentTable data={image.environment} />
          </Section>

          <Section title="Manifest" defaultOpen={false}>
            {!image.manifest?.files?.length ? (
              <Empty hint="归档目录没有 manifest.json 文件清单">未记录文件清单</Empty>
            ) : (
              image.manifest.files.map((file) => (
                <div key={file.path} className="ia-field">
                  <dt className="ia-clamp1" style={{ minWidth: 0 }} title={file.path}>
                    {file.path}
                  </dt>
                  <dd className="ia-mono" title={file.sha256}>
                    {fmtBytes(file.size_bytes)}
                  </dd>
                </div>
              ))
            )}
          </Section>

          <Section title="整理">
            <div className="ia-tagline">
              {image.tags.length === 0 ? (
                <span className="ia-missing">还没有标签</span>
              ) : (
                image.tags.map((name) => (
                  <span key={name} className="ia-tag">
                    {name}
                    <button
                      title="移除标签"
                      onClick={() =>
                        void patch(
                          { tags: image.tags.filter((item) => item !== name), tags_mode: "replace" },
                          "已移除标签",
                        )
                      }
                    >
                      ×
                    </button>
                  </span>
                ))
              )}
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <input
                className="ia-input"
                style={{ flex: 1 }}
                placeholder="新标签"
                value={tagDraft}
                onChange={(event) => setTagDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" || !tagDraft.trim()) return;
                  void patch({ tags: [...image.tags, tagDraft.trim()], tags_mode: "replace" }, "已添加标签");
                  setTagDraft("");
                }}
              />
              <button
                className="ia-btn sm"
                disabled={!tagDraft.trim()}
                onClick={() => {
                  void patch({ tags: [...image.tags, tagDraft.trim()], tags_mode: "replace" }, "已添加标签");
                  setTagDraft("");
                }}
              >
                添加
              </button>
            </div>
            <Field label="文件夹 ID" value={image.folder_id === null ? null : String(image.folder_id)} />
            <Field label="上次刷新" value={fmtRelative(new Date().toISOString())} />
          </Section>
        </div>
      </div>

      <Lightbox src={lightbox} onClose={() => setLightbox(null)} />
    </div>
  );
}
