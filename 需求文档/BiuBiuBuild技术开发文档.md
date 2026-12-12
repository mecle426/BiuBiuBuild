# BiuBiu Build 技术开发文档

> 依据：产品需求文档  
> 目标：按本文即可脚手架、写接口、接 Agent、接预览、做 E2–E6、部署交付  
> 版本：v1.1｜2026-05-12

---

## 0. 已锁定技术决策

| 项 | 选定（不再变更） |
|----|------------------|
| 产品名 | BiuBiu Build |
| 前端 | Vue 3 + Vite + TypeScript + Vue Router + Pinia + Tailwind CSS |
| 后端 | Node.js + Express + TypeScript |
| ORM | Prisma |
| 数据库 | MySQL 8 |
| LLM | OpenAI 兼容 API（`baseURL` / `apiKey` / `model` 走环境变量） |
| 实时进度 | SSE（Server-Sent Events） |
| 预览产物 | 单文件可运行 HTML；iframe `sandbox` + `srcdoc` |
| P0 多 Agent | Planner → Builder 两阶段编排（单模型 + 角色提示） |
| P1 延展 | E2 Race、E3 可视化微调、E4 一键分享、E5 模板起步、E6 代码导出 |
| 不做 | E1 审批/@ 深交互；登录注册；多租户 |
| 本地端口 | Web `5173`｜API `3001` |
| 部署 | 前端 Cloudflare Pages 或 Vercel；后端 Railway 或 Render；MySQL 使用本机/服务器已安装的 MySQL 8（不使用 Docker） |
| 本地 MySQL | `127.0.0.1:3306`，账号 `root` / `12345678`，库名 `biubiu` |

**延展实施顺序（时间盒内）：** E5 → E4 → E6 → E2 → E3

---

## 1. 目标与约束摘要

### 1.1 必须满足的硬性验收

| ID | 要求 | 技术落点 |
|----|------|----------|
| R1 | 真实交互 | 对话发送 + iframe 可点击预览 |
| R2 | 数据持久化 | MySQL：Project / Message / Artifact |
| R3 | 初始化 + 主流程 | 新建项目 → generate → 预览 |
| R4 | ≥1 延展 | 交付 E2–E6（按序做透） |
| R5 | 在线可测 | 公网前端 + 公网 API + 服务器已安装的 MySQL 8 |
| R6 | 无需注册 | `anonId`（localStorage + `X-Anon-Id`） |
| R7 | 源码公开 | GitHub Public + README |

### 1.2 时间盒策略

1. 先打通 **假 HTML 预览闭环**（不调 LLM）  
2. 再接 LLM + Planner/Builder  
3. 持久化与刷新恢复  
4. 按 E5→E4→E6→E2→E3 加延展  
5. 部署与 README  

砍功能时：先砍 E3，再砍 E2；**不得砍** 主流程与持久化。

---

## 2. 总体架构

```mermaid
flowchart LR
  VueApp[VueSPA] -->|REST_and_SSE| Api[ExpressAPI]
  Api --> PrismaLayer[Prisma]
  PrismaLayer --> MySQL[(MySQL8)]
  Api --> LLM[OpenAICompatible]
  VueApp --> Iframe[PreviewSandbox]
```

### 2.1 请求链路（生成）

```mermaid
sequenceDiagram
  participant U as User
  participant W as VueWeb
  participant A as ExpressAPI
  participant L as LLM
  participant DB as MySQL

  U->>W: 输入 prompt 并发送
  W->>A: POST /api/projects/:id/generate
  A->>DB: status=generating, 写入 user Message
  A-->>W: 202 Accepted
  W->>A: GET /api/projects/:id/events SSE
  A->>L: Planner
  A-->>W: event agent_step Planner
  A->>L: Builder 或 Race 双路
  A-->>W: event agent_step Builder
  A->>DB: 写入 agent Messages + Artifact(s)
  A->>DB: status=ready, selectedArtifactId
  A-->>W: event artifact / done
  W->>W: iframe srcdoc 更新预览
```

### 2.2 匿名身份

1. 前端首次进入：若不存在则 `crypto.randomUUID()` 写入 `localStorage.key = biubiu_anon_id`  
2. 所有 API 请求头携带：`X-Anon-Id: <uuid>`  
3. 后端中间件校验 UUID 格式；缺失返回 `401 ANON_REQUIRED`  
4. 项目读写均校验 `project.anonId === headerAnonId`（分享只读接口除外）

### 2.3 预览隔离

- iframe 属性：`sandbox="allow-scripts"`（**不允许** `allow-same-origin`，降低同源逃逸风险）  
- 使用 `srcdoc` 注入完整 HTML  
- E3 点选：构建时由父页面把「选择器脚本」拼进 HTML 后再设 `srcdoc`（见 §8.5）

---

## 3. 仓库与目录结构

### 3.1 Monorepo 根目录

```text
BiuBiuBuild/
├── apps/
│   ├── web/                 # Vue 前端
│   └── api/                 # Express 后端
├── package.json             # pnpm workspace 根（可选 scripts）
├── pnpm-workspace.yaml
├── .gitignore
├── README.md
└── 需求文档/
    ├── BiuBiuBuild需求文档.md
    └── BiuBiuBuild技术开发文档.md
```

> **数据库：** 不引入 Docker。本地与生产均连接已安装的 MySQL 8 服务。

`pnpm-workspace.yaml`：

```yaml
packages:
  - "apps/*"
```

根 `package.json` scripts（建议）：

```json
{
  "scripts": {
    "dev:web": "pnpm --filter @biubiu/web dev",
    "dev:api": "pnpm --filter @biubiu/api dev",
    "build": "pnpm --filter @biubiu/api build && pnpm --filter @biubiu/web build",
    "db:migrate": "pnpm --filter @biubiu/api prisma:migrate",
    "db:seed": "pnpm --filter @biubiu/api prisma:seed"
  }
}
```

