use serde::{Deserialize, Serialize};
use tauri::{Manager, Runtime};
use tauri_plugin_shell::ShellExt;
use std::process::Command;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ConversionOptions {
    /// 输入文件路径
    pub input: String,
    /// 输出文件路径
    pub output: String,
    /// 输入格式（如 markdown, html, docx 等）
    pub from_format: Option<String>,
    /// 输出格式（如 html, pdf, docx 等）
    pub to_format: Option<String>,
    /// 是否创建独立文档（-s 标志）
    pub standalone: Option<bool>,
    /// 自定义参数列表
    pub custom_args: Option<Vec<String>>,
    /// 是否保留制表符
    pub preserve_tabs: Option<bool>,
    /// CSS 样式文件路径
    pub css: Option<Vec<String>>,
    /// 是否使用数学渲染
    pub mathml: Option<bool>,
    /// 输出格式特定选项
    pub metadata: Option<String>,
    /// CJK 主字体（用于中文文本）
    pub cjk_mainfont: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Default)]
pub struct ConversionResult {
    pub success: bool,
    pub output_file: Option<String>,
    pub error: Option<String>,
    pub stdout: Option<String>,
}

/// 执行 Pandoc 文件格式转换
///
/// # 参数
/// * `options` - 转换选项配置
///
/// # 返回
/// * `ConversionResult` - 转换结果，包含成功状态和错误信息
#[tauri::command]
pub async fn convert_document<R: Runtime>(
    app: tauri::AppHandle<R>,
    options: ConversionOptions,
) -> Result<ConversionResult, String> {
    let mut args = Vec::new();

    // 添加源格式参数
    if let Some(from_format) = &options.from_format {
        if from_format != "auto" {
            args.push("-f".to_string());
            args.push(from_format.clone());
        }
    }

    // 添加目标格式参数
    if let Some(to_format) = &options.to_format {
        args.push("-t".to_string());
        args.push(to_format.clone());
    }



    // 添加独立文档参数
    if options.standalone.unwrap_or(false) {
        args.push("-s".to_string());
    }

    // 添加保留制表符参数
    if options.preserve_tabs.unwrap_or(false) {
        args.push("--preserve-tabs".to_string());
    }

    // 添加 CSS 文件
    if let Some(css_files) = &options.css {
        for css_file in css_files {
            args.push("--css".to_string());
            args.push(css_file.clone());
        }
    }

    // 添加数学渲染参数
    if options.mathml.unwrap_or(false) {
        args.push("--mathml".to_string());
    }

    // 添加元数据参数
    if let Some(metadata) = &options.metadata {
        args.push("-M".to_string());
        args.push(metadata.clone());
    }

    // 添加自定义参数
    if let Some(custom_args) = &options.custom_args {
        args.extend(custom_args.clone());
    }

    // 添加输出文件参数
    args.push("-o".to_string());
    args.push(options.output.clone());

    // 添加输入文件
    args.push(options.input.clone());

    // 执行 pandoc 命令 - Tauri 2.0 修正
    let command = app.shell().sidecar("pandoc").unwrap();
    // .map_err(|e| format!("创建 pandoc 执行器失败: {}", e))?;

    // 获取 pandoc 的绝对路径，用于构造 tectonic 的绝对路径
    let pandoc_path = if let Ok(_) = app.shell().sidecar("pandoc") {
        // 尝试获取 sidecar 的路径
        if let Ok(app_path) = std::env::current_exe() {
            if let Some(app_dir) = app_path.parent() {
                Some(app_dir.to_path_buf())
            } else {
                None
            }
        } else {
            None
        }
    } else {
        None
    };

    // 如果成功获取了 pandoc 目录，为 PDF 转换添加 tectonic 的绝对路径
    if let Some(pandoc_dir) = pandoc_path {
        if let Some(to_format) = &options.to_format {
            if to_format.to_lowercase() == "pdf" {
                let tectonic_path = pandoc_dir.join("tectonic.exe");
                if tectonic_path.exists() {
                    args.push(format!("--pdf-engine={}", tectonic_path.display()));
                } else {
                    // 如果 tectonic.exe 不存在，使用相对路径作为备选
                    args.push("--pdf-engine=./tectonic.exe".to_string());
                }
            }
        }
    }

    // 添加 CJK 文字体参数（用于 PDF 和 DOCX 转换）
    if let Some(cjk_font) = &options.cjk_mainfont {
        args.push("-V".to_string());
        args.push(format!("CJKmainfont=\"{}\"", cjk_font));
    }

    let output = command.args(&args).output().await;
    // .map_err(|e| format!("执行 pandoc 失败: {}", e))?;

    match output {
        Ok(output) => {
            if output.status.success() {
                Ok(ConversionResult {
                    success: true,
                    output_file: Some(options.output.clone()),
                    error: None,
                    stdout: Some(String::from_utf8_lossy(&output.stdout).to_string()),
                })
            } else {
                let stderr = String::from_utf8_lossy(&output.stderr).to_string();
                println!("转换失败: {}", stderr);
                Err(format!("转换失败: {}", stderr))
            }
        }
        Err(e) =>{
            println!("执行 pandoc 失败: {}", e);
            return Err(format!("执行 pandoc 失败: {}", e))},
    }
}

