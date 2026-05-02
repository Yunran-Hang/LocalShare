# 📁 LocalShare - 局域网文件共享平台

<p align="center">
  <strong>一款基于 Vue 3 + Node.js 的现代化局域网文件共享与在线播放平台</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Vue-3.x-4FC08D?style=flat-square&logo=vue.js&logoColor=white" alt="Vue 3">
  <img src="https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Express-4.x-000000?style=flat-square&logo=express&logoColor=white" alt="Express">
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.x-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square" alt="License">
</p>

---

## ✨ 项目简介

**LocalShare** 是一个功能强大的局域网文件共享平台，专为家庭、办公室或小型团队设计。它支持视频在线播放、文档实时预览、大文件分片上传等核心功能，无需复杂的配置即可快速部署使用。

### 🎯 核心特性

- 🎬 **视频在线播放** - 支持 MP4/WebM 等格式，Range 请求分段加载，流畅播放不卡顿
- 📄 **文档预览** - 在线预览 Word(.docx)、Excel(.xlsx)、PowerPoint(.pptx)、PDF 等文件
- 📤 **大文件上传** - 支持最大 2GB 文件，5MB 分片上传，断点续传，秒传机制
- 🔐 **设备识别** - 基于浏览器指纹自动生成唯一设备ID，无需注册登录
- ⏰ **临时存储** - 默认 24 小时过期自动清理，节省存储空间
- 📱 **响应式设计** - 完美适配手机、平板、桌面端
- 🎨 **现代 UI** - 基于 Tailwind CSS 的清新界面，流畅动画效果
- 🔒 **安全防护** - 文件类型白名单、XSS 防护、路径遍历防护

---

## 🖼️ 功能演示

### 首页 - 文件浏览与分享
```
┌─────────────────────────────────────┐
│ [Logo] LocalShare         [导航栏]   │
├─────────────────────────────────────┤
│ [设备信息卡片]                      │
│ ┌─────────────────────────┐        │
│ │ 📱 设备A1B2-C3D4...     │        │
│ │ 昵称: 我的电脑    [编辑] │        │
│ └─────────────────────────┘        │
├─────────────────────────────────────┤
│ 共享文件                    [搜索框]│
├──────────┬──────────┬──────────────┤
│ [▶视频]  │ [▶视频]  │ [📄文档.pdf] │
│ [🖼图片]  │ [▶视频]  │ [📊表格.xlsx]│
│ ...       │ ...       │ ...         │
├──────────┴──────────┴──────────────┤
│              [+ 上传按钮]           │
└─────────────────────────────────────┘
```

### 视频播放页面
```
┌─────────────────────────────────────┐
│ ← 返回列表                          │
├─────────────────────────────────────┤
│ ┌─────────────────────────────┐     │
│ │                             │     │
│ │      ▶ HTML5 视频播放器      │     │
│ │  (支持全屏/音量/进度控制)     │     │
│ └─────────────────────────────┘     │
├─────────────────────────────────────┤
│ 视频名称.mp4                  [下载] │
│ 大小: 500MB · 上传于 10分钟前       │
│ 👤 上传者: 设备A1B2 · 👁 下载: 5次  │
└─────────────────────────────────────┘
```

---

## 🛠️ 技术栈

### 前端技术
| 技术 | 版本 | 用途 |
|------|------|------|
| Vue 3 | ^3.4.21 | 渐进式 JavaScript 框架 (Composition API) |
| Vite | ^5.1.6 | 新一代前端构建工具 |
| Tailwind CSS | ^3.4.1 | 实用优先的 CSS 框架 |
| Pinia | ^2.1.7 | Vue 状态管理库 |
| Vue Router | ^4.3.0 | 客户端路由 |
| Axios | ^1.6.7 | HTTP 客户端 |
| Lucide Icons | ^0.344.0 | 现代图标库 |

### 后端技术
| 技术 | 版本 | 用途 |
|------|------|------|
| Node.js | 18+ | JavaScript 运行时 (ES Modules) |
| Express | ^4.18.2 | Web 应用框架 |
| Multer | ^1.4.5-lts.1 | 文件上传中间件 |
| crypto-js | ^4.2.0 | 加密库 (SHA-256) |
| node-cron | ^3.0.3 | 定时任务调度 |
| jsonfile | ^6.1.0 | JSON 文件读写 |
| fs-extra | ^11.2.0 | 文件系统操作扩展 |

### 文档预览库
| 库 | 用途 |
|----|------|
| mammoth | Word (.docx) 文档解析 |
| xlsx + handsontable | Excel (.xlsx) 表格渲染 |

