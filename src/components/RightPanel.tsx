
import * as React from "react";
import { useIDEStore } from "@/store/ide-store";
import { AIPanel } from "./AIPanel";
import { Settings, MoreHorizontal, Sparkles } from "lucide-react";

export function RightPanel() {
  const {
    selectedBlockchain,
    selectedFeatures,
    chatMessages,
    userPrompt,
    aiModel,
    isGenerating,
    generationStatus,
    setSelectedBlockchain,
    setUserPrompt,
    setAiModel,
    generateApp,
    toggleFeature,
  } = useIDEStore();

  const handleGenerate = async () => {
    if (!selectedBlockchain) return;
    await generateApp();
  };

  return (
    <div style={{
      background: 'var(--bg-panel)',
      borderLeft: '1px solid var(--border-primary)',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <div style={{
        padding: '14px 16px',
        borderBottom: '1px solid var(--border-secondary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontSize: 'var(--font-size-sm)',
        fontWeight: 600,
        color: 'var(--text-primary)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
           <div style={{ width: '16px', height: '16px', backgroundColor: 'var(--accent-purple)', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'center' }}>
             <Sparkles className="h-3 w-3 text-white" />
           </div>
           <span>Code Weaver</span>
        </div>
        <div style={{ display: 'flex', gap: '12px', color: 'var(--text-muted)' }}>
          <Settings className="h-4 w-4 cursor-pointer hover:text-[var(--text-primary)] transition-colors" />
          <MoreHorizontal className="h-4 w-4 cursor-pointer hover:text-[var(--text-primary)] transition-colors" />
        </div>
      </div>

      {/* Main AI Body */}
      <AIPanel 
        messages={chatMessages}
        prompt={userPrompt}
        model={aiModel}
        isGenerating={isGenerating}
        generationStatus={generationStatus}
        onPromptChange={setUserPrompt}
        onModelChange={setAiModel}
        onSubmit={handleGenerate}
        selectedBlockchain={selectedBlockchain}
        setSelectedBlockchain={setSelectedBlockchain}
        selectedFeatures={selectedFeatures}
        toggleFeature={toggleFeature}
      />
    </div>
  );
}
