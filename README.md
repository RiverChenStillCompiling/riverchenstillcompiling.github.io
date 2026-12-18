# 陈一川 · 个人学术网站

纯静态多页面个人学术网站，零外部依赖，可在 Safari / Chrome 本地文件模式或 HTTP 服务器下打开，也可直接免费部署到 GitHub Pages 或 Cloudflare Pages。

## 目录结构

```text
academic-site/
├── index.html                  # 主页：简介 + 论文 + 近期动态
├── research.html               # 论文：已发表 / 预印本，摘要展开与 BibTeX
├── about.html                  # 关于：背景、教育、联系
├── stories.html                # 随笔目录
├── stories/persona-goodbye.html # 随笔：我最讨厌不告而别
├── papers/
│   ├── proactive-memory.html   # 研究笔记：主动回忆的规模代价（含交互图）
│   └── repetition-lock.html    # 研究笔记：复读循环锁死与 DRY-C（含交互图）
├── site-data.js                # ★ 日常维护只改这里：链接、BibTeX、近期动态
├── styles.css                  # 配色"栀子"：近白纸底 + 磨砂叶绿，夜读模式同色系
├── assets/                     # 照片 portrait.jpg、网页小图标 favicon.svg
├── shared.js                   # 中英切换、主题切换、链接渲染
└── demos.js                    # 研究笔记里的交互图
```

## 本地预览

```bash
python3 -m http.server 8866 --bind 127.0.0.1
```

浏览器访问 `http://127.0.0.1:8866`。