### 3.2 前端 `apps/web`

```text
apps/web/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.js
├── .env.example
└── src/
    ├── main.ts
    ├── App.vue
    ├── style.css
    ├── env.d.ts
    ├── router/
    │   └── index.ts
    ├── api/
    │   ├── client.ts          # fetch 封装 + X-Anon-Id
    │   ├── projects.ts
    │   ├── templates.ts
    │   ├── share.ts
    │   └── sse.ts             # EventSource 封装
    ├── stores/
    │   ├── anon.ts
    │   ├── project.ts
    │   ├── chat.ts
    │   └── preview.ts
    ├── composables/
    │   ├── useGenerate.ts
    │   └── useElementPick.ts
    ├── lib/
    │   ├── anonId.ts
    │   └── injectPicker.ts    # E3：给 HTML 注入点选脚本
    ├── components/
    │   ├── ChatPanel.vue
    │   ├── AgentTimeline.vue
    │   ├── Composer.vue
    │   ├── PreviewFrame.vue
    │   ├── RaceCompare.vue
    │   ├── TemplatePicker.vue
    │   ├── ExportButton.vue
    │   ├── ShareDialog.vue
    │   └── ProjectList.vue
    └── views/
        ├── HomeView.vue       # /
        ├── WorkspaceView.vue  # /p/:id
        └── ShareView.vue      # /share/:shareId
```

### 3.3 后端 `apps/api`

```text
apps/api/
├── package.json
├── tsconfig.json
├── .env.example
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
└── src/
    ├── index.ts               # 启动入口
    ├── app.ts                 # Express app
    ├── config.ts              # 环境变量
    ├── lib/
    │   ├── prisma.ts
    │   ├── errors.ts
    │   ├── ids.ts
    │   ├── rateLimit.ts
    │   └── html.ts            # 抽取/校验 HTML
    ├── middleware/
    │   ├── anon.ts
    │   ├── cors.ts
    │   └── errorHandler.ts
    ├── routes/
    │   ├── health.ts
    │   ├── projects.ts
    │   ├── templates.ts
    │   └── share.ts
    ├── services/
    │   ├── projectService.ts
    │   ├── generateService.ts
    │   ├── shareService.ts
    │   ├── templateService.ts
    │   └── exportService.ts
    ├── agents/
    │   ├── llm.ts             # OpenAI SDK 封装
    │   ├── prompts.ts         # System Prompt 正文
    │   ├── planner.ts
    │   ├── builder.ts
    │   ├── race.ts
    │   └── orchestrator.ts    # 编排 + SSE 推送
    └── types/
        └── api.ts
```

首版不建 `packages/shared`：类型在 `apps/api/src/types/api.ts` 定义，前端按本文契约手写同等 interface（字段名必须一致）。

---

## 4. 环境变量与本地启动

### 4.1 MySQL 8（本机服务，不用 Docker）

| 项 | 本地开发（已确认） | 生产 |
|----|-------------------|------|
| 主机 | `127.0.0.1` | 服务器本机或内网地址 |
| 端口 | `3306` | `3306`（或实际端口） |
| 账号 | `root` | 自建业务账号或 root（按服务器习惯） |
| 密码 | `12345678` | 生产独立强密码，写入服务器环境变量 |
| 库名 | `biubiu` | `biubiu` |

**首次准备库（本地执行一次）：**

```bash
mysql -h127.0.0.1 -P3306 -uroot -p12345678 -e "CREATE DATABASE IF NOT EXISTS biubiu DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

确认服务已启动且可连通后再跑 Prisma migrate。生产环境同样先安装 MySQL 8、建库，再配置 `DATABASE_URL` 并执行 `prisma migrate deploy`。

> 密码含在连接串中；`.env` 仅本机使用，**禁止提交到 Git**。若密码含特殊字符需 URL 编码；当前 `12345678` 无需编码。

### 4.2 `apps/api/.env.example`

```bash
PORT=3001
CORS_ORIGIN=http://localhost:5173
DATABASE_URL="mysql://root:12345678@127.0.0.1:3306/biubiu"

OPENAI_API_KEY=sk-xxx
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini

LLM_TIMEOUT_MS=60000
GENERATE_RATE_LIMIT_PER_MIN=10
```

### 4.3 `apps/web/.env.example`

```bash
VITE_API_BASE=http://localhost:3001
```

### 4.4 启动顺序

```bash
# 1. 确认本机 MySQL 8 已运行，并已创建 biubiu 库（见 §4.1）

# 2. API 依赖与迁移
cd apps/api
cp .env.example .env
pnpm install
pnpm prisma migrate dev --name init
pnpm prisma db seed
pnpm dev

# 3. Web（新终端）
cd apps/web
cp .env.example .env
pnpm install
pnpm dev
```

浏览器打开：`http://localhost:5173`

### 4.5 健康检查

`GET /api/health` → `200 { "ok": true, "ts": "<ISO>" }`

---

## 5. 数据模型（Prisma）

### 5.1 `prisma/schema.prisma`（定稿，可直接粘贴）

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

enum ProjectStatus {
  idle
  generating
  ready
  error
}

enum MessageRole {
  user
  agent
  system
}

enum ArtifactType {
  html
}

enum ArtifactVariant {
  single
  A
  B
}

enum GenerationMode {
  normal
  race
}

model Project {
  id                 String        @id @default(cuid())
  title              String        @db.VarChar(200)
  anonId             String        @db.VarChar(64)
  status             ProjectStatus @default(idle)
  selectedArtifactId String?       @db.VarChar(64)
  createdAt          DateTime      @default(now())
  updatedAt          DateTime      @updatedAt

  messages  Message[]
  artifacts Artifact[]
  shares    Share[]

  @@index([anonId, updatedAt])
}

