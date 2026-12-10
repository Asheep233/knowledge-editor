# v1.3.x Backlog（1.3.0 发布后收集）

> 来源：1.3.0 正式版（2026-12-03 发布）后主理人真实使用反馈与调研项。
> 记录规则：只记「已确认要做/待拍板」的项；修复时把状态改为 ✅ 并注明版本与验证方式。

| ID | 类型 | 问题 / 需求 | 优先级 | 目标版本 | 状态 |
|---|---|---|---|---|---|
| UI-1 | 视觉微调 | 文档页眉「元信息行」与正文第一行间距过小 | P3 | 1.3.1 | 📝 待做 |
| UI-2 | 视觉选项 | 图片显示：拆成「显示图片边框」「显示图片图注」两个开关 | P3 | 1.3.1 | 📝 待做 |
| MATH-1 | 公式能力 | LaTeX 公式别名扩展（`\arccot` 等）+ 自动补全目录治理 | P2 | 1.3.1（待拍板） | 🔍 调研完成/待确认 |

---

## UI-1：文档元信息行 → 正文首行间距加大

**来源**：2026-12-09 23:37 主理人截图反馈（v1.3.0 正式版，空文档状态）。
截图现象：标题「Chapters of Wave｜波动学总结笔记」下是「今天 23:36 · 11 字」，紧接着就是正文占位
「开始输入正文…（Markdown 可用：…）」，两行几乎贴在一起。

**现状（代码定位）**：
- 页眉容器：`frontend/src/components/layout/EditorArea.tsx` → `<article data-ke-doc-header class="... pb-2 pt-10">`；
- 覆盖样式：`frontend/src/index.css`：
  - `.focus-paper [data-ke-doc-header] { padding-top: 0 !important; padding-bottom: 4px !important; }`
  - `.ke-editor-prose > :first-child { margin-top: 0; }`
  - `.ke-editor-prose p { margin: 1em 0; }`（首段 top margin 被上面的 first-child 规则清零）
- ⇒ 元信息行到正文首段的实际视觉间距 ≈ 页眉 4px padding + 行盒半行距，明显偏紧。

**期望**：把元信息行与正文首行（含空文档占位 `开始输入正文…`）的视觉间距**再拉大一点**。
建议目标：**20–24px**（比现状约 +16–20px）；具体数值可在实现时用 1440×900 截图微调。

**实现建议**（二选一，不要双加）：
1. 在 `index.css` 增加 Focus 作用域规则：`.focus-paper .ke-editor-prose > :first-child { margin-top: 20px; }`；
2. 或把 `[data-ke-doc-header]` 的 `padding-bottom` 从 4px 调到 20–24px。

**注意**：
- 首块可能是段落 / 标题 / 列表 / 公式 / 表格，间距规则应对**所有首块**一致（不要只对 `p` 生效）；
- 空文档占位符同样是 `.ke-editor-prose` 首段，必须一起生效；
- 打印/PDF 使用独立的 `ke-print-header`（`print.css` 中屏幕页眉隐藏），需同步检查/调整正文首段前间距，
  保持「PDF 与编辑器渲染一致」的既有红线；
- 回归：`verify-ui.cjs` 现有断言不含该间距，实现后需补一条断言（或截图对比）+ 17 图 195/195 全绿；
- 依据：本项属于纯视觉微调，不动 Markdown / 文档模型 / 保存路径。

**验收**：1440×900 下截图对比；元信息行到正文首行 ≥20px；空文档占位与有内容首段一致；打印预览/PDF 页眉同规则；全量测试与视觉验收通过。

---

## UI-2：图片显示边框 —— 新增「隐藏边框」选项

**来源**：2026-12-10 主理人截图反馈（v1.3.0 正式版）：正文中的图片被包在一个带圆角边框/底色的卡片里，
下方还有文件名图注（截图里是 `image.png`），希望**下次更新加一个选项可以隐藏边框**。

**现状（代码定位，两类图片节点都带边框）**：
1. **标准 Markdown 图片**（`![alt](src)`）：`frontend/src/components/editor/nodeviews/ImageNodeView.tsx`
   - 外层 `<div className="w-full rounded-control border border-border bg-card p-2">`；
   - 图注：`title || alt`（`figcaption`，`text-text-3` 12.5px）；
2. **上传/粘贴的附件图片**（`ke-attach` type=image）：`frontend/src/components/editor/nodeviews/AttachmentNodeView.tsx`
   - 外层 `NodeViewWrapper className="ke-attach my-2 rounded-control border border-border bg-card"`；
   - 图注：`caption || title`（`<p>` 居中，12.5px `text-text-3`）。
- 两者都是 Tailwind 类写死边框，没有设置项；截图里图片下方显示 `image.png` 即图注（alt 或 title 为文件名）。

**期望（2026-12-10 主理人拍板：拆成两个开关）**：新增两个全局设置项（默认都开 = 保持现状）：
1. **显示图片边框**（`settings.editor.imageBorder?: boolean`，缺省 true）
2. **显示图片图注**（`settings.editor.imageCaption?: boolean`，缺省 true）