---

## 📁 项目结构

```
network-video-online-player/
├── client/                          # 前端项目 (Vue 3)
│   ├── public/
│   │   └── favicon.svg              # 网站图标
│   ├── src/
│   │   ├── api/                     # API 接口封装
│   │   │   ├── deviceApi.js         # 设备相关接口
│   │   │   └── fileApi.js           # 文件相关接口
│   │   ├── assets/styles/           # 全局样式
│   │   ├── components/              # 组件目录
│   │   │   ├── common/              # 通用组件
│   │   │   │   ├── AppHeader.vue    # 页头导航
│   │   │   │   ├── AppFooter.vue    # 页脚
│   │   │   │   ├── Modal.vue        # 模态框
│   │   │   │   ├── Toast.vue        # 提示消息
│   │   │   │   └── ...
│   │   │   ├── device/              # 设备组件
│   │   │   │   └── DeviceInfoCard.vue
│   │   │   ├── document/            # 文档预览组件
│   │   │   │   ├── DocumentViewer.vue
│   │   │   │   ├── WordViewer.vue   # Word 预览
│   │   │   │   ├── ExcelViewer.vue  # Excel 预览
│   │   │   │   ├── PptViewer.vue    # PPT 预览
│   │   │   │   └── PdfViewer.vue    # PDF 预览
│   │   │   └── file/                # 文件组件
│   │   │       ├── FileCard.vue     # 文件卡片
│   │   │       ├── FileIcon.vue     # 文件图标
│   │   │       ├── FileUploader.vue # 上传组件
│   │   │       └── ProgressBar.vue  # 进度条
│   │   ├── composables/             # 组合式函数
│   │   │   ├── useDocumentPreview.js
│   │   │   └── useVideoThumbnail.js
│   │   ├── router/index.js          # 路由配置
│   │   ├── stores/                  # Pinia 状态管理
│   │   │   ├── deviceStore.js
│   │   │   └── fileStore.js
│   │   ├── views/                   # 页面视图
│   │   │   ├── HomeView.vue         # 首页
│   │   │   ├── PlayerView.vue       # 播放器页
│   │   │   └── ShareView.vue        # 我的分享页
│   │   ├── App.vue                  # 根组件
│   │   └── main.js                  # 入口文件
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js               # Vite 配置
│   ├── tailwind.config.js           # Tailwind 配置
│   └── postcss.config.js            # PostCSS 配置
│
├── server/                          # 后端项目 (Node.js)
│   ├── src/
│   │   ├── config/index.js          # 全局配置
│   │   ├── controllers/             # 控制器
│   │   │   ├── deviceController.js
│   │   │   └── fileController.js
│   │   ├── data/                    # 数据存储 (JSON)
│   │   │   ├── devices.json         # 设备数据
│   │   │   └── files.json           # 文件元数据
│   │   ├── routes/                  # 路由定义
│   │   │   ├── deviceRoutes.js
│   │   │   └── fileRoutes.js
│   │   ├── services/                # 业务逻辑层
│   │   │   ├── deviceService.js
│   │   │   ├── fileService.js
│   │   │   └── storageService.js
│   │   └── utils/                   # 工具函数
│   │       ├── cleanupScheduler.js  # 定时清理任务
│   │       └── windowsOptimizer.js  # Windows 系统优化
│   ├── app.js                       # 应用入口
│   ├── uploads/                     # 文件上传目录 (运行时生成)
│   └── package.json
│
├── .gitignore                       # Git 忽略规则
├── README.md                        # 项目说明文档
└── USAGE.md                         # 详细使用指南
```

---

## 🚀 快速开始

### 环境要求

- **Node.js**: >= 18.0.0 (推荐 LTS 版本)
- **npm**: >= 8.0.0 (随 Node.js 安装)
- **操作系统**: Windows / macOS / Linux
- **浏览器**: Chrome / Firefox / Safari / Edge (现代浏览器)

### 1️⃣ 克隆项目

```bash
git clone https://github.com/Yunran-Hang/LocalShare.git
cd network-video-online-player
```

### 2️⃣ 安装依赖

分别安装前端和后端依赖：

```bash
# 安装后端依赖
cd server
npm install

# 安装前端依赖
cd ../client
npm install
```

### 3️⃣ 启动服务

#### 方式一：开发模式（推荐）

打开两个终端窗口：