model Message {
  id            String      @id @default(cuid())
  projectId     String
  role          MessageRole
  agentName     String?     @db.VarChar(64)
  content       String      @db.LongText
  selectionMeta Json?
  createdAt     DateTime    @default(now())

  project Project @relation(fields: [projectId], references: [id], onDelete: Cascade)

  @@index([projectId, createdAt])
}

model Artifact {
  id        String          @id @default(cuid())
  projectId String
  type      ArtifactType    @default(html)
  variant   ArtifactVariant @default(single)
  content   String          @db.LongText
  version   Int
  mode      GenerationMode  @default(normal)
  createdAt DateTime        @default(now())

  project Project @relation(fields: [projectId], references: [id], onDelete: Cascade)
  shares  Share[]

  @@index([projectId, version])
  @@index([projectId, variant])
}

model Share {
  id         String   @id @default(cuid())
  projectId  String
  artifactId String
  createdAt  DateTime @default(now())

  project  Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)
  artifact Artifact @relation(fields: [artifactId], references: [id], onDelete: Cascade)

  @@index([projectId])
}

model Template {
  id          String   @id @default(cuid())
  slug        String   @unique @db.VarChar(64)
  title       String   @db.VarChar(200)
  description String   @db.VarChar(500)
  prompt      String   @db.Text
  html        String   @db.LongText
  sortOrder   Int      @default(0)
  createdAt   DateTime @default(now())
}
```

### 5.2 字段语义

| 表 | 关键字段 | 说明 |
|----|----------|------|
| Project | `status` | 生成锁：`generating` 时拒绝新的 generate |
| Project | `selectedArtifactId` | 当前预览使用的 artifact；Race 选边后更新 |
| Message | `agentName` | `Planner` / `Builder` / `Builder-A` / `Builder-B` / `Fixer` |
| Message | `selectionMeta` | E3：`{ cssPath, tagName, outerHTML }` |
| Artifact | `variant` | `single` 普通生成；Race 为 `A`/`B` |
| Artifact | `version` | 同一项目内递增 |
| Share | `artifactId` | 冻结版本，后续再生成不影响已分享页 |
| Template | `html` + `prompt` | 创建项目时可直接写入首条产物与首条 user 消息 |

### 5.3 Seed（E5 三套模板）

`prisma/seed.ts` 写入：

| slug | title | 用途 |
|------|-------|------|
| `todo` | 极简待办 | Demo 主演示 |
| `landing` | 产品落地页 | 营销页 |
| `dashboard` | 数据仪表盘 | 卡片 + 简单图表（纯 HTML/CSS/JS） |

每条必须含可运行 `html`（自包含，无外网强依赖）与对应 `prompt` 文案。

`package.json`：

```json
{
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  }
}
```

---

## 6. API 契约

### 6.1 通用约定

**Base：** `VITE_API_BASE`，路径均以 `/api` 开头。

**请求头：**

| Header | 必填 | 说明 |
|--------|------|------|
| `Content-Type` | POST/PATCH | `application/json` |
| `X-Anon-Id` | 除 health、GET share 外 | UUID |

**统一成功：** 直接返回业务 JSON（不包多余 `data` 层，保持简单）。

**统一错误：**

```json
{
  "code": "PROJECT_BUSY",
  "message": "项目正在生成中，请稍后再试"
}
```

| HTTP | code | 场景 |
|------|------|------|
| 400 | `BAD_REQUEST` | 参数非法 |
| 401 | `ANON_REQUIRED` | 缺 anon |
| 403 | `FORBIDDEN` | anon 不匹配 |
| 404 | `NOT_FOUND` | 资源不存在 |
| 409 | `PROJECT_BUSY` | status=generating |
| 429 | `RATE_LIMITED` | 超限 |
| 500 | `INTERNAL` | 未捕获 |
| 502 | `LLM_FAILED` | 模型/解析失败 |

**生成并发：** `POST generate` 前若 `status === generating` → `409 PROJECT_BUSY`。开始时置 `generating`，结束（成功/失败）置 `ready` 或 `error`。

### 6.2 `GET /api/health`

响应：

```json
{ "ok": true, "ts": "2026-05-12T12:00:00.000Z" }
```

### 6.3 项目

#### `POST /api/projects`

请求：

```json
{
  "title": "未命名项目",
  "templateId": null
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| title | string? | 默认「未命名项目」；有模板时可用模板 title |
| templateId | string? | E5：传入则复制模板 html 为 v1 artifact，并写一条 user Message=模板 prompt |

响应 `201`：

```json
{
  "id": "clx...",
  "title": "极简待办",
  "status": "ready",
  "selectedArtifactId": "clx...",
  "createdAt": "...",
  "updatedAt": "..."
}
```

无模板时：`status=idle`，`selectedArtifactId=null`。

#### `GET /api/projects`

按 `X-Anon-Id` 列出，按 `updatedAt desc`。

```json
{
  "items": [
    {
      "id": "clx...",
      "title": "极简待办",
      "status": "ready",
      "updatedAt": "...",
      "createdAt": "..."
    }
  ]
}
```

#### `GET /api/projects/:id`

校验归属。响应：

```json
{
  "id": "clx...",
  "title": "极简待办",
  "status": "ready",
  "selectedArtifactId": "clx...",
  "createdAt": "...",
  "updatedAt": "...",
  "messages": [
    {
      "id": "m1",
      "role": "user",
      "agentName": null,
      "content": "做一个待办...",
      "selectionMeta": null,
      "createdAt": "..."
    },
    {
      "id": "m2",
      "role": "agent",
      "agentName": "Planner",
      "content": "...",
      "selectionMeta": null,
      "createdAt": "..."
    }
  ],
  "artifacts": [
    {
      "id": "a1",
      "type": "html",
      "variant": "single",
      "version": 1,
      "mode": "normal",
      "content": "<!DOCTYPE html>...",
      "createdAt": "..."
    }
  ]
}
```

列表页不需要 `content` 时可另做精简；工作台必须带回当前选中产物的 `content`。为控制体积：**`artifacts` 仅返回最近 6 条**，且若超大，前端预览只读 `selected` 那条；详情接口可增加查询参数 `?full=1`（默认 full）。

实施约定：**工作台 GET 返回全部 messages + 最近一轮相关 artifacts（含 content）**。

#### `PATCH /api/projects/:id`

```json
{ "title": "新名称" }
```

响应：更新后的项目元数据（不含 messages）。

### 6.4 生成

#### `POST /api/projects/:id/generate`

请求：

```json
{
  "prompt": "做一个带筛选的待办清单",
  "mode": "normal",
  "selection": null
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| prompt | string | 必填，trim 后 1–4000 字符 |
| mode | `"normal"` \| `"race"` | E2：`race` 时并行两套 Builder |
| selection | object\|null | E3：`{ cssPath, tagName, outerHTML }`；与 race 互斥，race 时忽略 selection |

响应 `202`：

```json
{
  "ok": true,
  "projectId": "clx...",
  "status": "generating"
}
```

客户端随即连接 SSE。

限流：同一 `anonId` 滚动 60s 内最多 `GENERATE_RATE_LIMIT_PER_MIN`（默认 10）次，超限 `429`。

LLM 超时：`LLM_TIMEOUT_MS`（默认 60000），超时 → 项目 `error` + SSE `error`。

### 6.5 SSE

#### `GET /api/projects/:id/events`

- Header：`X-Anon-Id`（EventSource 无法自定义头时的兼容方案见下）  
- **兼容方案（定死）：** 使用 `GET /api/projects/:id/events?anonId=<uuid>`，服务端与 header 二选一校验；优先 header。  
- `Content-Type: text/event-stream`  
- 心跳：每 15s 发送注释行 `: ping`

事件格式：

```text
event: agent_step
data: {"agentName":"Planner","content":"将做三个模块：..."}

event: artifact
data: {"id":"a1","variant":"single","version":2}

event: done
data: {"status":"ready","selectedArtifactId":"a1"}

event: error
data: {"code":"LLM_FAILED","message":"生成失败，请重试"}
```

| event | data 字段 | 说明 |
|-------|-----------|------|
| `agent_step` | agentName, content | 角色完整一步输出（本 Demo 用分阶段整段，不做 token 级流式以降低复杂度） |
| `artifact` | id, variant, version | 有新产物；Race 会推两次 |
| `done` | status, selectedArtifactId | 正常结束 |
| `error` | code, message | 失败结束 |

连接策略：`POST generate` 返回后立即开 SSE；收到 `done`/`error` 后关闭并 `GET` 项目详情刷新。

> 若浏览器 EventSource 连不上带 query 的方案，前端改用 `fetch` + `ReadableStream` 解析 SSE（`composables/useGenerate.ts` 内实现）。**推荐定死用 fetch 流式解析**，以便带 `X-Anon-Id`。

### 6.6 Race 选边（E2）

#### `POST /api/projects/:id/select-variant`

```json
{ "artifactId": "clx_B" }
```

校验该 artifact 属于项目且 variant 为 A/B；更新 `selectedArtifactId`；返回：

```json
{ "selectedArtifactId": "clx_B" }
```

### 6.7 分享（E4）

#### `POST /api/projects/:id/share`

基于当前 `selectedArtifactId` 创建 Share；若无选中产物 → `400`。

```json
{
  "id": "share_xxx",
  "urlPath": "/share/share_xxx"
}
```

#### `GET /api/share/:shareId`

**不需要** anon。

```json
{
  "id": "share_xxx",
  "title": "极简待办",
  "artifact": {
    "id": "a1",
    "content": "<!DOCTYPE html>..."
  },
  "createdAt": "..."
}
```

### 6.8 模板（E5）

#### `GET /api/templates`

```json
{
  "items": [
    {
      "id": "...",
      "slug": "todo",
      "title": "极简待办",
      "description": "可新增/完成/筛选",
      "sortOrder": 1
    }
  ]
}
```

列表不返回 `html`（体积）；创建项目时服务端按 id 读全量。

### 6.9 导出（E6）

#### `GET /api/projects/:id/export`

- 校验归属  
- 取 `selectedArtifactId` 对应 HTML  
- 响应头：  
  `Content-Type: text/html; charset=utf-8`  
  `Content-Disposition: attachment; filename="biubiu-<projectId>-v<version>.html"`  
- Body：原始 HTML 字符串  

前端 `ExportButton`：`window.open` 或 `fetch` blob 下载。

---

## 7. Agent 编排设计

### 7.1 模块职责

| 文件 | 职责 |
|------|------|
| `llm.ts` | `chatCompletion({ system, messages, temperature, timeout })` |
| `prompts.ts` | 全部 System Prompt 常量 |
| `planner.ts` | 调用 LLM，返回计划纯文本/JSON 字符串 |
| `builder.ts` | 调用 LLM，返回原始模型文本 |
| `race.ts` | 并行两次 builder（styleSeed: minimal / expressive） |
| `orchestrator.ts` | 事务流程 + 写库 + SSE 回调 |
| `html.ts` | `extractHtml` / `isLikelyHtml` / `wrapIfNeeded` |

### 7.2 `llm.ts` 约定

使用官方 `openai` npm 包：

```ts
const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL,
});
```

`AbortSignal.timeout(LLM_TIMEOUT_MS)` 控制超时。

### 7.3 System Prompt（定稿正文）

#### Planner

```text
你是 BiuBiu Build 的 Planner。根据用户需求输出一份简短实现计划。
要求：
1. 使用中文。
2. 不超过 8 条要点。
3. 说明页面结构、交互、数据如何存在浏览器内存/localStorage。
4. 不要输出 HTML，不要输出 Markdown 代码块。
5. 面向随后的 Builder：计划必须可直接编码为单文件 HTML。
```

#### Builder（normal）

```text
你是 BiuBiu Build 的 Builder。根据 Planner 计划与用户需求，生成一个可直接在 iframe 中运行的单文件 HTML 应用。
硬性要求：
1. 只输出完整 HTML 文档，从 <!DOCTYPE html> 或 <html> 开始，到 </html> 结束。
2. 禁止输出 Markdown、解释性前言、代码围栏以外的文字。若使用代码围栏，围栏内必须是完整 HTML。
3. CSS、JS 全部内联；不要引用外部脚本（除非 CDN 且非必须；优先零依赖）。
4. 界面需可交互，满足用户描述的核心操作。
5. 桌面端可用，视觉干净，不要紫色霓虹风。
6. 若是在已有 HTML 上修改，输出修改后的【完整】HTML，不要 diff。
```

#### Builder styleSeed（Race）

- **minimal：** 在 Builder system 末尾追加：`风格：极简、大量留白、系统字体、低对比边框。`  
- **expressive：** 追加：`风格：更强视觉层次、鲜明强调色、大胆排版，但仍保持可读与克制。`

#### Fixer（解析失败时一轮）

```text
你是 HTML Fixer。上一次输出无法解析为完整 HTML。请根据用户需求重新输出完整单文件 HTML。
只输出 HTML 文档本身，不要解释。
```

#### Builder（E3 局部修改）

在 Builder system 后追加：

```text
用户在预览中选中了元素：
- tagName: {{tagName}}
- cssPath: {{cssPath}}
- outerHTML 摘要:
{{outerHTML}}

