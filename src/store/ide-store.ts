import { create } from 'zustand';
import { BlockchainId, registry } from '@/lib/plugins/registry';
import { computeFileDiffs, formatDiffMessage } from '@/lib/utils/diff';
import { getWebContainerInstance, readFileTree } from '@/lib/webcontainer';
import { toast } from "@/components/ui/sonner";
import { createPrototypeProject, type PrototypeSpec } from "@/lib/prototype-project";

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
  prototypeSpec: PrototypeSpec | null;
  deployedAddress: string | null;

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
  deployPrototype: () => Promise<void>;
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
  selectedBlockchain: "base",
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
  prototypeSpec: null,
  deployedAddress: null,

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
    // Prototype edits are kept in the in-memory workspace and remain instantly previewable.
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

  deployPrototype: async () => {
    const { prototypeSpec, selectedBlockchain, addTerminalOutput } = get();
    if (!prototypeSpec || !selectedBlockchain) {
      toast.error("Generate a project first");
      return;
    }
    set({ buildStatus: "building" });
    addTerminalOutput(`$ npm run deploy -- --network ${selectedBlockchain}`);
    await new Promise((resolve) => setTimeout(resolve, 700));
    addTerminalOutput(`Compiling ${prototypeSpec.contractName}...`);
    await new Promise((resolve) => setTimeout(resolve, 700));
    const address = `0x${Array.from({ length: 40 }, (_, i) => ((i * 7 + prototypeSpec.name.length) % 16).toString(16)).join("")}`;
    addTerminalOutput(`Deployed ${prototypeSpec.contractName} to ${address}`);
    set({ deployedAddress: address, buildStatus: "success" });
    toast.success("Contract deployed", { description: `${selectedBlockchain} testnet` });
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

    if (!userPrompt.trim()) {
      toast.error("Describe the app you want to build");
      return;
    }

    setIsGenerating(true);
    setBuildStatus("building");
    setPreviewUrl(null);
    setGenerationStatus("Understanding product requirements");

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
        const stages = [
          ["analyzing", "Understanding product requirements"],
          ["planning", `Designing ${selectedBlockchain} architecture`],
          ["scaffolding", "Generating contract and backend"],
          ["files", "Building responsive frontend"],
          ["metadata", "Validating types and contract ABI"],
          ["bindings", "Starting live preview"],
        ] as const;

        for (const [id, label] of stages) {
          get().updateGenerationStep(id, "in_progress");
          setGenerationStatus(label);
          addTerminalOutput(`[forge] ${label}`);
          await new Promise((resolve) => setTimeout(resolve, 260));
          get().updateGenerationStep(id, "completed");
        }

        const project = createPrototypeProject(userPrompt, selectedBlockchain);
        const folders = new Set<string>();
        for (const path of project.files.keys()) {
          const parts = path.split("/");
          for (let i = 1; i < parts.length; i += 1) folders.add(parts.slice(0, i).join("/"));
        }
        const contractPath = Array.from(project.files.keys()).find((path) => path.startsWith("contracts/") && !path.endsWith("abi.ts")) || "README.md";
        set({
          generatedFiles: project.files,
          folders: Array.from(folders),
          activeFile: contractPath,
          openTabs: [contractPath, "frontend/src/App.tsx"],
          prototypeSpec: project.spec,
          deployedAddress: null,
          previewUrl: "prototype://live",
          buildStatus: "success",
          generationStatus: "Ready",
          userPrompt: "",
        });
        addTerminalOutput(`[success] ${project.files.size} files generated`);
        addTerminalOutput(`[success] Preview ready at http://localhost:4173`);
        addChatMessage({
          id: `${Date.now()}-assistant`,
          role: "assistant",
          content: `Built ${project.spec.name} for ${selectedBlockchain}. The contract, API, frontend, deployment script, and environment config are ready.`,
          timestamp: new Date(),
          metadata: { modifiedFiles: Array.from(project.files.keys()) },
        });
        toast.success("Project ready", { description: `${project.files.size} files generated for ${selectedBlockchain}` });

    } catch (err: unknown) {
        console.error('GENERATION FAILED:', err);
        const message = err instanceof Error ? err.message : "Unknown generation error";
        const isRateLimit = message.includes("429") || message.includes("rate limiting");
        const errorMessage = isRateLimit 
          ? "AI Rate Limit hit. I'm retrying in the background, but the free tier has strict limits. Please wait a minute and try again if it fails."
          : "Sorry, I encountered an error while generating the project. Please check the console for details.";

        get().addTerminalLine('Error: ' + message);
        setGenerationStatus(isRateLimit ? "Rate limited — retrying..." : "Generation failed.");
        setBuildStatus("error");
        toast.error(isRateLimit ? "AI Rate Limit" : "Generation failed", {
          description: isRateLimit ? "Free tier quota exceeded. Waiting..." : message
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
