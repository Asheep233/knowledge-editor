# v1.3.x Backlog（1.3.0 发布后收集）

> 来源：1.3.0 正式版（2026-12-03 发布）后主理人真实使用反馈与调研项。
> 记录规则：只记「已确认要做/待拍板」的项；修复时把状态改为 ✅ 并注明版本与验证方式。

| ID | 类型 | 问题 / 需求 | 优先级 | 目标版本 | 状态 |
|---|---|---|---|---|---|
| UI-1 | 视觉微调 | 文档页眉「元信息行」与正文第一行间距过小 | P3 | 1.3.1 | 📝 待做 |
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