/// 使用预设快速转换
#[tauri::command]
pub async fn convert_with_preset<R: Runtime>(
    app: tauri::AppHandle<R>,
    input: String,
    output: String,
    preset: String,
) -> Result<ConversionResult, String> {
    let options = match preset.as_str() {
        "markdown_to_html" => ConversionOptions {
            input: input.clone(),
            output: output.clone(),
            from_format: Some("markdown".to_string()),
            to_format: Some("html".to_string()),
            standalone: Some(true),
            custom_args: None,
            preserve_tabs: None,
            css: None,
            mathml: None,
            metadata: None,
            cjk_mainfont: None,
        },
        "markdown_to_pdf" => ConversionOptions {
            input: input.clone(),
            output: output.clone(),
            from_format: Some("markdown".to_string()),
            to_format: Some("pdf".to_string()),
            standalone: Some(true),
            custom_args: None,
            preserve_tabs: None,
            css: None,
            mathml: None,
            metadata: None,
            cjk_mainfont: Some("SimSun".to_string()),
        },
        "markdown_to_word" => ConversionOptions {
            input: input.clone(),
            output: output.clone(),
            from_format: Some("markdown".to_string()),
            to_format: Some("docx".to_string()),
            standalone: Some(true),
            custom_args: None,
            preserve_tabs: None,
            css: None,
            mathml: None,
            metadata: None,
            cjk_mainfont: Some("SimSun".to_string()),
        },
        "html_to_markdown" => ConversionOptions {
            input: input.clone(),
            output: output.clone(),
            from_format: Some("html".to_string()),
            to_format: Some("markdown".to_string()),
            standalone: None,
            custom_args: None,
            preserve_tabs: None,
            css: None,
            mathml: None,
            metadata: None,
            cjk_mainfont: None,
        },
        "docx_to_markdown" => ConversionOptions {
            input: input.clone(),
            output: output.clone(),
            from_format: Some("docx".to_string()),
            to_format: Some("markdown".to_string()),
            standalone: None,
            custom_args: None,
            preserve_tabs: None,
            css: None,
            mathml: None,
            metadata: None,
            cjk_mainfont: None,
        },
        "academic_paper" => ConversionOptions {
            input: input.clone(),
            output: output.clone(),
            from_format: Some("markdown".to_string()),
            to_format: Some("pdf".to_string()),
            standalone: Some(true),
            custom_args: Some(vec!["--table-of-contents".to_string()]),
            preserve_tabs: None,
            css: None,
            mathml: Some(true),
            metadata: Some("colorlinks=true".to_string()),
            cjk_mainfont: Some("SimSun".to_string()),
        },
        _ => {
            return Ok(ConversionResult {
                success: false,
                output_file: None,
                error: Some(format!("未知的预设: {}", preset)),
                stdout: None,
            });
        }
    };

    convert_document(app, options).await
}
