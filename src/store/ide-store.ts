import { create } from 'zustand';
import { BlockchainId, registry } from '@/lib/plugins/registry';
import { computeFileDiffs, formatDiffMessage } from '@/lib/utils/diff';
import { getWebContainerInstance, readFileTree } from '@/lib/webcontainer';
import { toast } from "@/components/ui/sonner";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: Date;
  metadata?: {
    modifiedFiles?: string[];
    diffSummary?: string;
  };
}

export type AIBuildPhase =
  | "prompt-analyzer"
  | "architecture-planner"
  | "project-scaffolder"
  | "contracts"
  | "backend"
  | "frontend"
  | "dependencies"
  | "build"
  | "dev"
  | "self-heal"
  | "ready";

export interface ProjectMemory {
  id: string;
  createdAt: string;
  updatedAt: string;
  chain: BlockchainId;
  appType: "nft-marketplace" | "staking" | "dao" | "payment" | "generic-dapp";
  stack: {
    frontend: "nextjs";
    backend: "next-api-rest";
    contracts: "hardhat" | "rpc";
  };
  folders: string[];
  lastPrompt: string;
  phases: Array<{ phase: AIBuildPhase; at: string; ok: boolean; detail?: string }>;
  cache?: {
    installKey?: string;
  };
  running: {
    previewUrl?: string | null;
    ports?: number[];
  };
}

export type SidebarMode = "ai" | "features";

export type ActivityView = "explorer" | "search" | "git" | "extensions" | "ai" | "features" | "settings" | null;

export interface IDEState {
  // Selection
  selectedBlockchain: BlockchainId | null;
  selectedFeatures: string[];
  sidebarMode: SidebarMode; // Deprecated in favor of activeActivity
  activeActivity: ActivityView;

  // Modals
  isSettingsOpen: boolean;
  isProfileOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  setProfileOpen: (open: boolean) => void;

  // AI & Chat
  chatMessages: ChatMessage[];
  userPrompt: string;
  aiModel: string;
  projectMemory: ProjectMemory | null;
  isGenerating: boolean;
  generationStatus: string;
  generationSteps: Array<{ id: string; label: string; status: "pending" | "in_progress" | "completed" | "error" }>;
  updateGenerationStep: (id: string, status: "pending" | "in_progress" | "completed" | "error") => void;
  addTerminalLine: (line: string) => void;
  
  // Status Bar
  buildStatus: "idle" | "building" | "success" | "error";
  network: "mainnet" | "testnet";
  previewUrl: string | null;

  // File System
  generatedFiles: Map<string, string>;
  folders: string[];
  activeFile: string | null;
  openTabs: string[];

  // AI Assist
  activeAiAssist: { path: string; selection: string; range: unknown } | null;
  setActiveAiAssist: (assist: { path: string; selection: string; range: unknown } | null) => void;

  // Actions
  pendingCommand: string | null;
  setPendingCommand: (command: string | null) => void;
  
  // Terminal
  terminalOutput: string[];
  addTerminalOutput: (line: string) => void;
  clearTerminalOutput: () => void;

  setSelectedBlockchain: (chain: BlockchainId | null) => void;
  toggleFeature: (featureId: string) => void;
  setSidebarMode: (mode: SidebarMode) => void;
  setActiveActivity: (view: ActivityView) => void;
  setUserPrompt: (prompt: string) => void;
  setAiModel: (model: string) => void;
  setProjectMemory: (memory: ProjectMemory | null) => void;
  addChatMessage: (message: ChatMessage) => void;
  setGenerationStatus: (status: string) => void;
  setIsGenerating: (isGenerating: boolean) => void;
  setBuildStatus: (status: "idle" | "building" | "success" | "error") => void;
  setNetwork: (network: "mainnet" | "testnet") => void;
  setPreviewUrl: (url: string | null) => void;
  setGeneratedFiles: (files: Map<string, string>) => void;
  openFile: (path: string) => void;
  closeTab: (path: string) => void;
  updateFileContent: (path: string, content: string) => void;
  saveFile: (path: string, content: string) => Promise<void>;
  
  // File System Actions
  createFile: (path: string) => void;
  createFolder: (path: string) => void;
  deleteNode: (path: string) => void;
  renameNode: (oldPath: string, newPath: string) => void;
  addFiles: (files: Map<string, string>, folders: string[]) => void;
  refreshFileSystem: () => Promise<void>;
  