请按用户最新指令修改该元素及相关逻辑，并输出修改后的完整 HTML 文档。
```

### 7.4 HTML 抽取（`lib/html.ts`）

伪代码：

```ts
function extractHtml(raw: string): string | null {
  const fenced = raw.match(/```(?:html)?\s*([\s\S]*?)```/i);
  const text = (fenced ? fenced[1] : raw).trim();
  const doc = text.match(/<!DOCTYPE html[\s\S]*<\/html>/i)
    || text.match(/<html[\s\S]*<\/html>/i);
  if (!doc) return null;
  let html = doc[0];
  if (!/^<!DOCTYPE/i.test(html)) {
    html = "<!DOCTYPE html>\n" + html;
  }
  return html;
}
```

失败处理：调用 Fixer 一轮；仍失败 → `LLM_FAILED`。

### 7.5 Orchestrator 伪代码

```ts
async function runGenerate({ projectId, prompt, mode, selection, emit }) {
  await setStatus(projectId, "generating");
  await saveMessage({ role: "user", content: prompt, selectionMeta: selection });

  try {
    const history = await loadRecentMessages(projectId, 12);
    const currentHtml = await loadSelectedHtml(projectId);

    emit("agent_step", { agentName: "Planner", content: "..." }); // 可先推占位
    const plan = await planner({ prompt, history, currentHtml });
    await saveMessage({ role: "agent", agentName: "Planner", content: plan });
    emit("agent_step", { agentName: "Planner", content: plan });

    const nextVersion = (await maxVersion(projectId)) + 1;

    if (mode === "race" && !selection) {
      const [htmlA, htmlB] = await raceBuild({ plan, prompt, history, currentHtml });
      const a = await saveArtifact({ variant: "A", content: htmlA, version: nextVersion, mode: "race" });
      const b = await saveArtifact({ variant: "B", content: htmlB, version: nextVersion, mode: "race" });
      await saveMessage({ role: "agent", agentName: "Builder-A", content: "已生成方案 A" });
      await saveMessage({ role: "agent", agentName: "Builder-B", content: "已生成方案 B" });
      emit("artifact", { id: a.id, variant: "A", version: nextVersion });
      emit("artifact", { id: b.id, variant: "B", version: nextVersion });
      await selectArtifact(projectId, a.id); // 默认先选 A
      await setStatus(projectId, "ready");
      emit("done", { status: "ready", selectedArtifactId: a.id });
      return;
    }

    const raw = await builder({ plan, prompt, history, currentHtml, selection });
    let html = extractHtml(raw);
    if (!html) {
      const fixed = await fixer({ prompt, raw });
      html = extractHtml(fixed);
    }
    if (!html) throw new AppError("LLM_FAILED", "无法解析为可运行 HTML");

    const art = await saveArtifact({ variant: "single", content: html, version: nextVersion, mode: "normal" });
    await saveMessage({ role: "agent", agentName: "Builder", content: "已生成可预览应用" });
    await selectArtifact(projectId, art.id);
    await setStatus(projectId, "ready");
    emit("artifact", { id: art.id, variant: "single", version: nextVersion });
    emit("done", { status: "ready", selectedArtifactId: art.id });
  } catch (e) {
    await setStatus(projectId, "error");
    emit("error", { code: e.code || "INTERNAL", message: e.message });
  }
}
```

**生成触发模型：** `POST /generate` 内 `setImmediate`/`void runGenerate(...)` 异步执行；SSE 端通过内存 `EventEmitter` 按 `projectId` 订阅。

```ts
// 简易总线
const buses = new Map<string, EventEmitter>();
function bus(projectId: string) {
  if (!buses.has(projectId)) buses.set(projectId, new EventEmitter());
  return buses.get(projectId)!;
}
```

进程内单实例即可；部署单副本（Railway/Render 单 dyno）。

### 7.6 多轮迭代上下文

组装 Builder user 内容：

```text
用户需求：
{prompt}

