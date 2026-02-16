import { useState } from "react";
import { Check, ChevronRight, ChevronDown, ScrollText, Coins, Landmark, Database, ShieldCheck, RadioTower, LayoutDashboard, Link2 } from "lucide-react";
import type { BlockchainId } from "@/lib/plugins/registry";
import type { FeatureCategory } from "@/lib/plugins/types";

interface FeaturesPanelProps {
  categories: FeatureCategory[];
  selectedFeatures: string[];
  selectedBlockchain: BlockchainId | null;
  onToggle: (featureId: string) => void;
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  "scroll-text": ScrollText,
  "coins": Coins,
  "landmark": Landmark,
  "database": Database,
  "shield-check": ShieldCheck,
  "radio-tower": RadioTower,
  "layout-dashboard": LayoutDashboard,
};

export function FeaturesPanel({ categories, selectedFeatures, selectedBlockchain, onToggle }: FeaturesPanelProps) {
  const [expandedSections, setExpandedSections] = useState<string[]>(categories.map((c) => c.id));

  const toggleSection = (id: string) => {
    setExpandedSections((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  if (!selectedBlockchain) {
    return (
      <div className="flex flex-col items-center justify-center h-full px-6 text-center">
        <Link2 className="h-10 w-10 text-muted-foreground/40 mb-4" />
        <p className="text-sm text-muted-foreground font-medium">Select a blockchain to view available features.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-1 overflow-y-auto scrollbar-thin py-2">
        {categories.map((category) => {
          const Icon = CATEGORY_ICONS[category.icon] || ScrollText;
          const isExpanded = expandedSections.includes(category.id);
          const selectedCount = category.features.filter((f) => selectedFeatures.includes(f.id)).length;

          return (
            <div key={category.id} className="mb-1">
              <button
                onClick={() => toggleSection(category.id)}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-all duration-200"
              >
                {isExpanded ? (
                  <ChevronDown className="h-3 w-3 text-muted-foreground/60" />
                ) : (
                  <ChevronRight className="h-3 w-3 text-muted-foreground/60" />
                )}
                <Icon className="h-3.5 w-3.5 text-primary/70" />
                <span className="flex-1 text-left">{category.label}</span>
                {selectedCount > 0 && (
                  <span className="text-[10px] font-bold gradient-primary text-primary-foreground rounded-full h-4 min-w-[16px] flex items-center justify-center px-1">
                    {selectedCount}
                  </span>
                )}
              </button>

              {isExpanded && (
                <div className="space-y-0.5 pb-2 animate-fade-in">
                  {category.features.map((feature) => {
                    const isSelected = selectedFeatures.includes(feature.id);
          
                    return (
                      <label
                        key={feature.id}
                        onClick={() => onToggle(feature.id)}
                        className={`flex items-start gap-3 mx-2 px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-200 group ${
                          isSelected
                            ? "bg-primary/8 border border-primary/20"
                            : "border border-transparent hover:bg-secondary/60"
                        }`}
                      >
                        <div
                          className={`mt-0.5 h-4 w-4 rounded flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
                            isSelected
                              ? "gradient-primary shadow-sm"
                              : "border border-muted-foreground/30 group-hover:border-muted-foreground/50"
                          }`}
                        >
                          {isSelected && <Check className="h-2.5 w-2.5 text-primary-foreground" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="text-sm text-foreground font-medium">{feature.label}</span>
                          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{feature.description}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="px-4 py-3 border-t border-border/50 bg-card/50">
        <p className="text-xs text-muted-foreground">
          {selectedFeatures.length} feature{selectedFeatures.length !== 1 ? "s" : ""} selected
        </p>
      </div>
    </div>
  );
}
