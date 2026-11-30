# Jeven 个人主页

单页静态站点，无需构建。默认是浅色编辑画布（暖灰底、高对比正文、橙色强调 `#ea6a28` / `#f7770f`），可切换深色；选择记在 `localStorage`，首屏脚本会在绘制前应用，避免闪烁。

全屏 Matrix 代码雨和开机序列不再挡住首页。页头和页脚有一个 **Matrix** 开关，打开后才是原来的绿色雨和可重播的终端入场。默认英文，可切换简体中文。

## 栏目

- **交互指南**：沿水（已上线，课程在 `http://jevenzzh.tech/alongwater/`）、OpenDuck Mini（初版上线，课程在 `http://jevenzzh.tech/openduck/`）、FarmBot × Food Robotics（已上线，`Live` / `已上线`，课程在 `http://jevenzzh.tech/farmbot/`）。宽屏三列等分，1080px 以下改为单列，避免第三张卡片单独落在下一行。实验室里的 FarmBot 卡片有一条指向同一详情页的入口（英文 `Read the FarmBot × Food Robotics deep dive →`，中文 `查看 FarmBot × Food Robotics 实操详情页 →`）。个人主页仍在 `https://jevenzh.github.io`。旧书签 `#outline`、`#academy`、`#atlas`、`#field` 会跳到课程站对应位置。
- **AI 工程实践**：五个可切换的判断（LLM、RAG、智能体、评测、微调与推理），带内联 SVG 流程，以及温度滑杆、工作流/智能体切换、`p^n` 可靠度计算。
- **实验室、经历、教育与专利、联系**：保留原有公开经历、学位和三件专利全文。

## 本地预览

在仓库根目录执行：

```bash
python3 -m http.server 8080
```

浏览器打开：http://localhost:8080

本地检查：

```bash
node qa/check.mjs
```

## 文件

| 文件 | 说明 |
|------|------|
| `index.html` | 页面结构与中英文文案 |
| `styles.css` | 浅色/深色画布、玻璃页头、移动端底栏、Matrix 主题 |
| `theme.js` | 深色与 Matrix 开关 |
| `practice.js` | 五个支柱的交互 |
| `lang.js` | 全站 EN / 中文切换 |
| `matrix.js` | 仅在 Matrix 模式下落雨 |
| `intro.js` | 可选的终端入场，默认不播放 |
| `talk.js` | 预设的 “Talk with Jeven” 说明 |
| `qa/check.mjs` | 内容、主题、支柱与布局检查 |

## 字体（Google Fonts CDN）

- **Outfit** — 标题
- **Source Sans 3** / **Noto Sans SC** — 正文与中文
- **IBM Plex Mono** — 标签与图中的短字
- **Share Tech Mono** / **VT323** — 只用于 Matrix 终端入场

## 部署

推送到 `master` 后，`.github/workflows/publish.yml` 会把静态文件强制发布到 `gh-pages`。个人主页仍是 [https://jevenzh.github.io](https://jevenzh.github.io)，不迁到 `jevenzzh.tech`。课程和现场教材放在 `http://jevenzzh.tech`（目前只有 HTTP）。联系区展示已经公开的邮箱、站点和 GitHub；LinkedIn / X 链接尚未补全。
