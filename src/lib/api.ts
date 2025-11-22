import { invoke } from "@tauri-apps/api/core";

export interface ConversionOptions {
  input: string;
  output: string;
  from_format?: string | null;
  to_format?: string;
  standalone?: boolean;
  custom_args?: string[];
  preserve_tabs?: boolean;
  css?: string[];
  mathml?: boolean;
  metadata?: string;
  cjk_mainfont?: string;
}

export interface ConversionResult {
  success: boolean;
  output_file?: string;
  error?: string;
  stdout?: string;
}

/**
 * 执行文档转换
 * @param options 转换选项
 * @returns 转换结果
 */
export async function convertDocument(
  options: ConversionOptions
): Promise<ConversionResult> {
  try {
    const result = await invoke<ConversionResult>("convert_document", {
      options,
    });
    return result;
  } catch (error) {
    return {
      success: false,
      error: `调用转换接口失败: ${error}`,
    };
  }
}

/**
 * 使用预设快速转换
 * @param input 输入文件路径
 * @param output 输出文件路径
 * @param preset 预设名称
 * @returns 转换结果
 */
export async function convertWithPreset(
  input: string,
  output: string,
  preset: string
): Promise<ConversionResult> {
  try {
    const result = await invoke<ConversionResult>("convert_with_preset", {
      input,
      output,
      preset,
    });
    return result;
  } catch (error) {
    return {
      success: false,
      error: `调用预设转换接口失败: ${error}`,
    };
  }
}

