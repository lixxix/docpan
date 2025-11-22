# DocPan - 文档格式转换器

<div align="center">

📄 一个基于 Tauri 2.0 和 Pandoc 的跨平台文档格式转换桌面应用

![screenshot](./screenshot.jpg)

[![Tauri](https://img.shields.io/badge/Tauri-2.0-blue.svg)](https://tauri.app/)
[![React](https://img.shields.io/badge/React-19.1-61dafb.svg)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6.svg)](https://www.typescriptlang.org/)
[![Rust](https://img.shields.io/badge/Rust-2021-orange.svg)](https://www.rust-lang.org/)

</div>

## ✨ 特性

- 🚀 **高性能桌面应用** - 基于 Tauri 2.0 构建，体积小、速度快
- 📝 **多格式支持** - 支持 20+ 种文档格式互转（DOCX, PDF, Markdown, HTML, LaTeX 等）
- 🎨 **现代化 UI** - 使用 React 19 + TailwindCSS 打造美观的用户界面
- 🔄 **批量转换** - 支持多文件同时转换，提高工作效率
- 🖱️ **拖拽操作** - 支持拖拽文件到应用窗口，操作更便捷
- 🎯 **智能检测** - 自动识别文件格式，无需手动选择源格式
- 🌏 **中文优化** - 内置中文字体支持，PDF/DOCX 转换效果更佳
- 💾 **灵活输出** - 可自定义输出路径，或默认保存到源文件目录

## 📦 支持的格式

### 源格式（可转换自）
- **文档格式**: DOCX, DOC, ODT, RTF
- **标记语言**: Markdown, HTML, LaTeX, reStructuredText, Org Mode, MediaWiki, DocBook
- **电子书**: EPUB
- **其他**: XML, TXT

### 目标格式（可转换为）
- **文档格式**: PDF, DOCX, ODT, RTF
- **标记语言**: Markdown, HTML, LaTeX, reStructuredText, Org Mode, MediaWiki, AsciiDoc
- **演示文稿**: PPTX, Beamer
- **电子书**: EPUB 3
- **其他**: Plain Text, Jira/Confluence

## 🛠️ 技术栈

### 前端
- **框架**: React 19.1
- **构建工具**: Vite 7.0
- **语言**: TypeScript 5.8
- **样式**: TailwindCSS 4.1
- **图标**: Lucide React

### 后端
- **框架**: Tauri 2.0
- **语言**: Rust 2021 Edition
- **插件**:
  - `tauri-plugin-shell` - Shell 命令执行
  - `tauri-plugin-dialog` - 文件对话框
  - `tauri-plugin-opener` - 文件打开

### 核心依赖
- **Pandoc** - 文档格式转换引擎
- **Tectonic** - LaTeX 引擎（PDF 生成）

## 🚀 快速开始

### 前置要求

1. **Node.js** (建议 18.x 或更高)
2. **Rust** (最新稳定版)
3. **Pandoc** (需要作为 sidecar 打包)
4. **Tectonic** (可选，用于 PDF 生成)

### 安装依赖

```bash
# 安装前端依赖
npm install

# Rust 依赖会在构建时自动安装
```

### 开发模式

```bash
# 启动开发服务器
npm run dev

# 在新终端中启动 Tauri 应用
npm run tauri dev
```

### 构建应用

```bash
# 构建前端
npm run build

# 构建 Tauri 应用
npm run tauri build
```

## 📖 使用说明

### 基本操作

1. **选择文件**
   - 点击右上角"添加文件"按钮
   - 或直接拖拽文件到应用窗口

2. **设置转换参数**
   - **源格式**: 选择源文件格式（推荐使用"自动检测"）
   - **目标格式**: 选择要转换成的格式
   - **文字字体**: 转换为 PDF/DOCX 时可选择中文字体
   - **输出位置**: 可选择输出目录，默认为源文件目录

3. **开始转换**
   - 点击"开始转换"按钮
   - 等待转换完成
   - 查看文件列表中的状态标识（✓ 完成 / ! 失败）

### 文件类型验证

应用会自动验证上传的文件：
- 只接受支持的文档格式
- 拒绝不支持的文件类型
- 显示清晰的错误提示信息

### 批量转换

- 支持同时选择多个文件
- 实时显示每个文件的转换状态
- 转换完成后显示成功/失败统计

## 🏗️ 项目结构

```
docpan/
├── src/                      # 前端源代码
│   ├── lib/
│   │   └── api.ts           # Tauri API 封装
│   ├── App.tsx              # 主应用组件
│   ├── App.css              # 样式文件
│   └── main.tsx             # 入口文件
├── src-tauri/               # Tauri 后端
│   ├── src/
│   │   ├── cmd/
│   │   │   └── mod.rs       # Pandoc 命令封装
│   │   ├── lib.rs           # 库入口
│   │   └── main.rs          # 应用入口
│   ├── capabilities/
│   │   └── default.json     # 权限配置
│   ├── Cargo.toml           # Rust 依赖
│   └── tauri.conf.json      # Tauri 配置
├── package.json             # Node.js 依赖
├── vite.config.ts           # Vite 配置
├── tailwind.config.js       # TailwindCSS 配置
└── tsconfig.json            # TypeScript 配置
```

## 🔧 核心功能实现

### Pandoc 集成

应用通过 Tauri 的 Shell 插件调用 Pandoc 作为 sidecar 进程：

```rust
// 执行 Pandoc 转换
let command = app.shell().sidecar("pandoc").unwrap();
let output = command.args(&args).output().await;
```

### 转换选项

支持丰富的 Pandoc 参数配置：

- `from_format`: 源格式
- `to_format`: 目标格式
- `standalone`: 生成独立文档
- `cjk_mainfont`: 中文字体设置
- `css`: 自定义样式
- `mathml`: 数学公式渲染
- `metadata`: 元数据配置

### 预设转换

内置常用转换预设：

- `markdown_to_html`: Markdown → HTML
- `markdown_to_pdf`: Markdown → PDF
- `markdown_to_word`: Markdown → DOCX
- `html_to_markdown`: HTML → Markdown
- `docx_to_markdown`: DOCX → Markdown
- `academic_paper`: 学术论文格式（含目录、公式）

## 🎨 UI 设计

- **响应式布局**: 左侧控制面板 + 右侧文件列表
- **实时反馈**: 转换状态实时更新
- **流畅动画**: TailwindCSS 过渡效果
- **无障碍**: 支持键盘导航和屏幕阅读器

## 🔐 安全性

- **文件验证**: 严格的文件类型检查
- **路径处理**: 安全的文件路径处理
- **权限控制**: Tauri 权限系统保护
- **进程隔离**: 前后端进程分离

## 📝 开发说明

### API 调用示例

```typescript
import { convertDocument } from './lib/api';

const result = await convertDocument({
  input: 'input.md',
  output: 'output.pdf',
  from_format: 'markdown',
  to_format: 'pdf',
  standalone: true,
  cjk_mainfont: 'SimSun'
});

if (result.success) {
  console.log('转换成功:', result.output_file);
} else {
  console.error('转换失败:', result.error);
}
```

### 添加新格式支持

1. 在 `App.tsx` 的 `select` 选项中添加格式
2. 在 `supportedExtensions` 数组中添加扩展名
3. 确保 Pandoc 支持该格式

## 🐛 故障排除

### Pandoc 未找到
确保 Pandoc 二进制文件位于 `src-tauri/binaries/` 目录，并在 `tauri.conf.json` 中正确配置。

### PDF 转换失败
1. 检查是否安装了 Tectonic
2. 确认中文字体是否可用
3. 查看控制台错误信息

### 文件拖拽无响应
检查 `capabilities/default.json` 中的拖拽权限配置。

## 📄 许可证

本项目采用 MIT 许可证。详见 LICENSE 文件。

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📧 联系方式

如有问题或建议，请提交 Issue。

---

<div align="center">
Made with ❤️ using Tauri, React, and Pandoc
</div>
