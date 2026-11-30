<div align="center">

<img src="icon.svg" width="88" alt="DSH WeRead Shelf" />

# DSH 微信读书书架

**在你的 DeepSeek Harness 里，打开一座私人图书馆。**

书架、阅读进度、划线想法、分组整理，以及一个真正了解你藏书的阅读助手。

[![DSH Plugin](https://img.shields.io/badge/DSH-Plugin-4B6EF5?style=flat-square)](https://github.com/codel6i/dsh-weread-shelf)
[![Version](https://img.shields.io/badge/version-0.4.16-4B6EF5?style=flat-square)](https://github.com/codel6i/dsh-weread-shelf)
[![Vue 3](https://img.shields.io/badge/Vue-3.5-42B883?style=flat-square&logo=vue.js&logoColor=white)](https://vuejs.org/)
[![Element Plus](https://img.shields.io/badge/Element%20Plus-2.14-409EFF?style=flat-square)](https://element-plus.org/)
[![Node](https://img.shields.io/badge/Node-%3E%3D22.5-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)

</div>

---

## 预览

| 书架总览 | 按分组整理 |
| --- | --- |
| ![书架总览](docs/screenshots/bookshelf.png) | ![分组视图](docs/screenshots/groups.png) |

![书籍详情](docs/screenshots/book-detail.png)

## 功能

- **书架总览**：封面网格、藏书统计、最近阅读排序
- **快速筛选**：全部书籍、分组、在读、有声书
- **搜索**：按书名、作者、分类检索
- **分组视图**：封面拼贴卡片，点击进入分组书籍
- **书籍详情**：阅读进度、章节数、划线、想法、简介
- **阅读统计**：查看本周 / 本月 / 今年 / 全部累计阅读时长、阅读天数、日均时长、读得最多的书和阅读偏好
- **书籍阅读时长**：书籍详情展示这本书累计阅读时间
- **书架助手**：结合当前书籍和书架内容，回答「接下来读什么」「整理这本书的笔记」
- **一键同步**：从微信读书刷新最新书架与阅读进度
- **DSH 主题适配**：跟随 DSH 内容字号，并优先使用 Element Plus 主题变量
- **本地优先**：API Key 只保留在 Host 端，不会下发到浏览器

## 技术栈

| 层 | 技术 |
| --- | --- |
| DSH Host | Node.js ESM Plugin |
| UI | Vue 3 + Element Plus |
| UI 构建 | esbuild |
| DSH 接入 | React slot bridge |
| 数据源 | 微信读书 Agent Gateway |

> DSH 的界面渲染器是 React，Element UI 2 面向 Vue 2，因此这里使用 **Element Plus（Vue 3）**，通过一个轻量的 React Bridge 挂载到 DSH 主面板。

## 安装

1. 在 [Releases](https://github.com/codel6i/dsh-weread-shelf/releases) 下载最新的 `.tgz` 插件包。
2. 打开 DSH 的插件管理，选择「安装本地插件」并选中该文件。
3. 刷新 DSH，左侧栏出现「书架」入口。

也可以从源码打包：

```bash
git clone https://github.com/codel6i/dsh-weread-shelf.git
cd dsh-weread-shelf
npm pack
```

## 配置

```yaml
- id: dsh-weread-shelf
  config:
    dataDir: ''
    apiKey: ''      # 可留空，使用 apiKeyPath / 环境变量
    apiKeyPath: ''  # 默认 ~/.dsh/weread-shelf/api-key.txt
    cacheMinutes: 5
```

API Key 读取优先级：

1. 环境变量 `WEREAD_API_KEY`
2. 插件配置 `apiKey`
3. 文件 `~/.dsh/weread-shelf/api-key.txt`

## 使用

1. 打开左侧栏「书架」。
2. 点击「同步书架」获取最新数据。
3. 在「全部书籍」「分组」「在读」「有声书」之间切换。
4. 点击书籍封面查看阅读进度、笔记和简介。
5. 在右侧「书架助手」里直接提问。

## API

Host 端暴露本地只读 API：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/weread/health` | 健康检查与 Key 状态 |
| `GET` | `/api/weread/shelf?refresh=1` | 获取书架，可强制刷新 |
| `GET` | `/api/weread/stats?mode=monthly` | 阅读统计，mode 支持 weekly/monthly/annually/overall |
| `GET` | `/api/weread/book/:bookId` | 获取书籍详情、进度与笔记 |
| `GET` | `/api/weread/search?q=三体` | 搜索微信读书 |
| `POST` | `/api/weread/ask` | 书架助手问答 |

## Agent 工具

- `weread_shelf`：读取书架
- `weread_book`：读取单本书籍详情
- `weread_search`：搜索书籍
- `weread_ask`：基于书架与当前书籍问答

## 项目结构

```text
dsh-weread-shelf/
├── index.js                 # DSH Host 入口
├── client.js                # 构建后的 Web Client
├── lib/
│   ├── api.js               # 本地 HTTP API
│   ├── assistant.js         # 书架助手回答编排
│   ├── llm.js               # DSH LLM 适配
│   ├── tools.js             # Agent 工具注册
│   └── weread-client.js     # 微信读书 Gateway 客户端
├── ui/                      # Vue 3 + Element Plus 源码
│   ├── App.js
│   ├── main.js
│   ├── styles.js
│   ├── build.mjs
│   └── package.json
├── docs/screenshots/        # README 截图
├── locale/
├── cordis.patch.yml
└── package.json
```

## 开发

```bash
# 安装 UI 依赖（国内镜像）
cd ui
npm install --registry=https://registry.npmmirror.com

# 构建 client.js
npm run build

# 语法检查
node --check ../client.js
node --check ../index.js
```

修改 UI 后需要重新构建 `client.js`；不要手工编辑构建产物。

## 验证清单

- `npm run build` 成功
- `node --check index.js` 通过
- `node --check client.js` 通过
- 书架加载与统计正常
- 全部书籍 / 分组 / 在读 / 有声书切换正常
- 搜索、清空、分组返回正常
- 书籍详情弹窗正常
- 书架助手开关与关闭后布局正常

## 隐私

- 微信读书 API Key 仅在 Host 端使用
- 本地 API 仅接受 loopback 请求
- 不向任何第三方上传书架内容
- 书架助手只把当前问题、书架摘要和当前书籍上下文发送给 DSH 配置的模型

## 兼容性

- DSH Desktop / Web
- Node.js `>=22.5`
- 现代 Chromium WebView

---

<div align="center">

**把阅读，留在此刻。**

Made for [DeepSeek Harness](https://github.com/codel6i/dsh-weread-shelf)

</div>
