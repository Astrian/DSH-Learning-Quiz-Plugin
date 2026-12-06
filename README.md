# DSH Learning Quiz

![Screenshot](./assets/screenshot.png)

[中文](#dsh-learning-quiz) | [English](#english)

一个 [DeepSeek Harness](https://github.com/deepseek-ai) 插件：在对话里放一张 Kahoot 风格的交互式测验卡片，记录每题作答，供助手事后复盘。

当你在 DeepSeek Harness 聊天中表达以下意图：

> 「我在研读 Attention is All You Need 论文，出几道题来巩固概念。」
>
> 「我想学习 Rust。」
> 
> 「教教我怎么在桥牌有将定约里数输墩。」
> 
> 「出几道驾驶资格理论考试的题目。」
> 

LLM 就可以出题并使用此工具创建卡片。卡片在回复下方逐题呈现，答完立即显示对错与解析，最后给出总分，还能在追问中回溯你的错题。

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

2. 在 DSH 里安装：**设置 → 插件 → 添加插件**，填入此 GitHub 仓库的链接或解压后的目录，或直接在 DSH 的聊天中让插件管理器安装。

安装会同时启用依赖的 `@deepseek-ai/dsh-action-cards` 与 `@deepseek-ai/dsh-client-ui-action-cards`。

## 使用

对话里直接说「考考我 HTTP 缓存」、「出几道科目一的题」即可。卡片出现在回复下方：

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

## 发布

tag 必须与 `package.json` 的 `version` 一致，CI 会拒绝不匹配的推送：

1. 修改 `package.json` 的 `version` 并提交；
2. 打 tag 并推送：`git tag v1.0.6 && git push origin v1.0.6`；
3. `.github/workflows/release.yml` 会自动构建 tgz、校验产物没有 `._*` 成员、生成 `SHA256SUMS.txt`，并以该 tag 创建 GitHub Release，附带 tgz 与校验和。

Release 里的 tgz 直链可以直接作为安装 spec 使用：`https://github.com/<owner>/<repo>/releases/download/v1.0.6/local-dsh-learning-quiz-1.0.6.tgz`。

## （不）授权

此插件使用「不授权」（Unlicence）协议。这意味着此代码库已在公有领域，任何人可以修改、重分发和销售。详见 [UNLICENSE](./UNLICENSE)。

---

## English

A [DeepSeek Harness](https://github.com/deepseek-ai) plugin that embeds an interactive Kahoot-style quiz card in chat and records your answers so the assistant can review them with you afterward.

When you express intents like these in a DeepSeek Harness chat:

> “I’m studying the *Attention Is All You Need* paper—quiz me on a few questions to reinforce the concepts.”
>
> “I want to learn Rust.”
>
> “Teach me how to count losers in a suit contract in bridge.”
>
> “Give me a few practice questions for the driving theory test.”

The LLM can generate questions and create a quiz card using this tool. The card appears below the reply one question at a time, immediately shows whether you got it right along with explanations, displays your final score at the end, and lets the assistant revisit your missed questions in follow-ups.

### Features

- **Single card, multiple groups**: Present multiple sets of questions in one card (each with a group title) and step through them one by one.
- **Automatic single / multiple choice**: A single item in `answer` renders as single-choice; multiple items render as multiple-choice. `incorrectOptions` can be empty (all-correct multiple choice).
- **Instant feedback**: Submitting each question highlights right/wrong answers and reveals explanations for every option, leading to a results screen once all questions are completed.
- **Answer history**: Every submission is saved as an action-card decision in the session; the assistant can read back your score and missed questions via the `check_quiz` tool for follow-up coaching.
- **Theme-aware**: All colors use DSH theme tokens, adapting automatically to both light and dark themes.

### Installation

The plugin is distributed as a DSH bundle (`dsh.bundle.patch` in `package.json` points to `cordis.patch.yml`).

1. Build the package:

   ```sh
   python3 scripts/pack.py
   ```

   The output is written to `dist/`, e.g. `local-dsh-learning-quiz-1.0.5.tgz`.

2. Install in DeepSeek Harness: go to **Settings → Plugins → Add Plugin** and point to the URL of this GitHub repository or the extracted directory, or request to install via a chat thread of DeepSeek Harness.

Installation automatically enables the required dependencies `@deepseek-ai/dsh-action-cards` and `@deepseek-ai/dsh-client-ui-action-cards`.

### Usage

Simply say something like *“Quiz me on HTTP caching”* or *“Give me some driving theory test questions”* in chat. The card appears below the reply:

- Click options to answer—single-choice selects immediately, while multiple-choice allows selecting multiple options;
- Click **Check answer** to submit the current question and view correctness and explanations;
- Finishing the last question opens the results view, where you can **Review questions** or **Start over**.

### Directory Structure

```text
index.js                 Host plugin: skill registration, card type, check_quiz tool, grading
client.js                Browser-side card UI (React, loaded via Module Loader)
cordis.patch.yml         Injects action-cards and related plugin entries
skills/learning-quiz.md  Model instructions: when and how to present quiz cards
locale/{en,zh}.json      Plugin title, description, and detail page entry
docs/DETAIL.md           Plugin detail page documentation
icon.svg                 Plugin icon
scripts/pack.py          Builds an installable .tgz (excluding macOS `._*` files)
```

### Development

- After editing the source code, run `python3 scripts/pack.py` to repackage and reinstall in DSH.
- **Do not use macOS's built-in `tar` to package**: it writes `com.apple.provenance` extended attributes as AppleDouble entries (`package/locale/._en.json`), causing DSH to error out when scanning locales because `._en` is not a valid language ID. `scripts/pack.py` builds the archive with Python's `tarfile` and verifies that no such entries exist afterward.
- Card data contract: `details.groups[].questions[]`, where each question has `prompt`, `answer[]`, and `incorrectOptions[]`, and each option has `text` and `explanation`.
- Grading runs on the Host side (`computeResults`); the client only collects answers and renders results without performing grading.

### Releasing

The tag must match `package.json`'s `version`; CI rejects a mismatch:

1. Bump `version` in `package.json` and commit it;
2. Tag and push: `git tag v1.0.6 && git push origin v1.0.6`;
3. `.github/workflows/release.yml` builds the tarball, checks that it contains no `._*` members, writes `SHA256SUMS.txt`, and creates a GitHub Release for the tag with both assets attached.

The release asset URL can be used directly as an install spec: `https://github.com/<owner>/<repo>/releases/download/v1.0.6/local-dsh-learning-quiz-1.0.6.tgz`.

### (Un)license

This plugin is released under the Unlicense. This means the repository is in the public domain, and anyone is free to modify, redistribute, and sell it. See [Unlicense](./Unlicense) for details.
