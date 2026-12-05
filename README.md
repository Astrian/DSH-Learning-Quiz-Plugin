# DSH Learning Quiz

一个 [DeepSeek Harness](https://github.com/deepseek-ai) 插件：在对话里放一张 Kahoot 风格的交互式测验卡片，记录每题作答，供助手事后复盘。

用户说「考考我 X」「我想入门 X」时，助手加载 `learning-quiz` 技能，用 `propose_action` 提出卡片；卡片在回复下方逐题呈现，答完立即显示对错与解析，最后给出总分。

## 功能

- **单一卡片、多套分组**：一次出多组题（每套一个分组标题），按题推进。
- **单选 / 多选自动推导**：`answer` 只有 1 项即单选，多项即多选；`incorrectOptions` 可为空（全对多选）。
- **即时反馈**：每题提交后标出对错、显示每个选项的解析，答完全部题后进入成绩页。
- **作答留痕**：每次作答写入会话的动作卡片决策；助手可用 `check_quiz` 工具读回成绩和错题，继续追问。
- **跟随主题**：所有颜色取自 DSH 主题 token，浅色 / 深色主题都适配。

## 安装

插件以 DSH bundle 形式分发（`package.json` 的 `dsh.bundle.patch` 指向 `cordis.patch.yml`）。

1. 构建安装包：

   ```sh
   python3 scripts/pack.py
   ```

   产物在 `dist/` 下，形如 `local-dsh-learning-quiz-1.0.5.tgz`。

2. 在 DSH 里安装：**设置 → 插件 → 添加插件** 指向解压后的目录，或让插件管理器安装该 tgz。

安装会同时启用依赖的 `@deepseek-ai/dsh-action-cards` 与 `@deepseek-ai/dsh-client-ui-action-cards`。

## 使用

对话里直接说「考考我 HTTP 缓存」「出几道科目一的题」即可。卡片出现在回复下方：

- 点击选项作答，单选点一次即选中，多选可多选；
- 点「查看答案」提交当前题，显示对错与解析；
- 答完最后一题进入成绩页，可「回顾题目」或「重新作答」。

## 目录结构

```text
index.js                 Host 插件：技能注册、卡片类型、check_quiz 工具、判分
client.js                浏览器端卡片 UI（React，通过 Module Loader 加载）
cordis.patch.yml         插入 action-cards 等插件行
skills/learning-quiz.md  模型指令：何时、如何提出卡片
locale/{en,zh}.json      插件标题、描述与详情页入口
docs/DETAIL.md           插件详情页文档
icon.svg                 插件图标
scripts/pack.py          构建可安装的 tgz（排除 macOS `._*` 文件）
```

## 开发

- 改完源码后执行 `python3 scripts/pack.py` 重新打包，再在 DSH 里重装。
- **不要用 macOS 自带的 `tar` 打包**：它会把文件的 `com.apple.provenance` 扩展属性写成 AppleDouble 成员（`package/locale/._en.json`），DSH 扫描 locale 时会因为 `._en` 不是语言 id 而报错。`scripts/pack.py` 用 Python `tarfile` 构建，并在构建后校验没有这类成员。
- 卡片数据契约：`details.groups[].questions[]`，每题含 `prompt`、`answer[]`、`incorrectOptions[]`，每个选项含 `text` 与 `explanation`。
- 判分在 Host 侧（`computeResults`），客户端只负责收集作答和渲染结果，不参与判定。

## 许可

尚未声明许可证。若要开源，请补充 `LICENSE`（例如 MIT）。
