
import { useState } from "react";
import { useIDEStore } from "@/store/ide-store";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { generator } from "@/lib/ai/generator";
import { Sparkles, Code, Bug, Zap } from "lucide-react";

export function AIAssistModal() {
  const { activeAiAssist, setActiveAiAssist, generatedFiles, updateFileContent } = useIDEStore();
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  if (!activeAiAssist) return null;

  const handleAction = async (customPrompt?: string) => {
    const finalPrompt = customPrompt || prompt;
    if (!finalPrompt) return;

    setIsLoading(true);
    try {
        const fullContent = generatedFiles.get(activeAiAssist.path);
        if (fullContent) {
            const newContent = await generator.modifyCode(fullContent, activeAiAssist.selection, finalPrompt);
            updateFileContent(activeAiAssist.path, newContent);
        }
        setActiveAiAssist(null);
        setPrompt("");
    } catch (error) {
        console.error("AI Assist Failed:", error);
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <Dialog open={!!activeAiAssist} onOpenChange={(open) => !open && setActiveAiAssist(null)}>
      <DialogContent className="sm:max-w-[500px] bg-[#161b22] border-[#30363d] text-[#c9d1d9]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#c9d1d9]">
            <Sparkles className="h-4 w-4 text-[#58a6ff]" />
            AI Assist
          </DialogTitle>
          <DialogDescription className="text-[#8b949e]">
            Modify the selected code in <span className="font-mono text-[#58a6ff]">{activeAiAssist.path.split('/').pop()}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="bg-[#0d1117] p-3 rounded-md border border-[#30363d] max-h-[150px] overflow-y-auto">
            <pre className="text-xs font-mono text-[#c9d1d9] whitespace-pre-wrap break-all">
                {activeAiAssist.selection}
            </pre>
          </div>

          <div className="flex gap-2">
            <Button 
                variant="outline" 
                size="sm" 
                className="flex-1 bg-[#21262d] border-[#30363d] hover:bg-[#30363d] hover:text-[#c9d1d9] text-[#8b949e] text-xs"
                onClick={() => handleAction("Refactor this code to be more cleaner and efficient")}
            >
                <Code className="mr-1 h-3 w-3" /> Refactor
            </Button>
            <Button 
                variant="outline" 
                size="sm" 
                className="flex-1 bg-[#21262d] border-[#30363d] hover:bg-[#30363d] hover:text-[#c9d1d9] text-[#8b949e] text-xs"
                onClick={() => handleAction("Add error handling with try/catch")}
            >
                <Bug className="mr-1 h-3 w-3" /> Fix Bugs
            </Button>
            <Button 
                variant="outline" 
                size="sm" 
                className="flex-1 bg-[#21262d] border-[#30363d] hover:bg-[#30363d] hover:text-[#c9d1d9] text-[#8b949e] text-xs"
                onClick={() => handleAction("Convert this to Soroban Smart Contract")}
            >
                <Zap className="mr-1 h-3 w-3" /> Soroban
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Input
              id="prompt"
              placeholder="Describe what you want to change..."
              className="bg-[#0d1117] border-[#30363d] text-[#c9d1d9] placeholder:text-[#8b949e] focus-visible:ring-[#1f6feb]"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleAction();
                  }
              }}
              autoFocus
            />
            <Button 
                size="icon" 
                onClick={() => handleAction()} 
                disabled={isLoading || !prompt}
                className="bg-[#1f6feb] hover:bg-[#1f6feb]/90 text-white"
            >
                {isLoading ? <Sparkles className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
