# 微信读书书架 · DSH 插件

> 书架视图使用 Vue 3 + Element Plus 重写；界面源码在 `ui/`，构建后输出 `client.js`。

在 DSH 左侧栏增加「书架」入口，打开个人微信读书书架：

- 封面网格、全部/在读/有声书筛选、书名/作者搜索
- 点击书籍查看阅读进度、章节数、简介、划线与想法
- 右侧「书架助手」基于书架和当前书籍回答读什么、读到哪、有哪些笔记
- 一条命令扫描/刷新书架
- 页面字号使用 DSH 的 `--dsh-content-font-size`，跟随 DSH 外观里的内容字号设置；封面保持紧凑网格（宽屏六列）\n- 展示微信读书书架分组（archive）：默认「分组」视图以封面拼贴卡片展示，点击进入分组书籍；「全部书籍」视图提供分组筛选 chips 和分组章节标题\n- 未分组书籍作为单独卡片展示（单本时直接显示书名）

## 数据与鉴权

Host 调用微信读书 Agent Gateway：

```text
POST https://i.weread.qq.com/api/agent/gateway
```

API Key 从以下位置读取，按优先级：

1. `WEREAD_API_KEY`
2. 插件配置 `apiKey`
3. `~/.dsh/weread-shelf/api-key.txt`（默认）

Key 只在 Host 使用，不会下发到浏览器。

## 接口

```text
GET  /api/weread/health
GET  /api/weread/shelf?refresh=1
GET  /api/weread/book/:bookId
GET  /api/weread/search?q=三体
POST /api/weread/ask
```

## Agent 工具

- `weread_shelf`
- `weread_book`
- `weread_search`
- `weread_ask`

## 配置

```yaml
- id: dsh-weread-shelf
  config:
    dataDir: ''
    apiKey: ''      # 可留空，使用 apiKeyPath / 环境变量
    apiKeyPath: ''  # 默认 ~/.dsh/weread-shelf/api-key.txt
    cacheMinutes: 5
```

## 验证

```bash
node --check index.js
node --check client.js
```

安装后刷新 DSH Web UI，左侧栏出现「书架」入口。
