
import { X, FileCode2, FileJson, Book, FileText, FileType, Terminal } from "lucide-react";
import { MonacoEditor } from "./MonacoEditor";
import { StartScreen } from "./StartScreen";

interface CodeEditorProps {
  openTabs: string[];
  activeFile: string | null;
  fileContent: string | undefined;
  onTabSelect: (path: string) => void;
  onTabClose: (path: string) => void;
  onContentChange?: (path: string, content: string) => void;
  isLoading?: boolean;
}

function getTabIcon(name: string) {
  const ext = name.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "ts": case "tsx": return <FileCode2 className="h-3 w-3 text-info" />;
    case "js": case "jsx": return <FileCode2 className="h-3 w-3 text-warning" />;
    case "json": return <FileJson className="h-3 w-3 text-warning/70" />;
    case "md": return <Book className="h-3 w-3 text-muted-foreground" />;
    case "css": return <FileType className="h-3 w-3 text-info/70" />;
    default: return <FileText className="h-3 w-3 text-muted-foreground/70" />;
  }
}

export function CodeEditor({ 
  openTabs, 
  activeFile, 
  fileContent, 
  onTabSelect, 
  onTabClose, 
  onContentChange,
  isLoading 
}: CodeEditorProps) {
  
  return (
    <div className="flex flex-col h-full bg-editor">
      {/* Tab bar */}
      <div className="flex items-center border-b border-border/50 bg-tab-inactive overflow-x-auto scrollbar-thin">
        {openTabs.map((tab) => {
          const fileName = tab.split("/").pop() || tab;
          const isActive = tab === activeFile;
          return (
            <div
              key={tab}
              className={`flex items-center gap-1.5 px-3 py-2 border-r border-tab-border/50 cursor-pointer text-xs font-mono transition-all duration-150 group ${
                isActive
                  ? "bg-tab-active text-foreground border-b-2 border-b-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/30"
              }`}
              onClick={() => onTabSelect(tab)}
            >
              {getTabIcon(fileName)}
              <span className="whitespace-nowrap">{fileName}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onTabClose(tab);
                }}
                className="h-4 w-4 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-secondary transition-all ml-1"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Editor content */}
      <div className="flex-1 overflow-hidden relative">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center space-y-4">
              <div className="h-8 w-8 mx-auto border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
              <p className="text-sm text-muted-foreground font-mono">Generating code...</p>
            </div>
          </div>
        ) : activeFile && fileContent !== undefined ? (
          <MonacoEditor 
            path={activeFile}
            content={fileContent}
            onChange={(val) => onContentChange?.(activeFile, val || "")}
          />
        ) : (
          <StartScreen onAction={() => {}} />
        )}
      </div>
    </div>
  );
}
