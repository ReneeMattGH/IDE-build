import { useIDEStore } from "@/store/ide-store";
import { Bot, Sparkles, Activity, Wifi, Hammer, Search, GitBranch, Files } from "lucide-react";
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "@/components/ui/resizable";

import { ActivityBar } from "@/components/ActivityBar";
import { AIAssistModal } from "@/components/AIAssistModal";
import { TopBar } from "@/components/TopBar";
import { BottomPanel } from "@/components/BottomPanel";
import { RightPanel } from "@/components/RightPanel";
import { FileExplorer } from "@/components/FileExplorer";
import { CodeEditor } from "@/components/CodeEditor";
import { registry, BLOCKCHAIN_LABELS } from "@/lib/plugins/registry";

const Index = () => {
  const {
    selectedBlockchain,
    selectedFeatures,
    generatedFiles,
    activeFile,
    openTabs,
    isGenerating,
    activeActivity,
    openFile,
    closeTab,
    updateFileContent,
    buildStatus,
    network
  } = useIDEStore();

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-background text-foreground">
      {/* 1. TOP BAR */}
      <TopBar />

      {/* Main Workspace Area */}
      <div className="flex-1 min-h-0 flex">
        
        {/* 2A. LEFT ACTIVITY BAR (Fixed Width) */}
        <ActivityBar />

        <ResizablePanelGroup direction="horizontal" className="flex-1">
            
            {/* 2B. LEFT SIDEBAR (Explorer / Search / Git) */}
            {activeActivity && (
                <>
                <ResizablePanel defaultSize={20} minSize={15} maxSize={30} className="bg-[hsl(var(--sidebar-bg))] flex flex-col border-r border-[hsl(var(--sidebar-border))]">
                    {/* Sidebar Header */}
                    <div className="h-9 px-4 flex items-center justify-between text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground select-none">
                        {activeActivity === "explorer" && "Explorer"}
                        {activeActivity === "search" && "Search"}
                        {activeActivity === "git" && "Source Control"}
                        {activeActivity === "ai" && "AI Assistant"}
                        {activeActivity === "features" && "Features"}
                    </div>

                    {/* Sidebar Content */}
                    <div className="flex-1 overflow-hidden flex flex-col">
                        {activeActivity === "explorer" && <FileExplorer />}
                        {activeActivity === "search" && (
                            <div className="p-4 flex flex-col items-center justify-center h-full text-muted-foreground gap-2">
                                <Search className="h-8 w-8 opacity-50" />
                                <span className="text-xs">Search not implemented</span>
                            </div>
                        )}
                        {activeActivity === "git" && (
                            <div className="p-4 flex flex-col items-center justify-center h-full text-muted-foreground gap-2">
                                <GitBranch className="h-8 w-8 opacity-50" />
                                <span className="text-xs">No git repository</span>
                            </div>
                        )}
                        {/* AI and Features are now in the Right Panel, so if selected here, we might just show a placeholder or redirect? 
                            The user requested Right Side Panel for AI/Features. 
                            The Activity Bar usually controls the Left Sidebar in VS Code.
                            However, user requirement 2A says "Explorer, Search, Git, Extensions, Settings" for Left Rail.
                            User requirement 4 says "Right Side Panel ... AI Prompt ... Chain Selector".
                            So AI and Features should strictly be on the right. 
                            I should probably remove 'ai' and 'features' from the Activity Bar or make them toggle the Right Panel?
                            For now, let's keep the Left Sidebar focused on Explorer/Search/Git.
                        */}
                    </div>
                </ResizablePanel>
                <ResizableHandle className="bg-[#30363d] hover:bg-purple-500/50 transition-colors w-[1px]" />
                </>
            )}

            {/* 3. CENTER AREA (Editor + Bottom Panel) */}
            <ResizablePanel defaultSize={60} minSize={30}>
                <ResizablePanelGroup direction="vertical">
                    {/* Editor */}
                    <ResizablePanel defaultSize={70} minSize={30} className="bg-[hsl(var(--editor-bg))]">
                        <CodeEditor
                            openTabs={openTabs}
                            activeFile={activeFile}
                            fileContent={activeFile ? generatedFiles.get(activeFile) : undefined}
                            onTabSelect={openFile}
                            onTabClose={closeTab}
                            onContentChange={updateFileContent}
                            isLoading={isGenerating}
                        />
                    </ResizablePanel>
                    
                    <ResizableHandle className="bg-[#30363d] hover:bg-purple-500/50 transition-colors h-[1px]" />
                    
                    {/* 5. BOTTOM PANEL (Terminal) */}
                    <ResizablePanel defaultSize={30} minSize={10}>
                        <BottomPanel />
                    </ResizablePanel>
                </ResizablePanelGroup>
            </ResizablePanel>

            <ResizableHandle className="bg-[#30363d] hover:bg-purple-500/50 transition-colors w-[1px]" />

            {/* 4. RIGHT SIDE PANEL (Chain, Features, AI) */}
            <ResizablePanel defaultSize={20} minSize={15} maxSize={30}>
                <RightPanel />
            </ResizablePanel>

        </ResizablePanelGroup>
      </div>

      <AIAssistModal />

      {/* STATUS BAR */}
      <div className="h-6 bg-[#007acc] text-white flex items-center px-3 text-[11px] select-none justify-between">
        <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 cursor-pointer hover:bg-white/20 px-1 rounded">
                <GitBranch className="h-3 w-3" />
                <span>main*</span>
            </div>
            <div className="flex items-center gap-1 cursor-pointer hover:bg-white/20 px-1 rounded">
                <Activity className="h-3 w-3" />
                <span>0 errors</span>
            </div>
        </div>

        <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 cursor-pointer hover:bg-white/20 px-1 rounded">
                <Hammer className="h-3 w-3" />
                <span>
                  {buildStatus === 'building'
                    ? 'Building...'
                    : buildStatus === 'success'
                    ? 'Ready'
                    : buildStatus === 'error'
                    ? 'Failed'
                    : 'Idle'}
                </span>
            </div>
            <div className="flex items-center gap-1 cursor-pointer hover:bg-white/20 px-1 rounded">
                <div className={`h-2 w-2 rounded-full ${network === 'mainnet' ? 'bg-green-400' : 'bg-yellow-400'}`} />
                <span>{selectedBlockchain ? BLOCKCHAIN_LABELS[selectedBlockchain] : 'No Chain'}</span>
            </div>
            <div className="cursor-pointer hover:bg-white/20 px-1 rounded">
                UTF-8
            </div>
            <div className="cursor-pointer hover:bg-white/20 px-1 rounded">
                TypeScript React
            </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
