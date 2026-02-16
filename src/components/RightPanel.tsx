
import { useIDEStore } from "@/store/ide-store";
import { FeaturesPanel } from "./FeaturesPanel";
import { AIPanel } from "./AIPanel";
import { registry, BLOCKCHAIN_LABELS, BLOCKCHAIN_ICONS, type BlockchainId } from "@/lib/plugins/registry";
import { Layers, Zap, Bot } from "lucide-react";
import { useState } from "react";

type RightPanelTab = "chain" | "features" | "ai";

export function RightPanel() {
  const {
    selectedBlockchain,
    selectedFeatures,
    chatMessages,
    userPrompt,
    isGenerating,
    generationStatus,
    setSelectedBlockchain,
    setUserPrompt,
    generateApp,
    toggleFeature,
  } = useIDEStore();

  const [activeTab, setActiveTab] = useState<RightPanelTab>("chain");

  const featureCategories = registry.getFeatures(selectedBlockchain || "ethereum");

  const chainOrder: BlockchainId[] = [
    "ethereum",
    "polygon",
    "arbitrum",
    "optimism",
    "base",
    "bnb",
    "solana",
    "stellar",
    "aptos",
    "sui",
    "cosmos",
  ];

  const featureCount = selectedFeatures.length;

  return (
    <div className="flex flex-col h-full bg-[hsl(var(--sidebar-bg))] border-l border-[hsl(var(--sidebar-border))]">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-[hsl(var(--sidebar-border))]">
        <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">
          Builder
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            onClick={() => setActiveTab("chain")}
            title="Select Chain"
            className={`inline-flex items-center justify-center h-7 w-7 rounded-md text-[10px] font-medium border transition-all ${
              activeTab === "chain"
                ? "bg-primary/15 border-primary text-foreground"
                : "bg-[hsl(var(--sidebar-bg))] border-[hsl(var(--sidebar-border))] text-muted-foreground hover:text-foreground hover:border-foreground/60"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
          </button>
          <div className="relative">
            <button
              onClick={() => setActiveTab("features")}
              title="Features"
              className={`inline-flex items-center justify-center h-7 w-7 rounded-md text-[10px] font-medium border transition-all ${
                activeTab === "features"
                  ? "bg-purple-900/30 border-purple-500 text-foreground"
                  : "bg-[hsl(var(--sidebar-bg))] border-[hsl(var(--sidebar-border))] text-muted-foreground hover:text-foreground hover:border-foreground/60"
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
            </button>
            {featureCount > 0 && (
              <span className="absolute -top-1 -right-1 inline-flex items-center justify-center h-3.5 min-w-[14px] px-0.5 rounded-full bg-purple-500 text-[9px] text-white font-semibold">
                {featureCount}
              </span>
            )}
          </div>
          <button
            onClick={() => setActiveTab("ai")}
            title="AI Chat"
            className={`inline-flex items-center justify-center h-7 w-7 rounded-md text-[10px] font-medium border transition-all ${
              activeTab === "ai"
                ? "bg-emerald-900/25 border-emerald-500 text-foreground"
                : "bg-[hsl(var(--sidebar-bg))] border-[hsl(var(--sidebar-border))] text-muted-foreground hover:text-foreground hover:border-foreground/60"
            }`}
          >
            <Bot className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        {activeTab === "chain" && (
          <div className="h-full flex flex-col p-3 gap-3">
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <Layers className="h-3.5 w-3.5 text-primary" />
              <span>Target Chain</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {chainOrder.map((chainId) => {
                const label = BLOCKCHAIN_LABELS[chainId];
                const icon = BLOCKCHAIN_ICONS[chainId];
                const isActive = selectedBlockchain === chainId;
                return (
                  <button
                    key={chainId}
                    type="button"
                    onClick={() => setSelectedBlockchain(chainId)}
                    className={`flex flex-col items-start justify-between rounded-md border px-2.5 py-2 text-left transition-colors ${
                      isActive
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-[hsl(var(--sidebar-border))] bg-[hsl(var(--sidebar-bg))] text-muted-foreground hover:text-foreground hover:border-foreground/60"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-base leading-none">{icon}</span>
                      {isActive && (
                        <span className="inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
                      )}
                    </div>
                    <div className="mt-2 text-xs font-medium leading-tight">{label}</div>
                  </button>
                );
              })}
            </div>
            <div className="mt-2 text-[11px] text-muted-foreground leading-relaxed">
              Choose the blockchain your dApp will target. Features and deployment
              scripts adapt automatically.
            </div>
          </div>
        )}

        {activeTab === "features" && (
          <div className="h-full flex flex-col">
            {selectedBlockchain ? (
              <FeaturesPanel
                categories={featureCategories}
                selectedFeatures={selectedFeatures}
                selectedBlockchain={selectedBlockchain}
                onToggle={toggleFeature}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full px-6 text-center text-xs text-muted-foreground gap-2">
                <Zap className="h-6 w-6 text-muted-foreground/60" />
                <span>Select a chain first to see available features.</span>
              </div>
            )}
          </div>
        )}

        {activeTab === "ai" && (
          <div className="h-full">
            <AIPanel
              messages={chatMessages}
              prompt={userPrompt}
              isGenerating={isGenerating}
              generationStatus={generationStatus}
              onPromptChange={setUserPrompt}
              onSubmit={generateApp}
            />
          </div>
        )}
      </div>
    </div>
  );
}
