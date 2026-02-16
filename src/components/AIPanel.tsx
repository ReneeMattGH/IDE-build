import { useRef, useEffect } from "react";
import { Send, Loader2, Bot, User, Sparkles, FileCode } from "lucide-react";
import type { ChatMessage } from "@/store/ide-store";

interface AIPanelProps {
  messages: ChatMessage[];
  prompt: string;
  isGenerating: boolean;
  generationStatus: string;
  onPromptChange: (value: string) => void;
  onSubmit: () => void;
}

export function AIPanel({ messages, prompt, isGenerating, generationStatus, onPromptChange, onSubmit }: AIPanelProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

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
    <div className="flex flex-col h-full min-h-0 bg-[#161b22]">
      <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-4">
        {messages.length === 0 && !isGenerating && (
          <div className="flex flex-col items-center justify-center h-full text-[#8b949e] text-center px-6 gap-4">
            <div className="h-14 w-14 rounded-2xl bg-[#1f6feb]/10 flex items-center justify-center border border-[#1f6feb]/20">
              <Sparkles className="h-7 w-7 text-[#58a6ff]" />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-[#c9d1d9]">AI Builder</p>
              <p className="text-xs leading-relaxed text-[#8b949e]">
                Describe the dApp you want to build. I'll generate the project scaffold with smart contracts, configurations, and frontend code.
              </p>
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 animate-fade-in ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {msg.role === "assistant" && (
              <div className="flex-shrink-0 h-7 w-7 rounded-lg bg-[#1f6feb] flex items-center justify-center shadow-sm">
                <Bot className="h-3.5 w-3.5 text-white" />
              </div>
            )}
            {msg.role === "system" && (
              <div className="flex-shrink-0 h-7 w-7 rounded-lg bg-[#30363d] flex items-center justify-center">
                <Sparkles className="h-3.5 w-3.5 text-[#8b949e]" />
              </div>
            )}
            <div
              className={`max-w-[85%] px-3.5 py-2.5 rounded-xl text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-[#1f6feb]/15 text-[#c9d1d9] border border-[#1f6feb]/10"
                  : msg.role === "system"
                  ? "bg-[#30363d]/50 text-[#8b949e] italic text-xs"
                  : "bg-[#0d1117] text-[#c9d1d9] border border-[#30363d]"
              }`}
            >
              {msg.content}
              {msg.metadata?.modifiedFiles && msg.metadata.modifiedFiles.length > 0 && (
                 <div className="mt-3 pt-2 border-t border-[#30363d]/50">
                    <p className="text-[10px] uppercase font-bold text-[#8b949e] mb-1.5 flex items-center gap-1">
                        <FileCode className="h-3 w-3" /> Files Modified
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                        {msg.metadata.modifiedFiles.map((file) => (
                            <span key={file} className="px-2 py-0.5 bg-[#1f6feb]/10 text-[#58a6ff] text-xs rounded border border-[#1f6feb]/20 font-mono">
                                {file}
                            </span>
                        ))}
                    </div>
                 </div>
              )}
            </div>
            {msg.role === "user" && (
              <div className="flex-shrink-0 h-7 w-7 rounded-lg bg-[#30363d] border border-[#30363d] flex items-center justify-center">
                <User className="h-3.5 w-3.5 text-[#8b949e]" />
              </div>
            )}
          </div>
        ))}

        {isGenerating && (
          <div className="flex gap-3 animate-fade-in">
            <div className="flex-shrink-0 h-7 w-7 rounded-lg bg-[#1f6feb] flex items-center justify-center shadow-sm">
              <Bot className="h-3.5 w-3.5 text-white" />
            </div>
            <div className="bg-[#0d1117] border border-[#30363d] px-3.5 py-2.5 rounded-xl flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 text-[#58a6ff] animate-spin" />
              <span className="text-xs text-[#8b949e] font-mono">
                {generationStatus || "Thinking..."}
              </span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-3 border-t border-[#30363d]">
        <div className="flex gap-2 items-end bg-[#0d1117] border border-[#30363d] rounded-xl p-2.5 transition-colors focus-within:border-[#58a6ff]/50">
          <textarea
            value={prompt}
            onChange={(e) => onPromptChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe the dApp you want to build..."
            rows={2}
            className="flex-1 bg-transparent text-sm text-[#c9d1d9] placeholder:text-[#8b949e]/60 resize-none focus:outline-none font-mono leading-relaxed"
          />
          <button
            onClick={onSubmit}
            disabled={!prompt.trim() || isGenerating}
            className="flex-shrink-0 h-8 w-8 rounded-lg bg-[#1f6feb] text-white flex items-center justify-center hover:bg-[#1f6feb]/90 disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
