
import { useIDEStore } from "@/store/ide-store";
import { Terminal as TerminalComponent } from "./Terminal";
import { NetworkMonitor } from "./NetworkMonitor";
import { Terminal, AlertCircle, MessageSquare, Bug, History, Monitor } from "lucide-react";
import { useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";

type Tab = "terminal" | "preview" | "problems" | "output" | "debug";

export function BottomPanel() {
  const [activeTab, setActiveTab] = useState<Tab>("terminal");
  const { selectedBlockchain, previewUrl, buildStatus } = useIDEStore();

  return (
    <div className="flex flex-col h-full bg-[hsl(var(--sidebar-bg))] border-t border-[hsl(var(--sidebar-border))]">
      {/* Tab Header */}
      <div className="flex items-center h-8 bg-[hsl(var(--sidebar-bg))] border-b border-[hsl(var(--sidebar-border))] px-2 select-none text-[11px]">
        <button 
            onClick={() => setActiveTab("terminal")}
            className={`flex items-center gap-1.5 px-3 h-full uppercase tracking-[0.12em] border-b-2 transition-colors ${
              activeTab === "terminal"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
        >
            <Terminal className="h-3 w-3" />
            Terminal
        </button>
        <button 
            onClick={() => setActiveTab("preview")}
            className={`flex items-center gap-1.5 px-3 h-full uppercase tracking-[0.12em] border-b-2 transition-colors ${
              activeTab === "preview"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
        >
            <Monitor className="h-3 w-3" />
            Preview
        </button>
        <button 
            onClick={() => setActiveTab("problems")}
            className={`flex items-center gap-1.5 px-3 h-full uppercase tracking-[0.12em] border-b-2 transition-colors ${
              activeTab === "problems"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
        >
            <AlertCircle className="h-3 w-3" />
            Problems <span className="bg-[hsl(var(--sidebar-border))] text-muted-foreground rounded-full px-1.5 py-0.5 text-[10px]">0</span>
        </button>
        <button 
            onClick={() => setActiveTab("output")}
            className={`flex items-center gap-1.5 px-3 h-full uppercase tracking-[0.12em] border-b-2 transition-colors ${
              activeTab === "output"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
        >
            <MessageSquare className="h-3 w-3" />
            Output
        </button>
        <button 
            onClick={() => setActiveTab("debug")}
            className={`flex items-center gap-1.5 px-3 h-full uppercase tracking-[0.12em] border-b-2 transition-colors ${
              activeTab === "debug"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
        >
            <Bug className="h-3 w-3" />
            Debug Console
        </button>
        
        <div className="flex-1" />
        
        <div className="flex items-center gap-2 pr-2">
            <button className="text-muted-foreground hover:text-foreground" title="Clear">
                <History className="h-3.5 w-3.5" />
            </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 relative">
        {activeTab === "terminal" && (
            <div className="absolute inset-0 flex flex-col">
                <div className="flex-1 min-h-0">
                    <TerminalComponent />
                </div>
                {/* Network Monitor as a status strip within terminal tab or separate? 
                    User requested "Tabs: Terminal | Problems...", so let's keep Network Monitor subtle or separate.
                    Actually, the original design had NetworkMonitor below terminal. 
                    Let's keep it there for now but make it very compact.
                */}
                <div className="h-6 border-t border-[#30363d]">
                    <NetworkMonitor blockchain={selectedBlockchain} />
                </div>
            </div>
        )}
        
        {activeTab === "preview" && (
            <div className="absolute inset-0 bg-[hsl(var(--editor-bg))]">
                {previewUrl ? (
                    <div className="relative w-full h-full">
                        <iframe
                            src={previewUrl}
                            className="w-full h-full border-0"
                        />
                        {buildStatus === "error" && (
                            <div className="absolute inset-0 bg-black/70 flex items-center justify-center text-xs text-red-400 font-mono">
                                Dev server crashed. Check the terminal logs for details.
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex items-center justify-center h-full text-xs text-muted-foreground font-mono">
                        No dev server detected. Generate a project to start the preview.
                    </div>
                )}
            </div>
        )}
        
        {activeTab === "problems" && (
            <div className="p-4 text-xs text-[#8b949e] font-mono flex flex-col items-center justify-center h-full opacity-60">
                <AlertCircle className="h-8 w-8 mb-2 opacity-50" />
                <p>No problems detected in workspace.</p>
            </div>
        )}

        {activeTab === "output" && (
            <div className="p-4 text-xs font-mono text-[#8b949e]">
                <div className="mb-1 text-green-400">[System] Ready.</div>
                <div className="mb-1">[Language Server] Initialized for TypeScript.</div>
            </div>
        )}

        {activeTab === "debug" && (
            <div className="p-4 text-xs text-[#8b949e] font-mono flex flex-col items-center justify-center h-full opacity-60">
                <Bug className="h-8 w-8 mb-2 opacity-50" />
                <p>Debug session not active.</p>
            </div>
        )}
      </div>
    </div>
  );
}
