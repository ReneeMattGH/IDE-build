import * as React from "react";
import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check, Globe, Shield, Zap, Search } from "lucide-react";
import type { BlockchainId } from "@/lib/plugins/registry";
import { BLOCKCHAIN_ICONS, BLOCKCHAIN_LABELS } from "@/lib/plugins/registry";
import { motion, AnimatePresence } from "framer-motion";

interface BlockchainSelectorProps {
  selected: BlockchainId | null;
  labels: Record<BlockchainId, string>;
  onChange: (chain: BlockchainId) => void;
}

const CHAINS: BlockchainId[] = [
  "ethereum", "bnb", "polygon", "arbitrum", "optimism", "base",
  "stellar", "solana", "aptos", "sui", "cosmos",
];

const CHAIN_META: Record<string, { type: string; color: string }> = {
  ethereum: { type: "L1 EVM", color: "text-blue-400" },
  bnb: { type: "L1 EVM", color: "text-yellow-500" },
  polygon: { type: "L2 EVM", color: "text-purple-500" },
  arbitrum: { type: "L2 Optimistic", color: "text-blue-600" },
  optimism: { type: "L2 Optimistic", color: "text-red-500" },
  base: { type: "L2 Optimistic", color: "text-blue-400" },
  solana: { type: "L1 SVM", color: "text-emerald-500" },
  aptos: { type: "L1 Move", color: "text-cyan-500" },
  sui: { type: "L1 Move", color: "text-blue-300" },
  cosmos: { type: "L1 IBC", color: "text-indigo-500" },
  stellar: { type: "L1 Payments", color: "text-zinc-400" },
};

export function BlockchainSelector({ selected, labels, onChange }: BlockchainSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredChains = CHAINS.filter(id => 
    labels[id].toLowerCase().includes(search.toLowerCase()) || 
    CHAIN_META[id]?.type.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all duration-200 group ${
          isOpen 
            ? "bg-background border-primary shadow-[0_0_20px_rgba(124,58,237,0.1)]" 
            : "bg-background/50 border-border hover:border-primary/50 hover:bg-background"
        }`}
      >
        <div className="flex items-center gap-3">
          <div className={`h-10 w-10 rounded-lg flex items-center justify-center text-xl transition-transform duration-200 ${isOpen ? "scale-110" : "group-hover:scale-110"}`}>
            {selected ? BLOCKCHAIN_ICONS[selected] : <Globe className="h-5 w-5 text-muted-foreground" />}
          </div>
          <div className="text-left">
            <div className={`text-sm font-bold transition-colors ${selected ? "text-foreground" : "text-muted-foreground"}`}>
              {selected ? labels[selected] : "Select Network"}
            </div>
            {selected && (
              <div className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                {CHAIN_META[selected]?.type}
              </div>
            )}
          </div>
        </div>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-2xl shadow-2xl z-50 overflow-hidden backdrop-blur-xl"
          >
            <div className="p-3 border-b border-border/50">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <input 
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search networks..."
                  className="w-full h-9 pl-9 pr-3 bg-background/50 border border-border rounded-lg text-xs focus:outline-none focus:border-primary/50 transition-colors"
                />
              </div>
            </div>

            <div className="max-h-[320px] overflow-y-auto p-2 scrollbar-none">
              <div className="grid grid-cols-1 gap-1">
                {filteredChains.map((id) => {
                  const isActive = selected === id;
                  return (                    <button
                      key={id}
                      onClick={() => {
                        onChange(id);
                        setIsOpen(false);
                      }}
                      className={`flex items-center justify-between p-2.5 rounded-xl transition-all group ${
                        isActive 
                          ? "bg-primary text-white shadow-lg shadow-primary/20" 
                          : "hover:bg-white/5 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl group-hover:scale-110 transition-transform">{BLOCKCHAIN_ICONS[id]}</span>
                        <div className="text-left">
                          <div className={`text-xs font-bold ${isActive ? "text-white" : "text-foreground"}`}>
                            {labels[id]}
                          </div>
                          <div className={`text-[9px] font-medium uppercase tracking-wider ${isActive ? "text-white/70" : "text-muted-foreground"}`}>
                            {CHAIN_META[id]?.type}
                          </div>
                        </div>
                      </div>
                      {isActive && <Check className="h-4 w-4" />}
                    </button>
                  );
                })}
              </div>
            </div>
            
            <div className="p-3 bg-background/50 border-t border-border/50 flex items-center justify-center gap-4">
              <div className="flex items-center gap-1.5 text-[9px] font-bold text-muted-foreground uppercase tracking-widest">
                <Shield className="h-3 w-3 text-emerald-500" /> Secure
              </div>
              <div className="flex items-center gap-1.5 text-[9px] font-bold text-muted-foreground uppercase tracking-widest">
                <Zap className="h-3 w-3 text-amber-500" /> Fast
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