**终端 1 - 启动后端服务**
```bash
cd server
npm run dev
```
✅ 服务启动成功后会看到：
```
╔══════════════════════════════════════════╗
║                                          ║
║   📁 LocalShare - 文件共享服务已启动     ║
║                                          ║
║   📍 本地访问: http://localhost:3000     ║
║                                          ║
║   按 Ctrl+C 停止服务                     ║
║                                          ║
╚══════════════════════════════════════════╝
```

**终端 2 - 启动前端开发服务器**
```bash
cd client
npm run dev
```
✅ 前端启动成功后会看到：
```
  VITE v5.1.6  ready in XXX ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

#### 方式二：生产模式

```bash
# 1. 构建前端
cd client
npm run build

# 2. 启动后端（会自动托管构建后的静态文件）
cd ../server
npm start
```

### 4️⃣ 访问应用

打开浏览器访问：**http://localhost:5173**

> 💡 **提示**: 如果要让局域网内其他设备访问，请使用 `http://你的IP地址:5173`（如 `http://192.168.1.100:5173`）

---

## 📖 使用指南

### 基础流程

#### 1️⃣ 设备注册与昵称设置

首次访问系统时，会自动基于浏览器指纹生成唯一的设备 ID（格式：`XXXX-XXXX-XXXX-XXXX`），您可以：

- ✅ 设置自定义昵称（2-20 个字符）
- ✅ 一键复制设备 ID
- ✅ 刷新页面后设备 ID 保持不变（存储在 localStorage）

#### 2️⃣ 上传文件

**支持的操作方式：**

- 📌 **点击上传** - 点击右下角 `+` 按钮选择文件
- 📌 **拖拽上传** - 直接将文件拖拽到页面上传区域
- 📌 **批量上传** - 可同时选择多个文件上传

**上传特性：**

| 特性 | 说明 |
|------|------|
| 最大文件大小 | 2 GB |
| 分片大小 | 5 MB / 片 |
| 并发上传 | 最多 3 个分片同时上传 |
| 断点续传 | ✅ 支持（网络恢复后自动继续） |
| 秒传机制 | ✅ 相同文件不重复上传（基于 hash） |
| 进度显示 | 实时显示百分比、速度、剩余时间 |

**支持的文件类型：**

📹 **视频**: `.mp4`, `.webm`, `.ogg`, `.mov`, `.avi`, `.mkv`
📄 **文档**: `.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.ppt`, `.pptx`
🖼️ **图片**: `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`, `.svg`, `.bmp`
🎵 **音频**: `.mp3`, `.wav`, `.ogg`, `.flac`, `.aac`
📦 **压缩包**: `.zip`, `.rar`, `.7z`, `.tar`, `.gz`
💻 **代码**: `.js`, `.py`, `.java`, `.html`, `.css`, `.json`, `.xml`, `.md`
📝 **文本**: `.txt`, `.csv`, `.log`

> ⚠️ **安全限制**: 不允许上传可执行文件（`.exe`, `.bat`, `.cmd`, `.sh`, `.ps1` 等）

#### 3️⃣ 文件查看与播放

**视频文件：**
- 点击视频卡片进入播放页面
- 支持播放/暂停、音量调节、进度跳转、全屏播放
- 自动生成视频缩略图
- Range 请求分段加载，秒开不缓冲

**文档文件：**
- Word (.docx) → 在线预览文本内容
- Excel (.xlsx) → 以表格形式展示
- PowerPoint (.pptx) → 在线预览
- PDF → 浏览器原生 PDF 阅读器
- 其他文件 → 直接下载到本地

#### 4️⃣ 文件管理

访问 **「我的分享」** 页面可以：

- 📊 查看统计数据（总文件数、总大小、分享中数量、下载次数）
- 🔗 复制分享链接给他人
- ❌ 取消分享（软删除，等待自然过期）
- 🗑️ 彻底删除文件（立即删除物理文件和元数据）
- 🔍 搜索过滤文件

---

## ⚙️ 配置说明

### 后端配置文件

位置：[server/src/config/index.js](server/src/config/index.js)

```javascript
{
  port: 3000,                              // 服务端口
  
  upload: {
    chunkSize: 5 * 1024 * 1024,            // 分片大小: 5MB
    maxFileSize: 2 * 1024 * 1024 * 1024,   // 最大文件: 2GB
    allowedTypes: [...],                   // 允许的文件类型白名单
    directory: './uploads'                 // 上传目录
  },
  
  storage: {
    defaultTTL: 24 * 60 * 60 * 1000,       // 过期时间: 24小时 (毫秒)
    maxStorageSize: 10 * 1024 * 1024 * 1024, // 总容量限制: 10GB
    cleanupInterval: 60 * 60 * 1000        // 清理间隔: 1小时
  },
  
  device: {
    nicknameMinLength: 2,                  // 昵称最小长度
    nicknameMaxLength: 20                  // 昵称最大长度
  }
}
```