Planner 计划：
{plan}

当前 HTML（可能为空）：
{currentHtml || "(无)"}

最近对话摘要：
{historyText}
```

`currentHtml` 超长时截断到 100k 字符，优先保留头部与 `</body>` 附近。

---

## 8. 前端模块设计

### 8.1 路由

| path | 组件 | 说明 |
|------|------|------|
| `/` | HomeView | 项目列表 + 新建 + TemplatePicker |
| `/p/:id` | WorkspaceView | 左聊天 / 右预览；顶栏标题、导出、分享、Race 入口 |
| `/share/:shareId` | ShareView | 只读预览，无 Composer |

### 8.2 Pinia Stores

**`anon.ts`：** 读写 `biubiu_anon_id`。

**`project.ts`：**

- `list`, `current`, `loading`  
- `fetchList()`, `create(templateId?)`, `open(id)`, `rename(title)`

**`chat.ts`：**

- `messages`, `status`（`idle|generating|ready|error`）, `errorMessage`  
- `send({ prompt, mode, selection })` → POST generate + 订阅 SSE → 合并 agent_step

**`preview.ts`：**

- `selectedArtifactId`, `html`, `raceArtifacts`（A/B）  
- `pickMode`（E3 是否开启点选）  
- `applyArtifact(art)`, `selectVariant(id)`

### 8.3 工作台布局

```text
┌──────────────────────────────────────────────────────────┐
│ 标题可编辑 │ status │ [Race] [点选] [导出] [分享]        │
├────────────────────────────┬─────────────────────────────┤
│ AgentTimeline + ChatPanel  │ PreviewFrame / RaceCompare  │
│ Composer                   │                             │
└────────────────────────────┴─────────────────────────────┘
```

桌面优先；宽度 `< 900px` 时改为上下堆叠（预览在上或下均可，定死：**聊天在上，预览在下**）。

### 8.4 `PreviewFrame.vue`

```vue
<iframe
  title="preview"
  class="h-full w-full border-0 bg-white"
  sandbox="allow-scripts"
  :srcdoc="displayHtml"
