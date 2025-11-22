import { listen, TauriEvent } from "@tauri-apps/api/event";
import { open } from "@tauri-apps/plugin-dialog";
import { useEffect, useRef, useState } from "react";
import "./App.css";
import { convertDocument } from "./lib/api";

interface FileInfo {
  name: string;
  size: number;
  path: string;
  status?: "pending" | "success" | "error";
}

function App() {
  const [files, setFiles] = useState<FileInfo[]>([]);
  const [sourceFormat, setSourceFormat] = useState("auto");
  const [targetFormat, setTargetFormat] = useState("pdf");
  const [exportPath, setExportPath] = useState("");
  const [converting, setConverting] = useState(false);
  const [message, setMessage] = useState("");
  const [selectedFont, setSelectedFont] = useState("SimSun");
  const listEndRef = useRef<HTMLDivElement>(null);

  // 自动滑动到底部
  useEffect(() => {
    if (listEndRef.current) {
      listEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [files]);

  useEffect(() => {
    let unlisten: any = null;
    listen(TauriEvent.DRAG_DROP, (e: any) => {
      const supportedExtensions = ["docx", "doc", "pdf", "md", "markdown", "html", "htm", "tex", "latex", "odt", "rtf", "rst", "org", "epub", "xml", "txt"];
      const paths = e.payload.paths as string[];
      
      // 检查文件类型
      const unsupportedFiles = paths.filter(path => {
        const ext = path.split(".").pop()?.toLowerCase();
        return !ext || !supportedExtensions.includes(ext);
      });
      
      if (unsupportedFiles.length > 0) {
        setMessage("✗ 不支持的文件类型，请拖入文档文件");
        return;
      }
      
      const draggedFiles = paths.map((path) => {
        const fileName = path.split("\\").pop() || path;
        return {
          name: fileName,
          size: 0,
          path: path,
          status: "pending",
        } as FileInfo;
      });
      
      // 检查是否有PDF文件
      const hasPdfFile = draggedFiles.some(file => 
        file.name.toLowerCase().endsWith('.pdf')
      );
      
      if (hasPdfFile && sourceFormat === "pdf") {
        setMessage("✗ 不支持从PDF转换，请更改源格式");
        return;
      } else if (hasPdfFile) {
        setMessage("⚠ 检测到PDF文件，请确保源格式设置正确");
        return;
      }
      
      setFiles((prev) => [...prev, ...draggedFiles]);
    }).then((u) => (unlisten = u));

    return () => {
      setTimeout(()=>{
        if (unlisten) unlisten();
      },100)
    };
  }, [sourceFormat]);

  const handleSelectExportPath = async () => {
    const selected = await open({
      directory: true,
      title: "选择导出文件夹",
    });

    if (selected) {
      const path = Array.isArray(selected) ? selected[0] : selected;
      setExportPath(path);
      setMessage(`✓ 导出路径: ${path}`);
    }
  };

  const handleFileSelect = async () => {
    const selected = await open({
      directory: false,
      multiple: true,
      title: "选择文件",
      filters: [
        {
          name: "Documents",
          extensions: ["docx", "doc", "pdf", "md", "markdown", "html", "htm", "tex", "latex", "odt", "rtf", "rst", "org", "epub", "xml", "txt"],
        },
      ],
    });
    

    if (selected) {
      const supportedExtensions = ["docx", "doc", "pdf", "md", "markdown", "html", "htm", "tex", "latex", "odt", "rtf", "rst", "org", "epub", "xml", "txt"];
      const selectedFiles = Array.isArray(selected) ? selected : [selected];
      
      // 检查文件类型
      const unsupportedFiles = selectedFiles.filter(filePath => {
        const ext = filePath.split(".").pop()?.toLowerCase();
        return !ext || !supportedExtensions.includes(ext);
      });
      
      if (unsupportedFiles.length > 0) {
        setMessage("✗ 不支持的文件类型，请选择文档文件");
        return;
      }
      
      if (selectedFiles.some(filePath => filePath.endsWith(".pdf"))) {
        setMessage("✗ 请勿选择PDF文件，请重新选择");
        return;
      }
      
      const newFiles: FileInfo[] = selectedFiles.map(
        (filePath: string) => {
          const fileName = filePath.split("\\").pop() || filePath;
          return {
            name: fileName,
            size: 0,
            path: filePath,
            status: "pending",
          };
        }
      );
      setFiles((prev) => [...prev, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  const clearAll = () => {
    setFiles([]);
    setMessage("");
  };

  const handleConvert = async () => {
    if (files.length === 0) {
      setMessage("请先选择文件");
      return;
    }

    // 检查源格式是否为PDF
    if (sourceFormat === "pdf") {
      setMessage("✗ 不支持从PDF转换，请选择其他源格式");
      return;
    }

    setConverting(true);
    setMessage("正在转换...");

    // 重置状态
    setFiles(files.map(f => ({ ...f, status: 'pending' })));

    try {
      let successCount = 0;
      const updatedFiles = [...files];

      for (let i = 0; i < updatedFiles.length; i++) {
        const file = updatedFiles[i];
        const outputName = file.name.split(".")[0] + "." + targetFormat;
        
        // 如果没有选择导出路径，则使用导入文件的目录
        let outputPath: string;
        if (exportPath) {
          outputPath = `${exportPath}\\${outputName}`;
        } else if (file.path) {
          // 获取文件所在目录
          const fileDir = file.path.substring(0, file.path.lastIndexOf("\\"));
          outputPath = `${fileDir}\\${outputName}`;
        } else {
          outputPath = outputName;
        }
        
        const result = await convertDocument({
          input: file.path || file.name,
          output: outputPath,
          from_format: sourceFormat === "auto" ? null : sourceFormat,
          to_format: targetFormat,
          standalone: true,
          cjk_mainfont: selectedFont,
        });

        if (result.success) {
          successCount++;
          updatedFiles[i] = { ...file, status: "success" };
        } else {
          updatedFiles[i] = { ...file, status: "error" };
        }
        // 实时更新状态
        setFiles([...updatedFiles]);
      }

      if (successCount === files.length) {
        setMessage(`✓ 全部完成 (${files.length}个文件)`);
      } else {
        setMessage(`⚠ 完成 ${successCount}/${files.length} (查看列表详情)`);
      }
    } catch (error) {
      setMessage(`✗ 系统错误: ${error}`);
    } finally {
      setConverting(false);
    }
  };

  return (
    // 根容器：全屏，无滚动
    <div className="h-screen w-screen flex bg-gray-50 text-gray-700 overflow-hidden font-sans select-none">
      
      {/* 左侧侧边栏：控制区 (固定宽度 280px) */}
      <aside className="w-72 bg-white border-r border-gray-200 flex flex-col shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-10">
        {/* App 标题 */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center gap-2 text-purple-600">
            <span className="text-2xl">📄</span>
            <h1 className="text-xl font-bold tracking-tight text-gray-800">文档格式转换器</h1>
          </div>
        </div>

        {/* 设置区域 */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* 格式选择 */}
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5 block">源格式</label>
              <div className="relative">
                <select
                  value={sourceFormat}
                  onChange={(e) => {
                    if (e.target.value === "pdf") {
                      setMessage("✗ 不支持从PDF转换，已重置为自动检测");
                      setSourceFormat("auto");
                    } else {
                      setSourceFormat(e.target.value);
                      setMessage("");
                    }
                  }}
                  className="w-full p-2.5 pl-3 bg-gray-50 border border-gray-200 rounded-lg text-sm appearance-none focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
                >
                  <option value="auto">Auto (自动检测)</option>
                  <option value="markdown">Markdown</option>
                  <option value="html">HTML</option>
                  <option value="docx">Word (DOCX)</option>
                  <option value="latex">LaTeX</option>
                  <option value="odt">OpenDocument (ODT)</option>
                  <option value="rtf">Rich Text (RTF)</option>
                  <option value="rst">reStructuredText</option>
                  <option value="org">Org Mode</option>
                  <option value="mediawiki">MediaWiki</option>
                  <option value="docbook">DocBook</option>
                  <option value="epub">EPUB</option>
                </select>
                <div className="absolute right-3 top-3 text-gray-400 pointer-events-none text-xs">▼</div>
              </div>
            </div>

            <div className="flex justify-center text-gray-300 text-sm my-1">
              ↓ 转换为
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5 block">目标格式</label>
              <div className="relative">
                <select
                  value={targetFormat}
                  onChange={(e) => setTargetFormat(e.target.value)}
                  className="w-full p-2.5 pl-3 bg-gray-50 border border-gray-200 rounded-lg text-sm appearance-none focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
                >
                  <option value="pdf">PDF</option>
                  <option value="docx">Word (DOCX)</option>
                  <option value="markdown">Markdown</option>
                  <option value="html">HTML</option>
                  <option value="latex">LaTeX</option>
                  <option value="odt">OpenDocument (ODT)</option>
                  <option value="epub">EPUB 3 (E-Book)</option>
                  <option value="rtf">Rich Text (RTF)</option>
                  <option value="rst">reStructuredText</option>
                  <option value="org">Org Mode</option>
                  <option value="mediawiki">MediaWiki</option>
                  <option value="plain">Plain Text</option>
                  <option value="asciidoc">AsciiDoc</option>
                  <option value="jira">Jira/Confluence</option>
                  <option value="pptx">PowerPoint (PPTX)</option>
                  <option value="beamer">Beamer Slides</option>
                </select>
                <div className="absolute right-3 top-3 text-gray-400 pointer-events-none text-xs">▼</div>
              </div>
            </div>
          </div>

          {/* 字体选择 - 仅在目标格式为 pdf 或 docx 时显示 */}
          {(targetFormat === "pdf" || targetFormat === "docx") && (
            <div>
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5 block">文字字体</label>
              <div className="relative">
                <select
                  value={selectedFont}
                  onChange={(e) => setSelectedFont(e.target.value)}
                  className="w-full p-2.5 pl-3 bg-gray-50 border border-gray-200 rounded-lg text-sm appearance-none focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
                >
                  <option value="SimSun">宋体</option>
                  <option value="Microsoft YaHei">微软雅黑</option>
                  <option value="SimHei">黑体</option>
                  <option value="KaiTi">楷体</option>
                </select>
                <div className="absolute right-3 top-3 text-gray-400 pointer-events-none text-xs">▼</div>
              </div>
            </div>
          )}

          {/* 导出路径 */}
          <div>
             <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5 block">输出位置</label>
             <button 
                onClick={handleSelectExportPath}
                className="w-full flex items-center gap-2 text-left p-2.5 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors group"
                title={exportPath || "默认：源文件目录"}
             >
                <span className="text-lg text-gray-400 group-hover:text-purple-500 transition-colors">📂</span>
                <span className="text-xs text-gray-600 truncate flex-1">
                  {exportPath ? exportPath.slice(-20) : "源文件目录"}
                </span>
             </button>
          </div>

        </div>

        {/* 底部操作区 */}
        <div className="p-6 bg-gray-50 border-t border-gray-200">
          {message && (
             <div className="mb-3 text-xs text-center text-purple-600 font-medium truncate px-1">
               {message}
             </div>
          )}
          
          <button
            onClick={handleConvert}
            disabled={files.length === 0 || converting}
            className={`w-full py-3 rounded-xl text-sm font-bold text-white shadow-lg shadow-purple-200 transition-all transform active:scale-95
              ${files.length === 0 || converting 
                ? "bg-gray-300 shadow-none cursor-not-allowed" 
                : "bg-purple-600 hover:bg-purple-700 hover:shadow-purple-300 hover:-translate-y-0.5"
              }`}
          >
            {converting ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                转换中...
              </span>
            ) : "开始转换"}
          </button>
        </div>
      </aside>

      {/* 右侧：内容区域 */}
      <main className="flex-1 flex flex-col bg-gray-50/50 relative">
        
        {/* 顶部工具栏 */}
        <header className="h-16 bg-white/80 backdrop-blur-sm border-b border-gray-200 flex items-center justify-between px-6 sticky top-0 z-10">
          <div className="text-sm font-medium text-gray-500">
            已选择 <span className="text-gray-900 font-bold">{files.length}</span> 个文件
          </div>
          <div className="flex gap-3">
            {files.length > 0 && (
              <button 
                onClick={clearAll}
                className="px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors"
              >
                清空列表
              </button>
            )}
            <button 
              onClick={handleFileSelect}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-xs font-semibold rounded-lg hover:bg-gray-50 hover:border-purple-300 hover:text-purple-600 transition-all shadow-sm"
            >
              <span>+</span> 添加文件
            </button>
          </div>
        </header>

        {/* 文件列表区域 - 只有这里会滚动 */}
        <div className="flex-1 overflow-y-auto p-6 scroll-smooth custom-scrollbar">
          {files.length === 0 ? (
            // 空状态：大号拖拽提示
            <div 
              onClick={handleFileSelect}
              className="h-full flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-2xl bg-white/50 hover:bg-purple-50/50 hover:border-purple-400 transition-all cursor-pointer group"
            >
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                <span className="text-4xl text-gray-400 group-hover:text-purple-500 transition-colors">📁</span>
              </div>
              <h3 className="text-lg font-semibold text-gray-700 mb-2">点击或拖拽文件到此处</h3>
              <p className="text-gray-400 text-sm">支持 DOCX, PDF, MD, HTML 等格式</p>
            </div>
          ) : (
            // 文件列表
            <div className="grid grid-cols-1 gap-3">
              {files.map((file, index) => (
                <div
                  key={index}
                  className="group flex items-center gap-4 bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-purple-100 transition-all"
                >
                  {/* 图标状态 */}
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 
                    ${file.status === 'success' ? 'bg-green-100 text-green-600' : 
                      file.status === 'error' ? 'bg-red-100 text-red-600' : 
                      'bg-purple-50 text-purple-600'}`}
                  >
                    {file.status === 'success' ? '✓' : 
                     file.status === 'error' ? '!' : 
                     '📄'}
                  </div>

                  {/* 文件信息 */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="font-medium text-gray-800 truncate text-sm pr-4" title={file.name}>
                        {file.name}
                      </h4>
                      {file.status === 'success' && <span className="text-xs text-green-600 font-medium bg-green-50 px-2 py-0.5 rounded">完成</span>}
                      {file.status === 'error' && <span className="text-xs text-red-600 font-medium bg-red-50 px-2 py-0.5 rounded">失败</span>}
                    </div>
                    <p className="text-xs text-gray-400 truncate" title={file.path}>
                      {file.path}
                    </p>
                  </div>

                  {/* 删除按钮 */}
                  <button
                    onClick={(e) => { e.stopPropagation(); removeFile(index); }}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-300 hover:bg-red-50 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                    title="移除"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <div ref={listEndRef} />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