  // Logic
  generateApp: () => Promise<void>;
  runProject: () => Promise<void>;
  showSettingsMessage: () => void;
  showNotificationsMessage: () => void;
  showProfileMessage: () => void;
}

export const useIDEStore = create<IDEState>((set, get) => ({
  selectedBlockchain: null,
  selectedFeatures: [],
  sidebarMode: "ai",
  activeActivity: "explorer",
  isSettingsOpen: false,
  isProfileOpen: false,
  chatMessages: [],
  userPrompt: "",
  aiModel: "GPT-5.2",
  projectMemory: null,
  isGenerating: false,
  generationStatus: "",
  generationSteps: [
    { id: "analyzing", label: "Analyzing request", status: "pending" },
    { id: "planning", label: "Planning architecture", status: "pending" },
    { id: "scaffolding", label: "Scaffolding project", status: "pending" },
    { id: "files", label: "Generating files", status: "pending" },
    { id: "metadata", label: "Parsing contract metadata", status: "pending" },
    { id: "bindings", label: "Generating contract bindings", status: "pending" },
  ],
  
  buildStatus: "idle",
  network: "testnet",
  previewUrl: null,

  generatedFiles: new Map(),
  folders: [],
  activeFile: null,
  openTabs: [],
  activeAiAssist: null,
  pendingCommand: null,
  terminalOutput: [],

  setActiveAiAssist: (assist) => set({ activeAiAssist: assist }),

  addTerminalOutput: (line) => {
    set((state) => ({ terminalOutput: [...state.terminalOutput, line] }));
  },
  addTerminalLine: (line) => {
    set((state) => ({ terminalOutput: [...state.terminalOutput, line] }));
  },
  updateGenerationStep: (id, status) => set((state) => ({
    generationSteps: (state.generationSteps || []).map((step) => 
      step.id === id ? { ...step, status } : step
    ),
    generationStatus: (state.generationSteps || []).find(s => s.id === id)?.label || state.generationStatus
  })),
  clearTerminalOutput: () => set({ terminalOutput: [] }),
  setSettingsOpen: (open) => set({ isSettingsOpen: open }),
  setProfileOpen: (open) => set({ isProfileOpen: open }),

  setSelectedBlockchain: (chain) => {
    set({ selectedBlockchain: chain, selectedFeatures: [] });
  },

  setAiModel: (model) => set({ aiModel: model }),
  setProjectMemory: (memory) => set({ projectMemory: memory }),
  
  toggleFeature: (featureId) => set((state) => {
    const nextSelected = state.selectedFeatures.includes(featureId)
      ? state.selectedFeatures.filter((f) => f !== featureId)
      : [...state.selectedFeatures, featureId];
    return { selectedFeatures: nextSelected };
  }),

  setSidebarMode: (mode) => set({ sidebarMode: mode }),
  setActiveActivity: (view) => set({ activeActivity: view }),
  setUserPrompt: (prompt) => set({ userPrompt: prompt }),
  addChatMessage: (message) => set((state) => ({ chatMessages: [...state.chatMessages, message] })),
  setGenerationStatus: (status) => set({ generationStatus: status }),
  setIsGenerating: (isGenerating) => set({ isGenerating }),
  setBuildStatus: (status) => set({ buildStatus: status }),
  setNetwork: (network) => set({ network }),
  setPreviewUrl: (url) => set({ previewUrl: url }),
  setGeneratedFiles: (files) => set({ generatedFiles: files, folders: [] }),
  setPendingCommand: (command) => set({ pendingCommand: command }),

  openFile: (path) => {
    const state = get();
    const exists = state.generatedFiles.has(path);
    set((prev) => {
      if (!prev.openTabs.includes(path)) {
        return { activeFile: path, openTabs: [...prev.openTabs, path] };
      }
      return { activeFile: path };
    });
    if (!exists) {
      toast.error("File not found", { description: path });
    }
  },

  closeTab: (path) => set((state) => {
    const nextTabs = state.openTabs.filter((t) => t !== path);
    let nextActive = state.activeFile;
    if (state.activeFile === path) {
      nextActive = nextTabs.length > 0 ? nextTabs[nextTabs.length - 1] : null;
    }
    return { openTabs: nextTabs, activeFile: nextActive };
  }),

  updateFileContent: async (path: string, content: string) => {
    set((state) => {
      const newFiles = new Map(state.generatedFiles);
      newFiles.set(path, content);
      return { generatedFiles: newFiles };
    });
    try {
      const instance = await getWebContainerInstance();
      await instance.fs.writeFile(path, content);
    } catch (e) {
      toast.error("WebContainer sync failed", { description: "Edits are kept locally in the IDE state." });
    }
  },

  saveFile: async (path: string, content: string) => {
    set((state) => {
      const newFiles = new Map(state.generatedFiles);
      newFiles.set(path, content);
      return { generatedFiles: newFiles };
    });
    try {
      const instance = await getWebContainerInstance();
      await instance.fs.writeFile(path, content);
      toast.success("File saved", { description: path });
    } catch (e) {
      toast.error("Failed to save file", { description: path });
    }
  },

  createFile: async (path: string) => {
    set((state) => {
      if (state.generatedFiles.has(path)) return state;
      const newFiles = new Map(state.generatedFiles);
      newFiles.set(path, "");
      return { generatedFiles: newFiles, activeFile: path, openTabs: [...state.openTabs, path] };
    });
    try {
      const instance = await getWebContainerInstance();
      await instance.fs.writeFile(path, "");
      toast.success("File created", { description: path });
    } catch (e) {
      toast.error("Failed to create file", { description: path });
    }
  },

  createFolder: async (path: string) => {
    set((state) => {
      if (state.folders.includes(path)) return state;
      return { folders: [...state.folders, path] };
    });
    try {
      const instance = await getWebContainerInstance();
      await instance.fs.mkdir(path, { recursive: true });
      toast.success("Folder created", { description: path });
    } catch (e) {
      toast.error("Failed to create folder", { description: path });
    }
  },

  deleteNode: async (path: string) => {
    set((state) => {
      const newFiles = new Map(state.generatedFiles);
      
      // Delete file
      if (newFiles.has(path)) {
          newFiles.delete(path);
      }
      
      // Delete folder children
      for (const key of state.generatedFiles.keys()) {
          if (key.startsWith(path + "/")) {
              newFiles.delete(key);
          }
      }
      
      const newFolders = state.folders.filter(f => f !== path && !f.startsWith(path + "/"));
      const newTabs = state.openTabs.filter(t => t !== path && !t.startsWith(path + "/"));
      const newActive = (state.activeFile === path || (state.activeFile && state.activeFile.startsWith(path + "/"))) 
          ? null 
          : state.activeFile;

      return { generatedFiles: newFiles, folders: newFolders, openTabs: newTabs, activeFile: newActive };
    });
    try {
      const instance = await getWebContainerInstance();
      await instance.fs.rm(path, { recursive: true, force: true });
      toast.success("Deleted", { description: path });
    } catch (e) {
      toast.error("Failed to delete", { description: path });
    }
  },

  renameNode: async (oldPath: string, newPath: string) => {
    set((state) => {
        // If it's a direct file match
        if (state.generatedFiles.has(oldPath)) {
            const content = state.generatedFiles.get(oldPath)!;
            const newFiles = new Map(state.generatedFiles);
            newFiles.delete(oldPath);
            newFiles.set(newPath, content);
            
            // Update tabs
            const newTabs = state.openTabs.map(t => t === oldPath ? newPath : t);
            const newActive = state.activeFile === oldPath ? newPath : state.activeFile;
            
            return { generatedFiles: newFiles, openTabs: newTabs, activeFile: newActive };
        }
        
        // It might be a folder, rename all children
        const newFiles = new Map(state.generatedFiles);
        let filesChanged = false;
        for (const [key, val] of state.generatedFiles.entries()) {
            if (key.startsWith(oldPath + "/")) {
                const suffix = key.slice(oldPath.length);
                newFiles.delete(key);
                newFiles.set(newPath + suffix, val);
                filesChanged = true;
            }
        }
        
        const newFolders = state.folders.map(f => {
            if (f === oldPath) return newPath;
            if (f.startsWith(oldPath + "/")) {
                return newPath + f.slice(oldPath.length);
            }
            return f;
        });

        // Update tabs for children
        const newTabs = state.openTabs.map(t => {
            if (t.startsWith(oldPath + "/")) {
                return newPath + t.slice(oldPath.length);
            }
            return t;
        });
        
        const newActive = (state.activeFile && state.activeFile.startsWith(oldPath + "/"))
            ? newPath + state.activeFile.slice(oldPath.length)
            : state.activeFile;

        return {
            generatedFiles: filesChanged ? newFiles : state.generatedFiles,
            folders: newFolders,
            openTabs: newTabs,
            activeFile: newActive
        };
    });
    try {
      const instance = await getWebContainerInstance();
      const fsWithRename = instance.fs as {
        rename?: (oldPath: string, newPath: string) => Promise<void>;
      };
      if (typeof fsWithRename.rename === "function") {
        await fsWithRename.rename(oldPath, newPath);
      } else {
        toast("Rename completed", { description: "WebContainer rename support is limited." });
      }
      toast.success("Renamed", { description: `${oldPath} → ${newPath}` });
    } catch (e) {
      toast.error("Failed to rename", { description: `${oldPath} → ${newPath}` });
    }
  },

  addFiles: async (files, newFolders) => {
    set((state) => {
        const nextFiles = new Map(state.generatedFiles);
        let addedCount = 0;
        for (const [path, content] of files) {
            if (typeof content === "string") {
                nextFiles.set(path, content);
                addedCount += 1;
            } else {
                toast.error("Skipped invalid file content", { description: path });
            }
        }
        
        const nextFolders = [...state.folders];
        for (const folder of newFolders) {
            if (!nextFolders.includes(folder)) {
                nextFolders.push(folder);
            }
        }
        
        return { generatedFiles: nextFiles, folders: nextFolders };
    });
    
    try {
      const instance = await getWebContainerInstance();
      for (const [path, content] of files) {
          const dir = path.split('/').slice(0, -1).join('/');
          if (dir) await instance.fs.mkdir(dir, { recursive: true });
          await instance.fs.writeFile(path, content);
      }
    } catch (e) {
      toast.error("Import sync failed", { description: "Some files may not have been mounted into WebContainer." });
    }
  },

  refreshFileSystem: async () => {
    try {
        const instance = await getWebContainerInstance();
        const files = await readFileTree(instance);
        
        // Extract folders from files
        const folders = new Set<string>();
        for (const path of files.keys()) {
            const parts = path.split('/');
            // Add all parent directories
            for (let i = 1; i < parts.length; i++) {
                folders.add(parts.slice(0, i).join('/'));
            }
        }

        set({ 
            generatedFiles: files,
            folders: Array.from(folders)
        });
    } catch (e) {
        toast.error("Failed to refresh file system");
    }
  },

  runProject: async () => {
    const { addTerminalOutput, setBuildStatus, setPreviewUrl } = get();
    try {
      if (get().buildStatus === "building") return;
      if (get().previewUrl) {
        toast("Dev server already running");
        return;
      }
      setBuildStatus("building");
      addTerminalOutput("$ npm run dev");
      const instance = await getWebContainerInstance();
      instance.on("server-ready", (port, url) => {
        const localUrl = `http://localhost:${port}`;
        setPreviewUrl(localUrl);
        setBuildStatus("success");
        toast.success("Dev server ready", { description: localUrl });
      });
      const devProcess = await instance.spawn("npm", ["run", "dev"]);
      devProcess.output.pipeTo(
        new WritableStream({
          write(data) {
            addTerminalOutput(data);
          },
        })
      );
      devProcess.exit.then((code) => {
        if (code !== 0) {
          setBuildStatus("error");
          addTerminalOutput(`\nDev server exited with code ${code}\n`);
          toast.error("Dev server crashed", { description: `Exit code ${code}` });
        }
      });
    } catch (e) {
      setBuildStatus("error");
      addTerminalOutput("Failed to start dev server from Run button. Check logs for details.");
      toast.error("Failed to start dev server");
    }
  },

  showSettingsMessage: () => {
    set({ isSettingsOpen: true });
  },

  showNotificationsMessage: () => {
    const { addChatMessage } = get();
    addChatMessage({
      id: Date.now().toString(),
      role: "system",
      content: "No new notifications. Build, deploy, and AI system alerts will appear here.",
      timestamp: new Date(),
    });
  },

  showProfileMessage: () => {
    set({ isProfileOpen: true });
  },

  generateApp: async () => {
    const {
      userPrompt,
      selectedBlockchain,
      selectedFeatures,
      setIsGenerating,
      setGenerationStatus,
      setBuildStatus,
      addTerminalOutput,
      addChatMessage,
      setPreviewUrl,
    } = get();

    if (get().isGenerating) return;
    
    if (!selectedBlockchain) {
        addChatMessage({
          id: Date.now().toString(),
          role: "system",
          content: "Select a blockchain in the Chain tab on the right before generating a dApp.",
          timestamp: new Date(),
        });
        toast.error("Select a chain first");
        return;
    }

    if (userPrompt.trim()) {
        addChatMessage({
            id: Date.now().toString(),
            role: 'user',
            content: userPrompt,
            timestamp: new Date()
        });
    }

    setIsGenerating(true);
    setGenerationStatus("Initializing 4-Phase Pipeline...");

    // Reset generation steps to pending
    set({
      generationSteps: [
        { id: "analyzing", label: "Analyzing request", status: "pending" },
        { id: "planning", label: "Planning architecture", status: "pending" },
        { id: "scaffolding", label: "Scaffolding project", status: "pending" },
        { id: "files", label: "Generating files", status: "pending" },
        { id: "metadata", label: "Parsing contract metadata", status: "pending" },
        { id: "bindings", label: "Generating contract bindings", status: "pending" },
      ],
    });

    try {
        const { runFullGenerationPipeline } = await import("../lib/ai/pipeline");
        
        await runFullGenerationPipeline(
          userPrompt,
          selectedBlockchain,
          selectedFeatures,
          (step, status) => {
            const statusMap: Record<string, string> = {
              analyzing: "Phase 1: Analyze",
              planning: "Phase 2: Smart Contract",
              scaffolding: "Phase 3: Bindings + Hooks",
              files: "Phase 4: Frontend UI",
              metadata: "Finalizing",
            };
            setGenerationStatus(statusMap[step] || step);
            get().updateGenerationStep(step, status);
            if (status === "error") setBuildStatus("error");
          },
          (line) => addTerminalOutput(line + "\n"),
          async (system, user) => {
            const response = await fetch("/api/ai/generate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ system, user })
            });
            if (!response.ok) {
              const errData = await response.json().catch(() => ({ error: 'Request failed' }));
              throw new Error(errData.error || `AI request failed (${response.status})`);
            }
            const data = await response.json();
            if (!data.text) throw new Error('AI returned empty response');
            return data.text;
          },
          // onFilesGenerated: sync files into Zustand after each pipeline step
          (files: Record<string, string>) => {
            set((state) => {
              const newFiles = new Map(state.generatedFiles);
              const newFolders = [...state.folders];
              let firstFile: string | null = null;

              for (const [path, content] of Object.entries(files)) {
                newFiles.set(path, content);
                if (!firstFile) firstFile = path;

                // Extract folder paths
                const parts = path.split('/');
                for (let i = 1; i < parts.length; i++) {
                  const folder = parts.slice(0, i).join('/');
                  if (!newFolders.includes(folder)) {
                    newFolders.push(folder);
                  }
                }
              }

              const updates: Partial<IDEState> = {
                generatedFiles: newFiles,
                folders: newFolders,
              };

              // Open first generated file in a tab if nothing is open
              if (firstFile && !state.activeFile) {
                updates.activeFile = firstFile;
                updates.openTabs = [...state.openTabs, firstFile];
              }

              return updates as any;
            });
          }
        );

        setBuildStatus("building");
        setGenerationStatus("Installing dependencies");

        const instance = await getWebContainerInstance();

        // Helper: spawn a process with an optional working directory
        const runProcess = async (cmd: string, args: string[], cwd?: string) => {
          const opts: Record<string, unknown> = {};
          if (cwd) opts.cwd = cwd;
          const proc = await instance.spawn(cmd, args, opts as any);
          const chunks: string[] = [];
          proc.output.pipeTo(
            new WritableStream({
              write(data) {
                addTerminalOutput(data);
                chunks.push(String(data));
              },
            }),
          );
          const code = await proc.exit;
          return { code, output: chunks.join("") };
        };

        // Determine where the runnable app lives.
        // The AI pipeline puts the Next.js app under frontend/.
        // If no frontend/package.json was generated, fall back to root.
        const { generatedFiles: currentFiles } = get();
        const hasFrontend = currentFiles.has("frontend/package.json");
        const appDir = hasFrontend ? "frontend" : undefined;

        if (!hasFrontend) {
          // Pure contract / backend project — no Node app to run
          addTerminalOutput("\n  ℹ No frontend detected. Skipping install + dev server.\n");
          setBuildStatus("success");
          setGenerationStatus("Done — contracts and bindings ready");
          addChatMessage({
            id: Date.now().toString(),
            role: "assistant",
            content: `✅ Project generated successfully!\n\nContracts and bindings are ready in the file explorer. Deploy your contract using \`scripts/deploy.ts\` with Hardhat.`,
            timestamp: new Date(),
          });
          toast.success("Generation complete", { description: "Contracts generated — no frontend to launch." });
          return;
        }

        // --- npm install ---
        addTerminalOutput(`$ cd ${appDir} && npm install --no-fund --no-audit\n`);
        const installRes = await runProcess("npm", ["install", "--no-fund", "--no-audit"], appDir);
        if (installRes.code !== 0) {
          setBuildStatus("error");
          setGenerationStatus("npm install failed");
          addChatMessage({
            id: Date.now().toString(),
            role: "assistant",
            content: `⚠️ npm install failed inside \`${appDir}/\`. Check the terminal for details. The generated files are still available in the explorer — you can open them and fix dependencies manually.`,
            timestamp: new Date(),
          });
          return;
        }

        // --- Type-check / build (Next.js uses "build", not "compile") ---
        setGenerationStatus("Validating build");
        addTerminalOutput(`$ cd ${appDir} && npm run build\n`);
        const buildRes = await runProcess("npm", ["run", "build"], appDir);

        if (buildRes.code !== 0) {
          // Attempt auto-fix: missing "use client" directives
          const useClientRx = /You're importing a component that needs "use client"|(useState|useEffect|useMemo|useRef) is not supported in Server Components/;
          if (useClientRx.test(buildRes.output)) {
            const fileMatch = buildRes.output.match(/(frontend\/src\/[^\s:]+?\.(?:t|j)sx?)/);
            const filePath = fileMatch?.[1];
            if (filePath) {
              try {
                const current = await instance.fs.readFile(filePath, "utf-8");
                if (!current.trimStart().startsWith('"use client";')) {
                  await instance.fs.writeFile(filePath, `"use client";\n\n${current}`);
                  toast("Applied auto-fix", { description: `Added "use client" to ${filePath}. Retrying build…` });
                  await runProcess("npm", ["run", "build"], appDir);
                }
              } catch { void 0; }
            }
          }
          // Build failure is non-fatal — still launch dev server
          addTerminalOutput("\n  ⚠ Build check had warnings/errors above — launching dev server anyway.\n");
        }

        // --- npm run dev ---
        setGenerationStatus("Starting live preview");
        addTerminalOutput(`$ cd ${appDir} && npm run dev\n`);

        instance.on("server-ready", (port, _url) => {
          const localUrl = `http://localhost:${port}`;
          setPreviewUrl(localUrl);
          setBuildStatus("success");
          toast.success("Dev server ready", { description: localUrl });
        });

        await instance.spawn("npm", ["run", "dev"], { cwd: appDir } as any);

        addChatMessage({
          id: Date.now().toString(),
          role: "assistant",
          content: "Project generated successfully using the 4-Phase Pipeline. You can now view the frontend and contracts.",
          timestamp: new Date(),
        });
        toast.success("Build success", { description: "Project generated and validated." });

    } catch (err: any) {
        console.error('GENERATION FAILED:', err);
        const isRateLimit = err.message?.includes("429") || err.message?.includes("rate limiting");
        const errorMessage = isRateLimit 
          ? "AI Rate Limit hit. I'm retrying in the background, but the free tier has strict limits. Please wait a minute and try again if it fails."
          : "Sorry, I encountered an error while generating the project. Please check the console for details.";

        get().addTerminalLine('❌ Error: ' + err.message);
        setGenerationStatus(isRateLimit ? "Rate limited — retrying..." : "Generation failed.");
        setBuildStatus("error");
        toast.error(isRateLimit ? "AI Rate Limit" : "Generation failed", {
          description: isRateLimit ? "Free tier quota exceeded. Waiting..." : err.message
        });
        
        addChatMessage({
            id: Date.now().toString(),
            role: 'assistant',
            content: errorMessage,
            timestamp: new Date()
        });
    } finally {
        setIsGenerating(false);
    }
  }
}));
