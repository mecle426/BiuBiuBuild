# BiuBiu Build

用自然语言生成可交互网页的轻量 Demo：描述想法 → 多角色 Agent（Guide / Planner / Builder）协作生成单文件 HTML → 右侧 iframe 即时预览。无需注册，刷新后项目与对话可恢复。

## 功能

- **对话生成**：自然语言描述需求，流式展示 Planner / Builder 过程，右侧可交互预览
- **多轮迭代**：继续对话修改页面，版本历史支持回滚
- **模板起步**：公司官网 / 落地页 / 仪表盘一键带出可改页面
- **Race 双方案**：同一需求并行生成两版风格，对比后选用
- **点选修改**：预览区点选元素，用自然语言做局部改动
- **一键分享**：生成只读分享链接，他人无需登录即可打开
- **导出 HTML**：下载当前产物，本地直接打开

## 技术栈

| 层级 | 技术 |
| --- | --- |
| 前端 | Vue 3 + Vite + TypeScript + Pinia + Tailwind |
| 后端 | Node.js + Express + TypeScript |
| 数据库 | MySQL 8 + Prisma |
| 模型 | DeepSeek（`deepseek-chat`，OpenAI 兼容；未配置 Key 时走本地降级） |

环境要求：Node.js ≥ 20、pnpm、MySQL 8。

---

## 本地部署

### 1. 准备 MySQL

确保本机 MySQL 8 已运行，并建库：

```bash
mysql -h127.0.0.1 -P3306 -uroot -p你的密码 -e \
  "CREATE DATABASE IF NOT EXISTS biubiu DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

### 2. 安装依赖并配置环境变量

```bash
pnpm install

# API
cp apps/api/.env.example apps/api/.env
# 按实际修改 DATABASE_URL、可选填写 OPENAI_API_KEY（DeepSeek）

# Web
cp apps/web/.env.example apps/web/.env
# 默认 VITE_API_BASE=http://localhost:3001 一般无需改
```

`apps/api/.env` 关键示例：

```bash
PORT=3001
CORS_ORIGIN=http://localhost:5173
DATABASE_URL="mysql://root:你的密码@127.0.0.1:3306/biubiu"

OPENAI_API_KEY=sk-your-deepseek-key
OPENAI_BASE_URL=https://api.deepseek.com/v1
OPENAI_MODEL=deepseek-chat
```

### 3. 迁移与种子数据

```bash
cd apps/api
pnpm prisma migrate deploy
pnpm prisma db seed
cd ../..
```

### 4. 启动

```bash
# 终端 1：API（默认 :3001）
pnpm dev:api

# 终端 2：Web（默认 :5173）
pnpm dev:web
```

浏览器打开 http://localhost:5173

未配置 `OPENAI_API_KEY` 时仍可走完整流程（本地降级生成）；配置 DeepSeek Key 后使用真实模型。

**示例 Prompt：**

```text
做一个极简待办应用：可新增、完成、删除任务，并按未完成/已完成筛选。界面干净，适合桌面端。
```

---

## Linux 服务器部署

以 Ubuntu / Debian 为例，前端静态资源 + 后端 Node 进程 + Nginx 反向代理。

### 1. 安装依赖

```bash
# Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# pnpm
npm install -g pnpm

# MySQL 8（若尚未安装）
sudo apt-get install -y mysql-server
sudo mysql_secure_installation
```

### 2. 建库与拉代码

```bash
sudo mysql -e \
  "CREATE DATABASE IF NOT EXISTS biubiu DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER IF NOT EXISTS 'biubiu'@'localhost' IDENTIFIED BY '强密码';
   GRANT ALL PRIVILEGES ON biubiu.* TO 'biubiu'@'localhost';
   FLUSH PRIVILEGES;"

git clone <你的仓库地址> BiuBiuBuild
cd BiuBiuBuild
pnpm install
```

### 3. 配置环境变量

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

编辑 `apps/api/.env`：

```bash
PORT=3001
# 前端公网地址，多个用逗号分隔
CORS_ORIGIN=https://你的域名
DATABASE_URL="mysql://biubiu:强密码@127.0.0.1:3306/biubiu"

OPENAI_API_KEY=sk-your-deepseek-key
OPENAI_BASE_URL=https://api.deepseek.com/v1
OPENAI_MODEL=deepseek-chat
```

编辑 `apps/web/.env`（构建时写入前端，需指向公网可访问的 API）：

```bash
# 若 Nginx 将 /api 反代到后端，可写成同源
VITE_API_BASE=https://你的域名
```

> `VITE_API_BASE` **不要**尾斜杠。若前后端同域且 Nginx 把 `/api` 转到 Node，填 `https://你的域名` 即可。

### 4. 数据库迁移与构建

```bash
cd apps/api
pnpm prisma migrate deploy
pnpm prisma db seed   # 可选：写入模板等种子数据
pnpm build
cd ../..

pnpm --filter @biubiu/web build
# 静态产物在 apps/web/dist
```

### 5. 用 systemd 常驻 API

```bash
sudo tee /etc/systemd/system/biubiu-api.service > /dev/null <<'EOF'
[Unit]
Description=BiuBiu Build API
After=network.target mysql.service

[Service]
Type=simple
WorkingDirectory=/path/to/BiuBiuBuild/apps/api
ExecStart=/usr/bin/node dist/index.js
Restart=on-failure
Environment=NODE_ENV=production
# 也可依赖 WorkingDirectory 下的 .env（dotenv 会加载）

[Install]
WantedBy=multi-user.target
EOF

# 把 WorkingDirectory 改成实际路径后：
sudo systemctl daemon-reload
sudo systemctl enable --now biubiu-api
sudo systemctl status biubiu-api
```

### 6. Nginx 反代

```bash
sudo tee /etc/nginx/sites-available/biubiu <<'EOF'
server {
    listen 80;
    server_name 你的域名;

    root /path/to/BiuBiuBuild/apps/web/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # 前端请求 /api/* 转到 Node
    location /api/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        # SSE 生成过程需要较长超时
        proxy_read_timeout 300s;
        proxy_buffering off;
    }
}
EOF

sudo ln -sf /etc/nginx/sites-available/biubiu /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

如需 HTTPS，可用 Certbot：

```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d 你的域名
```

### 7. 更新发布

```bash
cd /path/to/BiuBiuBuild
git pull
pnpm install
cd apps/api && pnpm prisma migrate deploy && pnpm build && cd ../..
pnpm --filter @biubiu/web build
sudo systemctl restart biubiu-api
```

---

## 更多说明

实现思路、完成度与后续扩展见 [`说明文档.md`](./说明文档.md)。