/>
```

`displayHtml`：若 `pickMode===true`，则为 `injectPicker(html)` 结果，否则为原始 html。

### 8.5 E3 点选注入（`lib/injectPicker.ts`）

在 `</body>` 前插入：

```html
<script>
(function () {
  function cssPath(el) {
    if (!el || el.nodeType !== 1) return "";
    if (el.id) return "#" + el.id;
    var parts = [];
    while (el && el.nodeType === 1 && parts.length < 6) {
      var name = el.tagName.toLowerCase();
      var parent = el.parentElement;
      if (parent) {
        var same = Array.from(parent.children).filter(function (c) {
          return c.tagName === el.tagName;
        });
        if (same.length > 1) {
          name += ":nth-of-type(" + (same.indexOf(el) + 1) + ")";
        }
      }
      parts.unshift(name);
      el = parent;
    }
    return parts.join(" > ");
  }
  document.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    var t = e.target;
    if (!t || !t.tagName) return;
    parent.postMessage({
      source: "biubiu-picker",
      tagName: t.tagName.toLowerCase(),
      cssPath: cssPath(t),
      outerHTML: (t.outerHTML || "").slice(0, 2000)
    }, "*");
  }, true);
})();
</script>
```

父页：

```ts
window.addEventListener("message", (ev) => {
  if (ev.data?.source !== "biubiu-picker") return;
  // 写入 chatStore.pendingSelection，Composer 展示「已选中 <button> …」
});
```

安全：sandbox 无 `allow-same-origin`，预览文档为 opaque origin；`postMessage` 足够。发送生成后自动关闭 `pickMode`。

### 8.6 SSE 客户端（定死 fetch 流）

```ts
async function subscribeEvents(projectId: string, anonId: string, onEvent: ...) {
  const res = await fetch(`${API}/api/projects/${projectId}/events`, {
    headers: { "X-Anon-Id": anonId },
  });
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  // 按空行分割，解析 event: / data: 行
}
```

### 8.7 视觉与文案

- CSS 变量定义在 `style.css`：背景用轻渐变或细网格，避免紫靛渐变模板风  
- Composer placeholder：`描述你想做的应用，例如：做一个带筛选的待办清单`  
- 空预览：`生成完成后，应用将在这里实时预览`  
- 生成中：时间线展示 Planner / Builder 步骤  

字体：选用有性格的组合（例如显示用 `Fraunces` 或 `Syne`，正文 `Source Sans 3`），通过 Google Fonts 或 fontsource 引入。

---

## 9. 延展能力实施说明（E2–E6）

### 9.1 E5 模板起步（优先）

| 项 | 内容 |
|----|------|
| 入口 | HomeView 新建旁展示 TemplatePicker 三张模板卡 |
| API | `GET /templates`；`POST /projects { templateId }` |
| 写库 | Project + Message(user, prompt) + Artifact(v1, html) + selectedArtifactId |
| 验收 | 点模板进入工作台即可预览，无需先生成 |
| 预估 | 0.5–0.8h |

### 9.2 E4 一键分享

| 项 | 内容 |
|----|------|
| 入口 | 工作台顶栏 ShareDialog；生成 shareUrl = `origin + /share/` + id |
| API | `POST /projects/:id/share`；`GET /share/:id` |
| 写库 | Share 行冻结 artifactId |
| 验收 | 无痕窗口打开分享链可交互预览；无编辑框 |
| 预估 | 0.5h |

### 9.3 E6 代码导出

| 项 | 内容 |
|----|------|
| 入口 | ExportButton |
| API | `GET /projects/:id/export` |
| 验收 | 下载 HTML，用浏览器直接打开可运行 |
| 预估 | 0.3h |

### 9.4 E2 Race 对比

| 项 | 内容 |
|----|------|
| 入口 | Composer 旁「Race」开关或按钮；`mode=race` |
| API | generate mode=race；`POST select-variant` |
| UI | RaceCompare 左右双 iframe；「选用 A/B」 |
| 写库 | 两条 Artifact A/B，同 version；默认 selected=A |
| 验收 | 一次需求出两版，可选边后右侧主预览切换 |
| 依赖 | Builder 稳定；耗时与费用约 ×2 |
| 预估 | 1–1.2h |

### 9.5 E3 可视化微调

| 项 | 内容 |
|----|------|
| 入口 | 「点选修改」开关 → pickMode |
| 数据 | pendingSelection → generate.selection |
| API | 同 generate；服务端走局部 Builder prompt |
| 验收 | 点预览按钮后描述「改成红色」，新预览生效 |
| 依赖 | injectPicker + postMessage |
| 预估 | 1–1.5h |

**互斥：** `mode=race` 与 `selection` 同时存在时，服务端忽略 selection 并仅跑 race（在 API 层写死）。

---

## 10. 安全、限流、错误处理

### 10.1 安全

| 项 | 做法 |
|----|------|
| 密钥 | 仅 `apps/api` 环境变量；禁止提交 `.env` |
| CORS | `CORS_ORIGIN` 白名单，支持逗号分隔多源 |
| 预览 | `sandbox="allow-scripts"`；不设 allow-same-origin |
| 归属 | 除 share/health/templates 列表外校验 anon |
| 导出/详情 | 校验项目归属 |

### 10.2 限流

`lib/rateLimit.ts`：内存 Map，`key=anonId`，窗口 60s，计数 > N → 429。  
单实例部署足够；不引入 Redis。

### 10.3 错误处理中间件

```ts
app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({
    code: err.code || "INTERNAL",
    message: err.message || "服务器错误",
  });
});
```

前端：生成失败展示 `message` +「重试」按钮（重发上一 prompt）。

### 10.4 日志

API 对每次 generate 打：`projectId, mode, durationMs, ok/error`（不要打 prompt 全文到公共日志若担心隐私；Demo 可打截断 200 字）。

---

## 11. 开发任务拆解（按小时）

### M0 脚手架（0.5–1h）

- [ ] 建 pnpm workspace、`apps/web`、`apps/api`  
- [ ] 确认本机 MySQL 8 可连（`127.0.0.1:3306` root/12345678），创建 `biubiu` 库  
- [ ] Prisma schema + migrate + seed  
- [ ] Express `health` + CORS + anon 中间件  
- [ ] Vue Router 三页空壳 + Tailwind  
- [ ] 验证 web/api 本地联通  

### M1 主流程闭环（2.5–3.5h）

- [ ] Project CRUD（POST/GET list/GET detail/PATCH title）  
- [ ] 先用**固定样例 HTML** 走 generate → 写 Artifact → 预览（不调 LLM）  
- [ ] 再接 LLM：Planner + Builder + extractHtml + Fixer  
- [ ] SSE 总线 + 前端 fetch 订阅  
- [ ] 刷新恢复 messages + selected html  
- [ ] 多轮迭代带 currentHtml  

### M2 体验打磨（1–1.5h）

- [ ] idle/generating/ready/error 状态与禁用发送  
- [ ] AgentTimeline 角色样式  
- [ ] 空态/错误态文案  
- [ ] 基础视觉（字体、背景、工作台比例）  

### M3 延展（1–2.5h，按序）

- [ ] E5 模板  
- [ ] E4 分享页  
- [ ] E6 导出  
- [ ] E2 Race + RaceCompare  
- [ ] E3 点选注入 + selection 生成  

### M4 部署与文档（0.5–1h）

- [ ] 生产机安装 MySQL 8，建库 `biubiu`，配置生产 `DATABASE_URL`  
- [ ] API 部署（Railway/Render 或自有服务器），执行 `prisma migrate deploy`  
- [ ] Web 部署（Pages/Vercel），配置 `VITE_API_BASE`  
- [ ] README：思路、取舍、完成度、E2–E6、本地启动、Demo Prompt  
- [ ] 自测清单全绿  

---

## 12. 部署与交付

### 12.1 构建命令

```bash
# API
cd apps/api && pnpm build && pnpm start
# start = node dist/index.js
# release 阶段跑：pnpm prisma migrate deploy