- 位置：设置 → 编辑器 →「图片显示」分组，两个开关；
- 作用范围：**标准 Markdown 图片**与 **`ke-attach` type=image** 两类节点统一生效；
  文件/视频类附件卡片不受影响（它们不是图片）；
- 行为矩阵：
  | 边框 | 图注 | 效果 |
  |---|---|---|
  | 开 | 开 | 现状：卡片边框 + 图注 |
  | 关 | 开 | 无边框/底色/内边距，仅图片 + 灰字图注 |
  | 开 | 关 | 卡片边框，仅图片（无图注） |
  | 关 | 关 | 裸图（最接近标准 Markdown 渲染） |
- 实现：根节点/纸面加 `data-ke-image-border="off"` / `data-ke-image-caption="off"`：
  - 边框：CSS 命中 `.ke-image > div` 与 `.ke-attach[data-ke-attach-type="image"]`（去掉 border/background/padding/圆角）；
  - 图注：给 `ImageNodeView` 的 `<figcaption>` 与 `AttachmentNodeView` 图片分支的 `<p>` 加稳定 data 属性（如 `data-ke-image-caption`），CSS 隐藏；
  - `AttachmentNodeView` 根节点需补 `data-ke-attach-type={type}`（现在只有 `ke-attach` 类，无法用 CSS 区分 image/file/video）；
  - 灯箱（`ImageLightbox`）内的 caption 同步受「显示图片图注」控制（语义一致）；
- 设置持久化：前端 `EditorSettings` 加两个可选 bool；Rust `EditorSettings` 同步加 `image_border: Option<bool>` / `image_caption: Option<bool>`（`#[serde(default)]`，缺省 None=按 true 处理），保证旧 settings.json 兼容；
- PDF/打印：正常导出走 live DOM（同 KaTeX 逻辑），CSS 生效即可；DOM 回退预览需把根属性带进克隆内容；
- 不改 Markdown / 文档格式 / 保存路径；默认值保证老文档零变化；图注隐藏不影响标题/说明的编辑入口（悬浮工具条仍在）。

**不推荐单图属性方案**：标准 `![alt](src)` 没有属性位；要给单图加「隐藏边框」就得引入
`ke-image` 扩展注释或 HTML 包裹，属于格式变更，兼容成本高。若以后确需单图控制，
可只对 `ke-attach` 扩展 `frame?: boolean`（它本来就是 JSON 注释节点），但标准图片仍需全局开关。

**备注**：
- 两个开关互相独立；悬浮工具条（title/caption 编辑）始终保留，属编辑能力，不随显示开关隐藏；
- 图注内容来源：标准图片为 `title || alt`，附件图片为 `caption || title`，不变。

**验收**：默认（开/开）与现状像素一致；四种组合分别截图验证；两类图片节点都生效；
导出 PDF / 打印预览与编辑器一致；设置持久化（Web localStorage / 桌面 settings.json）与旧 schema 兼容；
全量 vitest + `verify-ui.cjs`（补两组开关断言）通过。

---

## MATH-1：LaTeX 公式别名扩展（调研完成，未动工）

**背景**：主理人反馈「arccot、arcsin 不支持」；调研结论（2026-12-06）：
- 当前唯一渲染器 = KaTeX 0.18.7；`\arccot` 确实不支持（KaTeX 只到 `\arcctg`/`\arctg`），
  `\operatorname{arccot}` 可用；
- `\arcsin` 实际渲染正常；「不支持」的体感来自公式模态自动补全：
  `completions('\\arc')` 只返回 8 条（`\arccos`/`\arccosh`/…/`\arcoth`，**`\arcsin` 被 slice(0,8) 截掉**，且 8 条里 6 条 KaTeX 不支持）；
- 补全数据源 `latex-catalog.json`（459 条）来自 MathLive/compute-engine 字典，不是 KaTeX 支持集，
  含 `\R-\bar\Q`、`\operatorname{asRgb}`、`\SI`、`\qty` 等无效条目；
- 升级 KaTeX 到 0.19.1 也不能解决（实测仍不支持 `\arccot/\sech/\arsinh`）。

**推荐方案（待主理人拍板）**：渲染期宏层 + 补全目录治理：
1. 新增中央 `renderKatex()`，内置宏：`\arccot→\operatorname{arccot}`、`\arcsec/\arccsc/\sech/\csch/\arsinh/\arccosh/\artanh/\arcoth/...→\operatorname{...}`；
2. 替换 3 处直连 KaTeX：`MathNodeView.tsx:122`、`MathEditorModal.tsx:83`、`ModulesPage.tsx:134`（PDF 走 live DOM，自动覆盖）；
3. 过滤 `latex-catalog.json` 到 KaTeX 支持集；补全排序改「精确/短前缀优先」，补 `\arcsin`；模板面板加反三角/双曲组；
4. 测试：每个宏无红错、补全无“点开即报错”、模态 E2E、现有 159 文件测试 + 195 验收全绿。

**待确认**：宏范围（只函数类，还是含 `\R/\abs/\dd` 等简写）；对外 Markdown 是否归一成 `\operatorname`；是否顺带评估 KaTeX 0.19.1。
