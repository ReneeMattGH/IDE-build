import * as React from "react";
import { useRef, useEffect } from "react";
import { ArrowUp, AtSign, Bot, FileCode, Hash, Image as ImageIcon, Loader2, Mic, Sparkles, User, Wand2, Paperclip, Send, BrainCircuit } from "lucide-react";
import type { ChatMessage } from "@/store/ide-store";
import { motion, AnimatePresence } from "framer-motion";

interface AIPanelProps {
  messages: ChatMessage[];
  prompt: string;
  model: string;
  isGenerating: boolean;
  generationStatus: string;
  onPromptChange: (value: string) => void;
  onModelChange: (value: string) => void;
  onSubmit: () => void;
  selectedBlockchain: string | null;
  setSelectedBlockchain: (id: string) => void;
  selectedFeatures: string[];
  toggleFeature: (id: string) => void;
}

export function AIPanel({
  messages,
  prompt,
  isGenerating,
  generationStatus,
  onPromptChange,
  onSubmit,
  selectedBlockchain,
  setSelectedBlockchain,
  selectedFeatures,
  toggleFeature,
}: AIPanelProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, generationStatus]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSubmit();
    }
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      minHeight: 0,
      background: 'var(--bg-panel)',
      overflow: 'hidden'
    }}>
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 scrollbar-thin">
        <AnimatePresence initial={false}>
          {messages.length === 0 && !isGenerating ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-4 space-y-4">
               <div style={{ width: '40px', height: '40px', background: 'var(--bg-card)', border: '1px solid var(--border-primary)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                 <BrainCircuit className="h-5 w-5 text-[var(--accent-purple)]" />
               </div>
               <div className="space-y-1">
                 <h3 className="text-sm font-bold text-[var(--text-primary)]">AI Assistant</h3>
                 <p className="text-xs text-[var(--text-muted)] leading-relaxed max-w-[200px] mx-auto">
                   Describe the dApp you want to build and I'll generate the architecture and code.
                 </p>
               </div>
            </div>
          ) : (
            messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col"
                style={{
                   alignSelf: msg.role === "user" ? 'flex-end' : 'flex-start',
                   maxWidth: '90%'
                }}
              >
                <div style={{
                  background: msg.role === "user" ? '#0f0f0f' : 'var(--bg-card)',
                  border: msg.role === "user" ? '1px solid var(--border-secondary)' : '1px solid var(--border-primary)',
                  borderRadius: 'var(--radius-lg)',
                  padding: msg.role === "user" ? '10px 14px' : '12px 14px',
                  fontSize: 'var(--font-size-sm)',
                  color: msg.role === "user" ? 'var(--text-primary)' : 'var(--text-secondary)',
                  lineHeight: 1.6
                }}>
                  {msg.content}
                   
                  {msg.metadata?.modifiedFiles && (
                    <div className="mt-3 pt-2 border-t border-[var(--border-subtle)] space-y-2">
                       <div className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest">Files Ready</div>
                       <div className="flex flex-wrap gap-1">
                          {msg.metadata.modifiedFiles.map((file) => (
                            <div key={file} className="px-1.5 py-0.5 bg-[#0a0a0a] text-[var(--text-primary)] text-[10px] rounded border border-[var(--border-primary)] font-mono">
                              {file}
                            </div>
                          ))}
                       </div>
                    </div>
                  )}
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>

        {isGenerating && (
          <div className="flex flex-col gap-2">
            <div style={{
               background: 'var(--bg-card)',
               border: '1px solid var(--border-primary)',
               borderRadius: 'var(--radius-lg)',
               padding: '12px 14px',
               fontSize: 'var(--font-size-sm)',
               color: 'var(--text-secondary)',
               display: 'flex',
               alignItems: 'center',
               gap: '10px'
            }}>
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                    className="h-1 w-1 bg-[var(--accent-purple)] rounded-full"
                  />
                ))}
              </div>
              <span className="text-[11px] font-medium leading-none">
                {generationStatus || "Generating..."}
              </span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Input Area */}
      <div style={{
        padding: '12px 16px',
        borderTop: '1px solid var(--border-secondary)',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        background: 'var(--bg-panel)'
      }}>
        
        {/* Chain Selector Integrated */}
        <select 
          value={selectedBlockchain || ''} 
          onChange={(e) => setSelectedBlockchain(e.target.value)}
          style={{
            background: 'var(--bg-input)',
            border: '1px solid var(--border-primary)',
            borderRadius: 'var(--radius-md)',
            padding: '8px 12px',
            fontSize: 'var(--font-size-sm)',
            color: 'var(--text-primary)',
            width: '100%',
            outline: 'none',
            appearance: 'none',
            backgroundImage: 'linear-gradient(45deg, transparent 50%, var(--text-muted) 50%), linear-gradient(135deg, var(--text-muted) 50%, transparent 50%)',
            backgroundPosition: 'calc(100% - 20px) calc(1em + 2px), calc(100% - 15px) calc(1em + 2px)',
            backgroundSize: '5px 5px, 5px 5px',
            backgroundRepeat: 'no-repeat'
          }}
        >
          <option value="" disabled>Select target blockchain...</option>
          <option value="ethereum">Ethereum</option>
          <option value="polygon">Polygon</option>
          <option value="bnb">BNB Chain</option>
          <option value="base">Base</option>
          <option value="arbitrum">Arbitrum</option>
          <option value="optimism">Optimism</option>
        </select>

        <div className="relative">
          <textarea
            ref={promptRef}
            value={prompt}
            onChange={(e) => onPromptChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe your dApp..."
            style={{
              background: 'var(--bg-input)',
              border: '1px solid var(--border-primary)',
              borderRadius: 'var(--radius-md)',
              padding: '10px 12px',
              fontSize: 'var(--font-size-sm)',
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-ui)',
              width: '100%',
              minHeight: '80px',
              resize: 'none',
              lineHeight: 1.6,
              outline: 'none',
              transition: 'border-color 0.2s ease'
            }}
            className="focus:border-[#8b5cf6]"
          />
        </div>

        <button
          onClick={onSubmit}
          disabled={!prompt.trim() || isGenerating || !selectedBlockchain}
          style={{
            background: !prompt.trim() || isGenerating || !selectedBlockchain ? '#8b5cf666' : '#8b5cf6',
            color: '#ffffff',
            border: 'none',
            borderRadius: 'var(--radius-md)',
            padding: '9px 16px',
            fontSize: 'var(--font-size-sm)',
            fontWeight: 500,
            width: '100%',
            cursor: !prompt.trim() || isGenerating || !selectedBlockchain ? 'not-allowed' : 'pointer',
            transition: 'background 0.2s ease',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px'
          }}
          className="hover:bg-[#7c3aed] active:bg-[#6d28d9]"
        >
          {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          <span>{isGenerating ? 'Generating...' : 'Generate dApp'}</span>
        </button>

        <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] px-1 pt-1 font-medium">
           <div className="flex items-center gap-2">
             <div style={{ width: '4px', height: '4px', background: 'var(--color-success)', borderRadius: '50%' }} />
             <span>AI Model: Claude 3.5 Sonnet</span>
           </div>
           <span>v1.0.4</span>
        </div>
      </div>
    </div>
  );
}
