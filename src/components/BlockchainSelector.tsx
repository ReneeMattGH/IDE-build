import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";
import type { BlockchainId } from "@/lib/plugins/registry";
import { BLOCKCHAIN_ICONS } from "@/lib/plugins/registry";

interface BlockchainSelectorProps {
  selected: BlockchainId | null;
  labels: Record<BlockchainId, string>;
  onChange: (chain: BlockchainId) => void;
}

const CHAINS: BlockchainId[] = [
  "ethereum", "bnb", "polygon", "arbitrum", "optimism", "base",
  "stellar", "solana", "aptos", "sui", "cosmos",
];

export function BlockchainSelector({ selected, labels, onChange }: BlockchainSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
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

  const handleSelect = (chain: BlockchainId) => {
    onChange(chain);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between bg-[#0d1117] text-[#c9d1d9] text-sm font-mono px-3 py-2 rounded-lg border border-[#30363d] hover:border-[#8b949e] transition-all duration-200 focus:outline-none focus:ring-1 focus:ring-[#58a6ff]/50"
      >
        <span className="flex items-center gap-2 truncate">
          {selected ? (
            <>
              <span className="text-base leading-none flex items-center">{BLOCKCHAIN_ICONS[selected]}</span>
              <span>{labels[selected]}</span>
            </>
          ) : (
            <span className="text-[#8b949e]">Select Blockchain...</span>
          )}
        </span>
        <ChevronDown className={`h-3.5 w-3.5 text-[#8b949e] transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-[#161b22] border border-[#30363d] rounded-lg shadow-xl max-h-60 overflow-y-auto scrollbar-thin animate-in fade-in zoom-in-95 duration-100">
          <div className="p-1">
            {CHAINS.map((chain) => (
              <button
                key={chain}
                onClick={() => handleSelect(chain)}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-sm text-left font-mono transition-colors ${
                  selected === chain
                    ? "bg-[#1f6feb]/15 text-[#58a6ff]"
                    : "text-[#c9d1d9] hover:bg-[#21262d]"
                }`}
              >
                <span className="w-5 text-center text-base leading-none flex items-center justify-center">{BLOCKCHAIN_ICONS[chain]}</span>
                <span className="flex-1">{labels[chain]}</span>
                {selected === chain && <Check className="h-3.5 w-3.5" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
