
import { X, FileCode2, FileJson, Book, FileText, FileType, Sparkles } from "lucide-react";
import { MonacoEditor } from "./MonacoEditor";
import { StartScreen } from "./StartScreen";
import { motion, AnimatePresence } from "framer-motion";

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
    case "ts": case "tsx": return <FileCode2 className="h-3.5 w-3.5 text-blue-400" />;
    case "js": case "jsx": return <FileCode2 className="h-3.5 w-3.5 text-yellow-400" />;
    case "json": return <FileJson className="h-3.5 w-3.5 text-yellow-600" />;
    case "md": return <Book className="h-3.5 w-3.5 text-purple-400" />;
    case "css": return <FileType className="h-3.5 w-3.5 text-blue-300" />;
    default: return <FileText className="h-3.5 w-3.5 text-zinc-400" />;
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
    <div className="flex flex-col h-full bg-background relative overflow-hidden">
      {/* Tab bar */}
      <div style={{
        background: 'var(--bg-base)',
        borderBottom: '1px solid var(--border-primary)',
        display: 'flex',
        alignItems: 'center',
        height: '36px',
        overflowX: 'auto',
        overflowY: 'hidden',
        scrollbarWidth: 'none',
        padding: '0 4px'
      }}>
        <AnimatePresence initial={false}>
          {openTabs.map((tab) => {
            const fileName = tab.split("/").pop() || tab;
            const isActive = tab === activeFile;

            // Compute dynamic classes for tab container
            const tabClass = isActive
              ? "bg-[var(--bg-tab-active)] text-[var(--text-primary)] border-b-[2px] border-b-[var(--accent-purple)]"
              : "text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] border-b-[2px] border-b-transparent";

            return (
              <motion.div
                key={tab}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className={`flex flex-shrink-0 items-center justify-center cursor-pointer whitespace-nowrap transition-all duration-100 ease-in relative group ${tabClass}`}
                style={{
                  height: '36px',
                  padding: '0 14px',
                  gap: '6px',
                  fontSize: 'var(--font-size-sm)'
                }}
                onClick={() => onTabSelect(tab)}
                role="tab"
                aria-selected={isActive}
              >
                {getTabIcon(fileName)}
                <span>{fileName}</span>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onTabClose(tab);
                  }}
                  className={`flex items-center justify-center transition-opacity hover:bg-[#222222] hover:text-[var(--text-primary)] ${
                    isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                  }`}
                  style={{
                    width: '16px',
                    height: '16px',
                    borderRadius: '3px',
                    color: 'var(--text-muted)',
                    fontSize: '10px'
                  }}
                  type="button"
                >
                  <X className="h-3 w-3" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Editor content */}
      <div className="flex-1 overflow-hidden relative">
        <AnimatePresence mode="wait">
          {isLoading ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center h-full bg-background/80 backdrop-blur-sm z-10"
            >
              <div className="relative">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="h-16 w-16 border-2 border-primary/20 border-t-primary rounded-full shadow-[0_0_30px_rgba(124,58,237,0.1)]"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Sparkles className="h-6 w-6 text-primary animate-pulse" />
                </div>
              </div>
              <motion.p 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="mt-6 text-sm font-medium text-foreground tracking-wide uppercase"
              >
                AI is Weavering code...
              </motion.p>
              <p className="mt-2 text-xs text-muted-foreground font-mono">Applying architectural patterns</p>
            </motion.div>
          ) : activeFile && fileContent !== undefined ? (
            <motion.div 
              key={activeFile}
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.15 }}
              className="h-full"
            >
              <MonacoEditor 
                path={activeFile}
                content={fileContent}
                onChange={(val) => onContentChange?.(activeFile, val || "")}
              />
            </motion.div>
          ) : (
            <StartScreen key="start-screen" />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