# Web
cd apps/web && pnpm build
# 产物 apps/web/dist
```

### 12.2 环境变量（生产）

API：`DATABASE_URL`（指向生产机已安装的 MySQL 8，示例 `mysql://root:<生产密码>@127.0.0.1:3306/biubiu`）, `OPENAI_*`, `CORS_ORIGIN`（生产前端源）, `PORT`  
Web：`VITE_API_BASE`（生产 API 根，**无尾斜杠**）

生产不使用 Docker 起库；在服务器上安装 MySQL 8 → 建库 → 配好 `DATABASE_URL` → `pnpm prisma migrate deploy`。

### 12.3 README 必须章节（模板）

```markdown
# BiuBiu Build

## 在线 Demo
## 实现思路与取舍
## 完成程度（P0 / E2–E6）
## 技术栈
## 本地启动
## Demo Prompt
## 若继续投入的扩展优先级
```

### 12.4 上线核对

- [ ] 公网 Demo 链接  
- [ ] GitHub Public 链接  
- [ ] 说明文档（README）  
- [ ] 仓库无密钥  

### 12.5 功能自测清单

- [ ] 无需注册可用  
- [ ] 新建 / 模板新建  
- [ ] 生成有 Planner/Builder 过程  
- [ ] 预览可点击交互  
- [ ] 多轮修改预览更新  
- [ ] 刷新数据仍在  
- [ ] Race 出 A/B 并可选用  
- [ ] 点选修改可用  
- [ ] 分享链接无痕可开  
- [ ] 导出 HTML 可本地打开  
- [ ] 失败可重试  

**标准 Demo Prompt：**

```text
做一个极简待办应用：可新增、完成、删除任务，并按未完成/已完成筛选。界面干净，适合桌面端。
```

---