### 前端代理配置

位置：[client/vite.config.js](client/vite.config.js)

```javascript
server: {
  proxy: {
    '/api': { target: 'http://localhost:3000' },      // API 请求代理
    '/uploads': { target: 'http://localhost:3000' }   // 静态资源代理
  }
}
```

### 环境变量（可选）

在 `server` 目录下创建 `.env` 文件：

```env
PORT=3000                    # 服务端口
NODE_ENV=development         # 环境模式 (development/production)
```

---

## 📡 API 接口文档

### 设备管理接口

| 方法 | 路径 | 说明 | 参数 |
|------|------|------|------|
| POST | `/api/device/register` | 注册/获取设备 ID | fingerprint, userAgent 等 |
| PUT | `/api/device/:id/nickname` | 修改设备昵称 | `{ nickname: string }` |
| GET | `/api/device/:id` | 获取设备信息 | - |

### 文件管理接口

| 方法 | 路径 | 说明 | 参数 |
|------|------|------|------|
| GET | `/api/files` | 获取公开文件列表 | page, limit, search |
| GET | `/api/files/my` | 获取我的上传文件 | - |
| GET | `/api/file/:id` | 获取文件详情 | - |
| POST | `/api/file/upload/init` | 初始化上传 | `{ fileName, fileSize, fileType }` |
| POST | `/api/file/upload/chunk` | 上传分片 | FormData (chunk, chunkIndex, uploadId) |
| POST | `/api/file/upload/complete` | 完成上传合并 | `{ uploadId, totalChunks, fileName }` |
| DELETE | `/api/file/:id/share` | 取消分享 | - |
| DELETE | `/api/file/:id` | 彻底删除文件 | - |
| GET | `/api/file/:id/download` | 下载文件 | - |
| GET | `/api/file/:id/stream` | 视频流播放 | Range header |

### 系统接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/health` | 健康检查（返回状态、运行时间、内存使用） |

---

## 🌐 局域网部署指南

### 让其他设备访问

1. **确保所有设备连接同一网络**（WiFi 或局域网）
2. **获取本机 IP 地址**：
   - Windows: 打开命令行输入 `ipconfig`，找到 IPv4 地址
   - macOS/Linux: 终端输入 `ifconfig` 或 `ip addr`
3. **其他设备访问**：`http://你的IP地址:5173`
   - 例如：`http://192.168.1.100:5173`

### 防火墙设置（Windows）

如果其他设备无法访问，可能需要开放防火墙：

1. 打开 **Windows Defender 防火墙**
2. 点击 **高级设置** → **入站规则** → **新建规则**
3. 选择 **端口** → **TCP** → 输入 `3000, 5173`
4. 选择 **允许连接**
5. 勾选 **域、专用、公用**
6. 命名为 "LocalShare" 并完成

### 生产环境建议

- ✅ 使用 **PM2** 管理 Node.js 进程（自动重启）
- ✅ 配置 **Nginx** 反向代理 + HTTPS
- ✅ 设置 **文件过期时间** 根据实际需求调整
- ✅ 定期备份 `uploads/` 和 `server/src/data/` 目录
- ✅ 监控磁盘空间使用情况

---

## ❓ 常见问题

### Q1: 上传大文件失败？

**可能原因及解决方案：**
- 检查文件是否超过 **2GB** 限制
- 确保网络稳定（断点续传会在网络恢复后继续）
- 查看浏览器控制台是否有错误信息
- 检查服务器磁盘空间是否充足
- 确认文件类型在白名单中

### Q2: 视频无法播放？

**排查步骤：**
- 确认是支持的视频格式（推荐 MP4/H.264 编码）
- 检查浏览器是否支持 HTML5 视频（IE 不支持）
- 尝试刷新页面或清除浏览器缓存
- 查看文件是否已过期（默认 24 小时后自动删除）
- 检查浏览器控制台是否有 CORS 错误

### Q3: 设备每次刷新都变化？

**正常行为说明：**
- 设备 ID 存储在浏览器 `localStorage` 中
- 如果使用了 **隐私/无痕模式** 或 **清除了浏览器数据**，会生成新 ID
- 这是预期行为，不影响正常使用
- 同一浏览器正常模式下 ID 会保持不变

### Q4: 如何修改文件过期时间？

