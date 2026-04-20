
import * as React from "react";
import { useState, useRef, useEffect } from "react";
import { useIDEStore } from "@/store/ide-store";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { generator } from "@/lib/ai/generator";
import { Sparkles, Code, Bug, Zap } from "lucide-react";
import { toast } from "@/components/ui/sonner";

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
            toast.success("AI Assist applied", { description: activeAiAssist.path });
        }
        setActiveAiAssist(null);
        setPrompt("");
    } catch (error) {
        toast.error("AI Assist failed");
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <Dialog open={!!activeAiAssist} onOpenChange={(open) => !open && setActiveAiAssist(null)}>
      <DialogContent className="sm:max-w-[500px] bg-[hsl(var(--sidebar-bg))] border-[hsl(var(--sidebar-border))] text-foreground">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <Sparkles className="h-4 w-4 text-primary" />
            AI Assist
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Modify the selected code in <span className="font-mono text-primary">{activeAiAssist.path.split('/').pop()}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="bg-[hsl(var(--background))/0.7] p-3 rounded-md border border-[hsl(var(--sidebar-border))] max-h-[150px] overflow-y-auto scrollbar-thin">
            <pre className="text-xs font-mono text-foreground whitespace-pre-wrap break-all">
                {activeAiAssist.selection}
            </pre>
          </div>

          <div className="flex gap-2">
            <Button 
                variant="outline" 
                size="sm" 
                className="flex-1 text-xs"
                onClick={() => handleAction("Refactor this code to be more cleaner and efficient")}
            >
                <Code className="mr-1 h-3 w-3" /> Refactor
            </Button>
            <Button 
                variant="outline" 
                size="sm" 
                className="flex-1 text-xs"
                onClick={() => handleAction("Add error handling with try/catch")}
            >
                <Bug className="mr-1 h-3 w-3" /> Fix Bugs
            </Button>
            <Button 
                variant="outline" 
                size="sm" 
                className="flex-1 text-xs"
                onClick={() => handleAction("Convert this to Soroban Smart Contract")}
            >
                <Zap className="mr-1 h-3 w-3" /> Soroban
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Input
              id="prompt"
              placeholder="Describe what you want to change..."
              className="bg-[hsl(var(--background))/0.65]"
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
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
                {isLoading ? <Sparkles className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
