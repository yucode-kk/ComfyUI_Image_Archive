# ComfyUI Image Archive · 图片档案馆

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-%3E%3D3.10-green.svg)](pyproject.toml)
[![Frontend](https://img.shields.io/badge/React-19-61dafb.svg)](frontend/package.json)

把 ComfyUI 的历史生成结果自动归档成可检索的资产库，并在 ComfyUI 侧边栏提供一个完整的「图片档案馆」工作台。原图、提示词、工作流、模型引用，以及**逐图片的采样参数**，全部落进本地 SQLite 目录库，随 ComfyUI 自己的 aiohttp 一起服务——不额外起进程、不额外开端口、不占 GPU。

---

## 它解决什么问题

ComfyUI 原生的 `output/` 是一堆扁平文件：提示词和工作流塞在 PNG 元数据里，想要「上次那张图用了哪个 LoRA、什么 seed、什么采样器」只能一张张翻。这个插件把生成结果按任务归档，再索引成一个可以搜索、筛选、对比、回溯的目录库，让你：

- 按提示词、模型、采样参数、工作流搜索历史图片；
- 一眼看清每张图各自的 seed / steps / cfg / sampler / denoise，而不是「这个任务大概用了什么参数」；
- 追踪同一个工作流的版本演进和每次运行；
- 安全地清理不要的图，而不是在 output 里手删还怕误伤。

## 功能特性

- **自动归档**：监听 ComfyUI History，把每次生成整理成独立档案——原图、元数据、`workflow.json`、`workflow_api.json`、被引用的输入素材副本、运行环境快照和 `manifest.json`（含 SHA-256 清单）。
- **逐图片采样参数**：多级回退提取 seed/steps/cfg/sampler/scheduler/denoise 等，支持拆分式采样（RandomNoise / CFGGuider / KSamplerSelect / BasicScheduler / SamplerCustomAdvanced）按连接关系映射。
- **逻辑工作流与版本**：用规范化哈希识别「是不是同一个工作流」。移动节点、缩放画布、改采样参数不产生新版本；换 Checkpoint/LoRA、增删节点、改连接才产生新版本。
- **目录库索引**：归档目录 → SQLite catalog，增量扫描、版本触发重解析、全文搜索，索引可随时重建。
- **前端工作台**：侧边栏 tab + 宽幅 overlay，Gallery / Dashboard / Workflows / Prompts / Reviews 五个页面。
- **元数据审核队列**：无法自动判定或存在冲突的参数进入 Needs Review，人工确认 / 标记不可恢复 / 忽略，并支持字段级锁定。
- **安全删除**：删除前预检生成清单，执行幂等；每项做 SHA-256 指纹校验 + 路径越界防护；永不删除 `input/`，只有直接关联证据的 temp 才会被清理。
- **轻量备份**：基于 SQLite Online Backup API 的目录库备份/恢复，daily/weekly 保留策略，恢复前自动再备份一次。
- **零额外依赖服务**：所有 API 都挂在 ComfyUI 自己的 aiohttp 上，运行时只额外依赖 Pillow。

## 工作原理

```
ComfyUI History ──▶ archive_engine/archiver.py      轮询、下载、同步计算哈希
                          │
                          ▼
        ComfyUI_Archive/YYYY-MM-DD/HHMMSS_<prompt_id>/
           outputs/  assets/  workflow.json  workflow_api.json
           universal_metadata.json  metadata.json  manifest.json
                          │
        catalog/scanner.py                          增量扫描 + 版本触发重解析
                          │
                          ▼
        catalog.sqlite3   images / workflows / workflow_runs / prompts ...
                          │
        routes/*.py + frontend/*（React 19 + Vite）  ──▶  侧边栏「图片档案馆」
```

归档器（`archive_engine/archiver.py`）只使用 Python 标准库，通过 ComfyUI 的 History/Queue API 工作，空闲时低频率轮询，队列运行时自动提速，模型哈希放在空闲时分块计算，不阻塞生成。

## 安装

1. 把整个 `ComfyUI_Image_Archive/` 目录放到 `ComfyUI/custom_nodes/` 下：

   ```text
   ComfyUI/custom_nodes/ComfyUI_Image_Archive/
   ```

2. 确认插件能拿到归档引擎的配置文件（见下方「配置」）。

3. 重启 ComfyUI。侧边栏会出现「图片档案馆」；没有侧边栏 API 的旧前端可在控制台执行 `window.__imageArchiveOpen()` 打开工作台。

4. （推荐）配合 [ComfyUI_SaveImageWithMetaDataUniversal](https://github.com/xxmjskxx/ComfyUI_SaveImageWithMetaDataUniversal) 使用，让工作流在生成时就把复杂节点的参数写进图片元数据；也可以直接在 ComfyUI Manager 搜索 `Save Image with Metadata Universal` 安装。建议保存格式用 PNG，并开启 `save_workflow_image`。

### 升级

升级到新版本时无需手工迁移：`NORMALIZER_VERSION` 变化会让索引器重新解析每个归档，但不会重拷原图、不重建缩略图、不动收藏/标签/文件夹。

## 配置

插件需要一个「归档引擎配置」来知道归档目录、ComfyUI 地址、轮询频率等。它通过 `plugin_config.json` 的 `archive_config_path` 指定，或用环境变量 `COMFYUI_IMAGE_ARCHIVE_CONFIG` 覆盖。

`plugin_config.json`（位于插件目录）：

```json
{
  "archive_config_path": "../ComfyUI_Archive_Tools_v2/config.json",
  "auto_start_archiver": true,
  "scan_interval_seconds": 30,
  "workspace_mode": "overlay"
}
```

归档引擎配置的最小示例（`archive_config_path` 指向的文件）：

```json
{
  "portable_root": "..",
  "comfyui_root": "ComfyUI",
  "server_url": "http://127.0.0.1:8188",
  "archive_root": "../ComfyUI_Archive",
  "models_root": "models",
  "input_root": "input",
  "additional_model_roots": ["D:/ComfyUI-Models"],
  "history_limit": 50,
  "poll_seconds_idle": 10,
  "poll_seconds_busy": 3,
  "copy_input_assets": true,
  "hash_outputs": true,
  "hash_assets": true,
  "hash_missing_models_when_idle": true,
  "environment_refresh_hours": 24,
  "snapshot_custom_nodes": true,
  "archive_existing_on_first_run": false
}
```

关键字段说明：

| 字段 | 含义 |
|---|---|
| `archive_root` | 归档根目录，档案按日期子目录存放 |
| `additional_model_roots` | 模型不在 `ComfyUI/models` 时的额外根目录列表 |
| `copy_input_assets` | 是否复制工作流引用且位于 `ComfyUI/input` 内的输入素材 |
| `archive_existing_on_first_run` | 首次启动是否回溯归档旧 History（默认 `false`，只归档之后的新任务） |
| `hash_missing_models_when_idle` | 缺失哈希的模型是否只在 ComfyUI 空闲时分块计算 |

## 采样参数

每张归档图片在 `metadata.json` 的 `outputs[]` 里有自己的 `sampling_parameters`：

```json
{
  "seed": 424242, "steps": 8, "cfg": 4.5,
  "sampler": "euler_ancestral", "scheduler": "normal", "denoise": 1.0,
  "source": "image_prompt_graph",
  "status": "complete",
  "node_ids": ["5"],
  "missing_fields": [],
  "stages": []
}
```

- `status`：`complete`（六项齐全）/ `partial`（缺字段但已记录已有值）/ `ambiguous`（多条采样链无法归属）/ `unavailable`（确实无法确定）。
- `source`：`image_universal_metadata`、`image_prompt_graph`、`history_api_graph`、`task_universal_fallback`、`unknown`；`fields` 记录每个字段各自的来源。
- 高级参数（`noise_seed`、`start_at_step`、`end_at_step`、`add_noise`、`return_with_leftover_noise`、`sampler_node_type`、`sampler_node_id`、`node_inputs`）与 `stages` 一并保留。

提取优先级（逐字段回退，低优先级不覆盖已有值）：

1. `metadata.json` 里该输出自己的 `sampling_parameters`
2. 该图片在 `universal_metadata.json` 里的记录
3. 原图内嵌的通用元数据
4. 原图内嵌的 ComfyUI `prompt` Graph
5. 任务的 `workflow_api.json`，按输出节点追溯上游采样节点
6. 只有单输出任务才允许的整体回退

## 回填历史归档

```bash
# 预览：只统计，不写入
python tools/backfill_sampling.py --dry-run

# 正式回填：补写 metadata.json（原子写 + 刷新 manifest），并重建目录索引
python tools/backfill_sampling.py

# 只补 metadata.json，不动索引
python tools/backfill_sampling.py --no-index

# 指定别的归档目录 / 目录库
python tools/backfill_sampling.py --archive-root "E:/ComfyUI_Archive" --db "E:/ComfyUI_Archive/.image_archive/catalog.sqlite3"
```

回填只补缺失的 `sampling_parameters`，已有值不覆盖，原图二进制不重写、不重新哈希。

## API

所有接口挂在 ComfyUI 自己的 aiohttp 上，前缀 `/image-archive/api/v1`。写操作校验同源（拒绝跨站写入），错误统一返回 `{"error": {"code": ..., "message": ...}}`。

| 模块 | 路径 | 说明 |
|---|---|---|
| dashboard | `GET /dashboard`、`GET /search` | 健康状态、聚合统计、全局搜索 |
| images | `GET /images`、`GET /images/{id}`、`GET /images/{id}/file` | 图片列表、详情、二进制交付 |
| workflows | `GET /workflows`、`GET /workflows/{id}` | 工作流库、详情、加载到画布 |
| prompts | `GET /prompts` | 提示词库 |
| indexing | `GET/POST /indexing/...` | 标签/文件夹管理与手动重建索引 |
| backups | `GET/POST /admin/backups`、`POST /admin/backups/{id}/restore` | 备份列表、手动备份、恢复 |
| queue | `POST /queue/capture` | 前端 Queue 捕获的运行记录注册 |
| reviews | `GET /reviews`、`PATCH /reviews/{id}`、`POST /reviews/batch` | 元数据审核队列 |
| deletion | `POST /images/delete/preview`、`POST /images/delete`、`GET /deletions/{job_id}`、`POST /images/{id}/unlink` | 安全删除预检/执行/进度/解除关联 |

## 目录结构

```text
ComfyUI_Image_Archive/
├─ __init__.py                 # 插件入口：注册路由、启动运行时（失败不阻断 ComfyUI 启动）
├─ plugin_runtime.py           # 配置发现、目录库迁移、索引线程、归档 worker 线程
├─ archive_engine/             # 归档引擎
│  ├─ archiver.py              #   History 轮询、下载、metadata/manifest 原子写入
│  ├─ archiver_core.py         #   零依赖的 PNG/JPEG/WebP 元数据读取器
│  ├─ sampling.py              #   采样参数提取（图谱遍历、优先级合并、状态判定）
│  └─ parsers/                 #   模块化采样解析器（registry / adapter / 原生节点）
├─ catalog/                    # SQLite 目录库
│  ├─ database.py              #   schema 与连接
│  ├─ migrations.py            #   schema 迁移
│  ├─ scanner.py               #   增量扫描 / 版本触发重解析
│  ├─ normalizer.py            #   归档目录 → 目录库行
│  ├─ workflow_identity.py     #   规范化哈希（逻辑工作流身份）
│  ├─ backup.py                #   目录库备份 / 恢复 / 保留策略
│  ├─ fs_guard.py              #   路径越界与指纹校验
│  └─ backfill.py              #   历史回填
├─ routes/                     # HTTP 接口（/image-archive/api/v1）
├─ web/                        # 前端构建产物（ComfyUI 从这里加载）
│  └─ archive.js
├─ frontend/                   # 前端源码（React 19 + TypeScript + Vite）
│  └─ src/pages/               #   Gallery / Dashboard / Workflows / Prompts / Reviews
├─ tools/                      # 独立脚本（如采样参数回填）
├─ tests/                      # 后端测试与 fixtures
├─ plugin_config.json
└─ pyproject.toml
```

## 开发

```bash
# 后端测试（插件目录下）
python -m unittest discover -s tests -t .

# 前端构建（输出到 web/archive.js）
cd frontend && npm install && npm run build
```

后端不导入 torch、不跑推理，测试可直接在插件目录运行。当前后端测试基线：**167 项通过，2 项跳过**。

## 相关项目

- [ComfyUI_SaveImageWithMetaDataUniversal](https://github.com/xxmjskxx/ComfyUI_SaveImageWithMetaDataUniversal) —— 推荐搭配使用，在生成工作流内部识别复杂节点参数并写入图片元数据，归档器优先复用它的元数据。
- [ComfyUI](https://github.com/comfyanonymous/ComfyUI) —— 本项目作为其 custom node 插件运行，不修改其核心源码。

## 已知限制

- 自定义节点如果从 `ComfyUI/input` 之外读取素材，当前版本只记录其输入值，不复制外部文件。
- 工作流使用完全自定义的模型字段且 Universal 没有捕获时，API Prompt 兜底识别可能无法准确分类；不会为了找模型而递归扫描硬盘。
- 运行环境快照只记录版本和 Git 状态，不复制 Python 环境或自定义节点源代码。
- 原始图片元数据可能包含提示词、工作流和本地模型路径，对外分享前请检查元数据。
- 归档 worker 随 ComfyUI 进程运行，不提供独立的 Windows 服务模式。

## License

[MIT](LICENSE) © 2026 yucode-kk (鱼)
