import * as React from "react";
import { AIAssistModal } from "@/components/AIAssistModal";
import { BottomPanel } from "@/components/BottomPanel";
import { RightPanel } from "@/components/RightPanel";
import { ActivityBar } from "@/components/ActivityBar";
import { FileExplorer } from "@/components/FileExplorer";
import { CodeEditor } from "@/components/CodeEditor";
import { useIDEStore } from "@/store/ide-store";
import { Activity, Hammer, Search, GitBranch, User, Sliders, Palette, Terminal, Bot } from "lucide-react";
import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PanelErrorBoundary } from "@/components/PanelErrorBoundary";
import { BLOCKCHAIN_LABELS, BLOCKCHAIN_ICONS } from "@/lib/plugins/registry";

function SettingsModal() {
  const { isSettingsOpen, setSettingsOpen } = useIDEStore();
  const [activeSection, setActiveSection] = useState<"workspace" | "editor" | "terminal" | "ai">("workspace");
  const [localState, setLocalState] = useState({
    autosave: true,
    formatOnSave: true,
    terminalFollow: true,
    showInlineDiff: true,
    aiAutoScroll: true,
  });

  const sections = useMemo(
    () => [
      { id: "workspace" as const, label: "Workspace", icon: Sliders },
      { id: "editor" as const, label: "Editor", icon: Palette },
      { id: "terminal" as const, label: "Terminal", icon: Terminal },
      { id: "ai" as const, label: "AI", icon: Bot },
    ],
    [],
  );

  return (
    <Dialog open={isSettingsOpen} onOpenChange={setSettingsOpen}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden border-[hsl(var(--border))] bg-[hsl(var(--sidebar-bg))/0.92] backdrop-blur-md shadow-2xl">
        <div className="flex min-h-[520px]">
          <div className="w-64 border-r border-[hsl(var(--sidebar-border))] bg-[hsl(var(--sidebar-bg))/0.75] p-3">
            <DialogHeader className="px-2 py-2">
              <DialogTitle className="text-sm font-semibold tracking-wide">Settings</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Customize your workspace experience.
              </DialogDescription>
            </DialogHeader>
            <div className="mt-3 space-y-1">
              {sections.map((section) => {
                const isActive = activeSection === section.id;
                const Icon = section.icon;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => setActiveSection(section.id)}
                    className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-soft ${
                      isActive
                        ? "bg-[hsl(var(--primary))/0.16] text-foreground shadow-[0_0_0_1px_rgba(124,58,237,0.5)]"
                        : "text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--sidebar-bg))/0.85]"
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isActive ? "text-primary" : "text-muted-foreground"}`} />
                    <span className="font-medium">{section.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 rounded-xl border border-[hsl(var(--sidebar-border))] bg-[hsl(var(--card))/0.55] p-3">
              <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">
                Quick Search
              </div>
              <div className="mt-2">
                <Input
                  placeholder="Search settings…"
                  className="h-8 bg-[hsl(var(--background))] border-[hsl(var(--border))] text-xs"
                />
              </div>
            </div>
          </div>

          <div className="flex-1 p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">
                  {sections.find((s) => s.id === activeSection)?.label}
                </div>
                <div className="mt-1 text-sm text-foreground font-semibold">
                  Professional defaults, tuned for your workflow.
                </div>
              </div>
              <Button
                type="button"
                variant="secondary"
                className="h-8 px-3 text-xs transition-soft hover:scale-[1.02] active:scale-[0.98]"
                onClick={() => setSettingsOpen(false)}
              >
                Done
              </Button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-[hsl(var(--sidebar-border))] bg-[hsl(var(--card))/0.6] p-4">
                <div className="text-xs font-semibold">Save & Format</div>
                <div className="mt-3 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <Label className="text-xs text-foreground">Auto-save</Label>
                      <div className="text-[11px] text-muted-foreground">Keeps your edits safe.</div>
                    </div>
                    <Switch
                      checked={localState.autosave}
                      onCheckedChange={(checked) =>
                        setLocalState((prev) => ({ ...prev, autosave: Boolean(checked) }))
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <Label className="text-xs text-foreground">Format on save</Label>
                      <div className="text-[11px] text-muted-foreground">Clean, consistent code.</div>
                    </div>
                    <Switch
                      checked={localState.formatOnSave}
                      onCheckedChange={(checked) =>
                        setLocalState((prev) => ({ ...prev, formatOnSave: Boolean(checked) }))
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[hsl(var(--sidebar-border))] bg-[hsl(var(--card))/0.6] p-4">
                <div className="text-xs font-semibold">Terminal</div>
                <div className="mt-3 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <Label className="text-xs text-foreground">Follow output</Label>
                      <div className="text-[11px] text-muted-foreground">Auto-scroll on new logs.</div>
                    </div>
                    <Switch
                      checked={localState.terminalFollow}
                      onCheckedChange={(checked) =>
                        setLocalState((prev) => ({ ...prev, terminalFollow: Boolean(checked) }))
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <Label className="text-xs text-foreground">Inline diffs</Label>
                      <div className="text-[11px] text-muted-foreground">Highlight changed files.</div>
                    </div>
                    <Switch
                      checked={localState.showInlineDiff}
                      onCheckedChange={(checked) =>
                        setLocalState((prev) => ({ ...prev, showInlineDiff: Boolean(checked) }))
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="col-span-2 rounded-xl border border-[hsl(var(--sidebar-border))] bg-[hsl(var(--card))/0.6] p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold">AI Experience</div>
                    <div className="mt-1 text-[11px] text-muted-foreground">
                      These options are UI-only in this build.
                    </div>
                  </div>
                  <Switch
                    checked={localState.aiAutoScroll}
                    onCheckedChange={(checked) =>
                      setLocalState((prev) => ({ ...prev, aiAutoScroll: Boolean(checked) }))
                    }
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ProfileModal() {
  const { isProfileOpen, setProfileOpen, selectedBlockchain, selectedFeatures } = useIDEStore();
  const chainLabel = selectedBlockchain ? BLOCKCHAIN_LABELS[selectedBlockchain] : "No chain selected";
  const chainIcon = selectedBlockchain ? BLOCKCHAIN_ICONS[selectedBlockchain] : null;

  return (
    <Dialog open={isProfileOpen} onOpenChange={setProfileOpen}>
      <DialogContent className="max-w-lg p-0 overflow-hidden border-[hsl(var(--border))] bg-[hsl(var(--sidebar-bg))/0.92] backdrop-blur-md shadow-2xl">
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[hsl(var(--primary))/0.16] border border-[hsl(var(--primary))/0.35] flex items-center justify-center shadow-[0_0_0_1px_rgba(124,58,237,0.35)]">
                <User className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-sm font-semibold leading-tight">Guest</div>
                <div className="text-[11px] text-muted-foreground">Local workspace profile</div>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              className="h-8 px-3 text-xs transition-soft hover:scale-[1.02] active:scale-[0.98]"
              onClick={() => setProfileOpen(false)}
            >
              Close
            </Button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[hsl(var(--sidebar-border))] bg-[hsl(var(--card))/0.6] p-4">
              <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">
                Target Chain
              </div>
              <div className="mt-2 flex items-center gap-2 text-sm font-semibold">
                {chainIcon ? <span className="text-base leading-none">{chainIcon}</span> : null}
                <span>{chainLabel}</span>
              </div>
            </div>

            <div className="rounded-xl border border-[hsl(var(--sidebar-border))] bg-[hsl(var(--card))/0.6] p-4">
              <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">
                Features
              </div>
              <div className="mt-2 text-sm font-semibold">{selectedFeatures.length}</div>
              <div className="mt-1 text-[11px] text-muted-foreground">Modules selected</div>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-[hsl(var(--sidebar-border))] bg-[hsl(var(--card))/0.6] p-4">
            <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">
              Workspace
            </div>
            <div className="mt-2 text-[12px] text-foreground">
              You are running Code Weaver locally. Authentication can be added later without changing your projects.
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Button className="h-8 px-3 text-xs transition-soft hover:scale-[1.02] active:scale-[0.98]">
                Manage Account
              </Button>
              <Button variant="secondary" className="h-8 px-3 text-xs transition-soft hover:scale-[1.02] active:scale-[0.98]">
                Preferences
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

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
    refreshFileSystem
  } = useIDEStore();

  // Refresh file system on mount to ensure explorer is populated
  React.useEffect(() => {
    refreshFileSystem();
  }, [refreshFileSystem]);

  const showSidebar = activeActivity === "explorer";

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[var(--bg-base)] text-[var(--text-primary)] font-[var(--font-ui)]">
      {/* Main IDE Layout Container */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: `48px ${showSidebar ? '240px' : '0px'} 1fr 360px`,
        gridTemplateRows: '1fr',
        flex: 1,
        width: '100vw',
        background: 'var(--bg-base)',
        overflow: 'hidden',
        borderTop: '1px solid var(--border-primary)',
        transition: 'grid-template-columns 0.2s ease'
      }}>
        
        {/* Activity Bar (Far Left) */}
        <ActivityBar />

        {/* Sidebar (Explorer / etc) */}
        <div style={{ 
          background: 'var(--bg-sidebar)', 
          borderRight: showSidebar ? '1px solid var(--border-primary)' : 'none', 
          height: '100%', 
          overflow: 'hidden',
          display: showSidebar ? 'block' : 'none'
        }}>
           <FileExplorer />
        </div>

        {/* Center Area (Editor + Terminal) */}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
           <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
             <CodeEditor
                openTabs={openTabs || []}
                activeFile={activeFile}
                fileContent={activeFile ? generatedFiles?.get(activeFile) : undefined}
                onTabSelect={openFile}
                onTabClose={closeTab}
                onContentChange={updateFileContent}
                isLoading={isGenerating}
             />
           </div>
           <BottomPanel />
        </div>

        {/* Right Panel (AI Chat) */}
        <div style={{ background: 'var(--bg-panel)', borderLeft: '1px solid var(--border-primary)', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
           <RightPanel />
        </div>
      </div>

      <AIAssistModal />
      <SettingsModal />
      <ProfileModal />

      {/* STATUS BAR REDESIGN */}
      <div style={{
          background: '#0a0a0a',
          borderTop: '1px solid var(--border-primary)',
          height: '22px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 12px',
          fontSize: '11px',
          color: 'var(--text-muted)',
          userSelect: 'none'
      }}>
        {/* Left side items */}
        <div style={{ display: 'flex', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <div style={{
                    width: '6px', height: '6px', borderRadius: '50%',
                    backgroundColor: (selectedBlockchain as string) === 'ethereum' ? '#627eea' : 
                                     (selectedBlockchain as string) === 'polygon' ? '#8247e5' : 
                                     (selectedBlockchain as string) === 'bnb' ? '#f3ba2f' : 
                                     (selectedBlockchain as string) === 'base' ? '#0052ff' : 
                                     (selectedBlockchain as string) === 'arbitrum' ? '#28a0f0' : 
                                     (selectedBlockchain as string) === 'optimism' ? '#ff0420' : 
                                     (selectedBlockchain as string) === 'avalanche' ? '#e84142' : '#888888'
                }} />
                <span>{selectedBlockchain || 'Ethereum'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <GitBranch className="h-3 w-3" />
                <span>code-weaver</span>
            </div>
            
            {buildStatus === 'building' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: 'var(--color-info)' }}>
                <span className="animate-pulse">Building...</span>
              </div>
            )}
            {buildStatus === 'error' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: 'var(--color-error)' }}>
                <span>Build Error</span>
              </div>
            )}
        </div>

        {/* Right side items */}
        <div style={{ display: 'flex', gap: '16px', color: 'var(--text-muted)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span>Ln 1, Col 1</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span>TypeScript</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span>UTF-8</span>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