## 13. 依赖版本建议（安装时按此区间）

### `apps/web`

- vue `^3.5`  
- vue-router `^4.4`  
- pinia `^2.2`  
- vite `^6`  
- typescript `^5.6`  
- tailwindcss `^3.4`  
- @vitejs/plugin-vue `^5`

### `apps/api`

- express `^4.21`  
- cors `^2.8`  
- dotenv `^16`  
- openai `^4`  
- prisma / @prisma/client `^6`  
- zod `^3.23`（校验 body）  
- tsx / typescript / @types/express / @types/cors  
- uuid 或使用 cuid（Prisma 已生成）

---

## 14. 关键实现细节补充

### 14.1 Express 挂载

```ts
app.get("/api/health", ...)
app.use("/api/templates", templatesRouter)
app.use("/api/projects", anonRequired, projectsRouter)
app.use("/api/share", shareRouter) // GET 公开；若有 POST 不要挂这里
```

分享创建放在 `projectsRouter`：`POST /:id/share`。

### 14.2 Zod 校验示例（generate）

```ts
z.object({
  prompt: z.string().trim().min(1).max(4000),
  mode: z.enum(["normal", "race"]).default("normal"),
  selection: z
    .object({
      cssPath: z.string().max(500),
      tagName: z.string().max(64),
      outerHTML: z.string().max(4000),
    })
    .nullable()
    .optional(),
});
```

### 14.3 标题自动命名

首轮 generate 成功后，若 title 仍为「未命名项目」，可用 Planner 计划第一行或 prompt 截断 20 字更新 title（可选小优化，P2）。

### 14.4 包名

- `@biubiu/web`  
- `@biubiu/api`  

---

## 15. 需求追溯矩阵

### 15.1 硬性验收 R1–R7

| PRD | 技术落点 | 文档章节 |
|-----|----------|----------|
| R1 真实交互 | Composer 发送 + iframe 可点击 | §6.4、§8.4 |
| R2 数据持久化 | Project/Message/Artifact → MySQL | §5、§6.3 |
| R3 初始化+主流程 | 新建 → generate → 预览 | §3.3、§6、§11 M1 |
| R4 延展能力 | E2–E6 全量 | §9 |
| R5 在线可测 | Web + API + 服务器 MySQL 8 | §12 |
| R6 无需注册 | anonId + X-Anon-Id | §2.2、§6.1 |
| R7 源码公开 | GitHub + README 模板 | §12.3–12.4 |

### 15.2 功能清单 F1–F7

| PRD ID | 需求 | 优先级 | 技术落点 | 状态 |
|--------|------|--------|----------|------|
| F1.1 | 新建项目 | P0 | `POST /api/projects` + HomeView | 纳入 |
| F1.2 | 项目列表 | P0 | `GET /api/projects` + ProjectList | 纳入 |
| F1.3 | 项目重命名 | P1 | `PATCH /api/projects/:id` + 顶栏标题 | 纳入 |
| F1.4 | 删除项目 | P2 | 本轮不做（时间盒砍掉顺序） | 明确不做 |
| F2.1 | 文本发送 | P0 | Composer + generate body.prompt | 纳入 |
| F2.2 | 生成中状态 | P0 | `ProjectStatus.generating` + UI 禁用 | 纳入 |
| F2.3 | 分阶段输出 | P0 | SSE `agent_step`（Planner/Builder） | 纳入 |
| F2.4 | 错误可恢复 | P0 | SSE `error` + 重试 | 纳入 |
| F2.5 | 多轮迭代 | P0 | history + currentHtml 拼进 Builder | 纳入 |
| F3.1 | ≥2 角色 | P0 | Planner + Builder | 纳入 |
| F3.2 | 协作时间线 | P1 | AgentTimeline | 纳入 |
| F3.3 | 用户确认节点 | P1 | 不做（属 E1 深交互） | 明确不做 |
| F3.4 | @指定角色 | P2 | 不做 | 明确不做 |
| F4.1–F4.4 | 预览体验 | P0 | PreviewFrame + 空态/加载态 | 纳入 |
| F5.1–F5.4 | 持久化+匿名 | P0 | Prisma + anon 中间件 | 纳入 |
| F6 E2 | Race 对比 | P1 | race.ts + select-variant + RaceCompare | 纳入 |
| F6 E3 | 可视化微调 | P1 | injectPicker + selection | 纳入 |
| F6 E4 | 一键分享 | P1 | Share + ShareView | 纳入 |
| F6 E5 | 模板起步 | P1 | Template seed + TemplatePicker | 纳入 |
| F6 E6 | 导出 | P1 | `GET .../export` + ExportButton | 纳入 |
| F7.1–F7.3 | 部署/源码/README | P0 | §12 | 纳入 |
| F7.4 | AI 用量账单 | P2 | 人工附件，无代码任务 | 可选 |

### 15.3 与 PRD 差异说明（有意取舍）

1. **不做 E1 / F3.3 / F3.4**：用户已选定延展为 E2–E6。  
2. **不做 F1.4 删除**：P2，保主流程时间。  
3. **SSE 不做 token 级流式**：用分阶段 `agent_step` 整段推送，降低复杂度且满足「过程可见」。  
4. **预览产物锁定单文件 HTML**：对齐 PRD §7.3，保证 iframe 可交互稳定。

---

## 16. 变更记录

| 版本 | 日期 | 说明 |
|------|------|------|
| v1.0 | 2026-05-12 | 首版：Vue + Node + MySQL，延展 E2–E6 全量可实施说明 |
| v1.1 | 2026-05-12 | 去掉 Docker；本地/生产均用已安装 MySQL 8（本地 root/12345678@127.0.0.1:3306/biubiu） |

---

**下一步：** 按 §11 M0 从 monorepo 脚手架开始编码；接口字段名、事件名、表名以本文为准，避免与前端漂移。