编辑 [server/src/config/index.js](server/src/config/index.js)：

```javascript
storage: {
  defaultTTL: 24 * 60 * 60 * 1000   // 修改为所需时间（毫秒）
  // 示例：7天 = 7 * 24 * 60 * 60 * 1000
  // 示例：1小时 = 60 * 60 * 1000
}
```

修改后重启后端服务生效。

### Q5: 文件被自动删除了？

**这是正常现象：**
- 默认情况下，文件会在 **24 小时** 后自动过期删除
- 定时任务每小时扫描一次，清理过期文件
- 可通过配置 `defaultTTL` 调整过期时间
- 手动「取消分享」不会立即删除，而是等待自然过期

### Q6: 支持多少个设备同时使用？

**理论上无限制**，受限于：
- 服务器硬件性能（CPU、内存、网络带宽）
- 磁盘存储空间（默认上限 10GB）
- 网络带宽（局域网通常千兆，足够使用）

---

## 📊 性能指标

| 指标 | 数值 |
|------|------|
| 首屏加载时间 | < 2 秒 |
| API 平均响应时间 | < 200 ms |
| 文件上传速度 | 取决于网络带宽（支持并发分片） |
| 视频播放启动延迟 | < 1 秒（Range 请求） |
| 同时在线设备数 | 受限于服务器资源 |
| 内存占用（空闲） | ~50-80 MB (Node.js) |

---

## 🔒 安全特性

- ✅ **文件类型白名单** - 禁止上传可执行文件（exe/bat/cmd 等）
- ✅ **XSS 攻击防护** - 用户输入严格过滤和转义
- ✅ **路径遍历防护** - 防止非法访问系统文件
- ✅ **设备权限验证** - 只能操作自己上传的文件
- ✅ **CORS 跨域配置** - 严格的跨域访问控制
- ✅ **API 错误统一处理** - 不泄露敏感信息
- ✅ **请求体大小限制** - 防止大体积攻击（10MB 限制）

---

## 🚧 未来计划

### 功能增强
- [ ] 添加用户认证系统（密码/二维码登录）
- [ ] 支持评论和点赞功能
- [ ] 添加视频转码服务（适配不同设备）
- [ ] 实现实时聊天室（WebSocket）
- [ ] 支持批量操作（批量上传/删除/下载）
- [ ] 添加文件分类和标签系统
- [ ] 实现分享二维码生成
- [ ] 添加访问统计和分析面板
- [ ] 支持文件夹上传和解压

### 技术优化
- [ ] 添加单元测试（Vitest）
- [ ] 添加 E2E 测试（Playwright/Cypress）
- [ ] 实现前端路由懒加载
- [ ] 添加 Service Worker 离线支持 (PWA)
- [ ] 优化大文件列表虚拟滚动
- [ ] 添加国际化多语言支持 (i18n)
- [ ] 数据库支持（可选 MySQL/MongoDB）
- [ ] Docker 容器化部署

---

## 🤝 贡献指南

欢迎贡献代码！请遵循以下步骤：

1. **Fork** 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 **Pull Request**

### 代码规范

- 使用 ESModules 语法 (`import/export`)
- 遵循 Vue 3 Composition API 风格
- 组件命名采用 PascalCase
- 文件命名采用 camelCase
- 提交信息遵循 Conventional Commits 规范

---

## 📄 许可证

本项目基于 **MIT License** 开源协议发布。

```
MIT License

Copyright (c) 2026 LocalShare

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF, OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 🙏 致谢

感谢以下开源项目和技术社区：

- [Vue.js](https://vuejs.org/) - 渐进式 JavaScript 框架
- [Express.js](https://expressjs.com/) - Node.js Web 框架
- [Tailwind CSS](https://tailwindcss.com/) - 实用优先的 CSS 框架
- [Vite](https://vitejs.dev/) - 下一代前端构建工具
- [Lucide Icons](https://lucide.dev/) - 美观的图标库

---

## 📞 联系方式

如有问题或建议，欢迎通过以下方式联系：

- 📧 提交 [Issue](https://github.com/your-username/network-video-online-player/issues)
- 💬 发起 [Discussion](https://github.com/your-username/network-video-online-player/discussions)
- 📝 提交 [Pull Request](https://github.com/your-username/network-video-online-player/pulls)

---

<p align="center">
  <strong> Made with ❤️ by LocalShare Team </strong>
</p>

<p align="center">
  <sub>⭐ 如果这个项目对你有帮助，请给一个 Star 支持一下！</sub>
</p>

---
