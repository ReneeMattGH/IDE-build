import * as React from "react";
import { useState } from "react";
import { Check, ChevronRight, ChevronDown, ScrollText, Coins, Landmark, Database, ShieldCheck, RadioTower, LayoutDashboard, Link2, Sparkles, Box } from "lucide-react";
import type { BlockchainId } from "@/lib/plugins/registry";
import type { FeatureCategory } from "@/lib/plugins/types";
import { BLOCKCHAIN_ICONS, BLOCKCHAIN_LABELS } from "@/lib/plugins/registry";
import { motion, AnimatePresence } from "framer-motion";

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
      <div className="flex flex-col items-center justify-center h-full px-6 text-center space-y-4">
        <div className="h-16 w-16 rounded-2xl bg-muted/50 flex items-center justify-center border border-border">
          <Link2 className="h-8 w-8 text-muted-foreground/40" />
        </div>
        <p className="text-xs text-muted-foreground font-medium leading-relaxed max-w-[180px]">
          Select a blockchain network to see available features and templates.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0 space-y-4">
      <div className="space-y-3">
        {categories.map((category) => {
          const Icon = CATEGORY_ICONS[category.icon] || Box;
          const isExpanded = expandedSections.includes(category.id);
          const selectedCount = category.features.filter((f) => selectedFeatures.includes(f.id)).length;

          return (
            <div
              key={category.id}
              className="rounded-xl border border-border/50 bg-background/30 overflow-hidden"
            >
              <button
                onClick={() => toggleSection(category.id)}
                className="w-full flex items-center gap-3 px-4 py-3 text-xs font-bold transition-all hover:bg-white/5"
              >
                <div className={`shrink-0 h-7 w-7 rounded-lg flex items-center justify-center border ${selectedCount > 0 ? "bg-primary/10 border-primary/20 text-primary" : "bg-card border-border text-muted-foreground"}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <span className="flex-1 text-left uppercase tracking-wider text-[10px] text-foreground/80">{category.label}</span>
                <div className="flex items-center gap-2">
                  {selectedCount > 0 && (
                    <span className="bg-primary text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full shadow-lg shadow-primary/20">
                      {selectedCount}
                    </span>
                  )}
                  <ChevronDown className={`h-3.5 w-3.5 text-muted-foreground/50 transition-transform duration-200 ${isExpanded ? "" : "-rotate-90"}`} />
                </div>
              </button>

              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="px-2 pb-3 space-y-1">
                      {category.features.map((feature) => {
                        const isSelected = selectedFeatures.includes(feature.id);
              
                        return (
                          <button
                            key={feature.id}
                            onClick={() => onToggle(feature.id)}
                            className={`w-full flex items-start gap-3 p-3 rounded-xl transition-all text-left relative group ${
                              isSelected
                                ? "bg-primary/5 border border-primary/20"
                                : "border border-transparent hover:bg-white/5"
                            }`}
                          >
                            <div
                              className={`mt-0.5 h-4 w-4 rounded-md flex items-center justify-center shrink-0 border transition-all ${
                                isSelected
                                  ? "bg-primary border-primary text-white shadow-lg shadow-primary/20"
                                  : "bg-background border-border group-hover:border-primary/40"
                              }`}
                            >
                              {isSelected && <Check className="h-2.5 w-2.5" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className={`text-xs font-bold ${isSelected ? "text-primary" : "text-foreground"}`}>{feature.label}</div>
                              <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed line-clamp-2">{feature.description}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}

