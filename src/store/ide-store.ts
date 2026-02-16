import { create } from 'zustand';
import { BlockchainId, registry } from '@/lib/plugins/registry';
import { GeneratorService } from '@/lib/ai/generator';
import { computeFileDiffs, formatDiffMessage } from '@/lib/utils/diff';
import { getWebContainerInstance, readFileTree } from '@/lib/webcontainer';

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

export type SidebarMode = "ai" | "features";

export type ActivityView = "explorer" | "search" | "git" | "extensions" | "ai" | "features" | "settings" | null;

export interface IDEState {
  // Selection
  selectedBlockchain: BlockchainId | null;
  selectedFeatures: string[];
  sidebarMode: SidebarMode; // Deprecated in favor of activeActivity
  activeActivity: ActivityView;

  // AI & Chat
  chatMessages: ChatMessage[];
  userPrompt: string;
  isGenerating: boolean;
  generationStatus: string;
  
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
  chatMessages: [],
  userPrompt: "",
  isGenerating: false,
  generationStatus: "",
  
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

  addTerminalOutput: (line) => set((state) => ({ terminalOutput: [...state.terminalOutput, line] })),
  clearTerminalOutput: () => set({ terminalOutput: [] }),

  setSelectedBlockchain: (chain) => {
    console.log("Selected blockchain:", chain);
    set({ selectedBlockchain: chain, selectedFeatures: [] });
  },
  
  toggleFeature: (featureId) => set((state) => {
    const nextSelected = state.selectedFeatures.includes(featureId)
      ? state.selectedFeatures.filter((f) => f !== featureId)
      : [...state.selectedFeatures, featureId];
    console.log("Selected features:", nextSelected);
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
    const content = exists ? state.generatedFiles.get(path) : undefined;
    console.log("Opening file:", path, { exists, contentLength: content ? content.length : 0 });
    set((prev) => {
      if (!prev.openTabs.includes(path)) {
        return { activeFile: path, openTabs: [...prev.openTabs, path] };
      }
      return { activeFile: path };
    });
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
      console.error("WC Sync Error", e);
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
    } catch (e) {
      console.error("WC Sync Error", e);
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
    } catch (e) {
      console.error("WC Sync Error", e);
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
    } catch (e) {
      console.error("WC Sync Error", e);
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
        console.warn(
          "Rename might not be fully supported in this version of WC polyfill if rename is missing"
        );
      }
    } catch (e) {
      console.error("WC Sync Error", e);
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
                console.warn("Skipped file with invalid content:", path);
            }
        }
        
        const nextFolders = [...state.folders];
        for (const folder of newFolders) {
            if (!nextFolders.includes(folder)) {
                nextFolders.push(folder);
            }
        }
        
        console.log("Added files from import:", { count: addedCount });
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
      console.error("WC Sync Error", e);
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
        console.error("Sync error", e);
    }
  },

  runProject: async () => {
    const { addTerminalOutput, setBuildStatus, setPreviewUrl } = get();
    try {
      setBuildStatus("building");
      addTerminalOutput("$ npm run dev");
      const instance = await getWebContainerInstance();
      instance.on("server-ready", (port, url) => {
        setPreviewUrl(url);
        setBuildStatus("success");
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
        }
      });
    } catch (e) {
      console.error("Dev server failed to start via Run button:", e);
      setBuildStatus("error");
      addTerminalOutput("Failed to start dev server from Run button. Check logs for details.");
    }
  },

  showSettingsMessage: () => {
    const { addChatMessage } = get();
    addChatMessage({
      id: Date.now().toString(),
      role: "system",
      content: "Settings are not configurable yet in this build. IDE settings will appear here.",
      timestamp: new Date(),
    });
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
    const { addChatMessage } = get();
    addChatMessage({
      id: Date.now().toString(),
      role: "system",
      content: "Profile actions are not wired to an auth system yet in this workspace.",
      timestamp: new Date(),
    });
  },

  generateApp: async () => {
    const {
      userPrompt,
      selectedBlockchain,
      selectedFeatures,
      generatedFiles,
      setIsGenerating,
      setGenerationStatus,
      setBuildStatus,
      addTerminalOutput,
      setPreviewUrl,
      addChatMessage,
    } = get();
    
    if (!selectedBlockchain) {
        addChatMessage({
          id: Date.now().toString(),
          role: "system",
          content: "Select a blockchain in the Chain tab on the right before generating a dApp.",
          timestamp: new Date(),
        });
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
    setGenerationStatus("Phase 1: planning");

    try {
        const generator = new GeneratorService();

        const promptLower = userPrompt.toLowerCase();
        const appType =
          promptLower.includes("marketplace") && promptLower.includes("nft")
            ? "nft-marketplace"
            : promptLower.includes("dao")
            ? "dao"
            : promptLower.includes("staking")
            ? "staking"
            : promptLower.includes("payment")
            ? "payment"
            : "generic-dapp";

        const architecture = {
          phase: "architecture",
          appType,
          blockchain: selectedBlockchain,
          selectedFeatures,
          walletIntegration: "wagmi-viem",
          backendStyle: "next-api-rest",
          frontendRoutes: ["/"],
          contractModules: selectedFeatures.includes("erc721") || promptLower.includes("nft") ? ["erc721"] : [],
        };

        addChatMessage({
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: JSON.stringify(architecture, null, 2),
          timestamp: new Date(),
        });

        const blueprint = {
          phase: "blueprint",
          files: [
            { path: "package.json", kind: "config" },
            { path: "tsconfig.json", kind: "config" },
            { path: "next.config.js", kind: "config" },
            { path: "tailwind.config.ts", kind: "config" },
            { path: "postcss.config.js", kind: "config" },
            { path: "src/app/layout.tsx", kind: "frontend" },
            { path: "src/app/page.tsx", kind: "frontend" },
            { path: "src/app/providers.tsx", kind: "frontend" },
            { path: "contracts/Lock.sol", kind: "contract" },
            { path: "scripts/deploy.ts", kind: "script" },
            { path: "hardhat.config.ts", kind: "config" },
          ],
          env: ["RPC_URL", "PRIVATE_KEY"],
        };

        addChatMessage({
          id: (Date.now() + 2).toString(),
          role: "assistant",
          content: JSON.stringify(blueprint, null, 2),
          timestamp: new Date(),
        });

        setGenerationStatus("Phase 3: generating files");

        const result = await generator.generate({
          chain: selectedBlockchain,
          features: selectedFeatures,
          prompt: userPrompt,
          currentFiles: generatedFiles.size > 0 ? generatedFiles : undefined,
        });

        setGenerationStatus("Finalizing project structure...");

        const diffs = computeFileDiffs(generatedFiles, result.files);
        const diffMessage = formatDiffMessage(diffs);

        set((state) => ({
          generatedFiles: result.files,
          folders: state.folders,
        }));

        try {
          const instance = await getWebContainerInstance();
          for (const [path, content] of result.files) {
            const dir = path.split("/").slice(0, -1).join("/");
            if (dir) await instance.fs.mkdir(dir, { recursive: true });
            await instance.fs.writeFile(path, content);
          }
        } catch (e) {
          console.error("WC Sync Error", e);
        }

        setBuildStatus("building");
        setGenerationStatus("Phase 4: dependencies");
        addTerminalOutput("$ npm install");

        try {
          const instance = await getWebContainerInstance();
          const installProcess = await instance.spawn("npm", ["install"]);
          installProcess.output.pipeTo(
            new WritableStream({
              write(data) {
                addTerminalOutput(data);
              },
            })
          );
          const exitCode = await installProcess.exit;
          if (exitCode !== 0) {
            setBuildStatus("error");
            setGenerationStatus("npm install failed");
            addChatMessage({
              id: (Date.now() + 1).toString(),
              role: "assistant",
              content:
                "Dependency installation failed while setting up the project. Check the terminal for logs, fix any issues, and try generating again.",
              timestamp: new Date(),
            });
            return;
          }
        } catch (e) {
          console.error("npm install failed:", e);
          setBuildStatus("error");
          setGenerationStatus("npm install failed");
          addChatMessage({
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content:
              "Dependency installation failed while setting up the project. Check the terminal for logs, fix any issues, and try generating again.",
            timestamp: new Date(),
          });
          return;
        }

        setGenerationStatus("Phase 5: build validation");

        addTerminalOutput("$ npm run compile");
        try {
          const instance = await getWebContainerInstance();
          const compileProcess = await instance.spawn("npm", ["run", "compile"]);
          compileProcess.output.pipeTo(
            new WritableStream({
              write(data) {
                addTerminalOutput(data);
              },
            })
          );
          const compileExit = await compileProcess.exit;
          if (compileExit !== 0) {
            setBuildStatus("error");
            setGenerationStatus("compile failed");
            addChatMessage({
              id: (Date.now() + 3).toString(),
              role: "assistant",
              content: JSON.stringify(
                { phase: "build-validation", step: "compile", success: false, exitCode: compileExit },
                null,
                2
              ),
              timestamp: new Date(),
            });
            return;
          }
        } catch (e) {
          console.error("Compile failed:", e);
          setBuildStatus("error");
          setGenerationStatus("compile failed");
          addChatMessage({
            id: (Date.now() + 3).toString(),
            role: "assistant",
            content: JSON.stringify(
              { phase: "build-validation", step: "compile", success: false, error: "exception" },
              null,
              2
            ),
            timestamp: new Date(),
          });
          return;
        }

        addTerminalOutput("$ npm run build");
        try {
          const instance = await getWebContainerInstance();
          const buildProcess = await instance.spawn("npm", ["run", "build"]);
          buildProcess.output.pipeTo(
            new WritableStream({
              write(data) {
                addTerminalOutput(data);
              },
            })
          );
          const buildExit = await buildProcess.exit;
          if (buildExit !== 0) {
            setBuildStatus("error");
            setGenerationStatus("build failed");
            addChatMessage({
              id: (Date.now() + 4).toString(),
              role: "assistant",
              content: JSON.stringify(
                { phase: "build-validation", step: "build", success: false, exitCode: buildExit },
                null,
                2
              ),
              timestamp: new Date(),
            });
            return;
          }
        } catch (e) {
          console.error("Build failed:", e);
          setBuildStatus("error");
          setGenerationStatus("build failed");
          addChatMessage({
            id: (Date.now() + 4).toString(),
            role: "assistant",
            content: JSON.stringify(
              { phase: "build-validation", step: "build", success: false, error: "exception" },
              null,
              2
            ),
            timestamp: new Date(),
          });
          return;
        }

        setGenerationStatus("Phase 6: dev server");
        addTerminalOutput("$ npm run dev");

        try {
          const instance = await getWebContainerInstance();
          instance.on("server-ready", (port, url) => {
            setPreviewUrl(url);
            setBuildStatus("success");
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
            }
          });
        } catch (e) {
          console.error("Dev server failed to start:", e);
          setBuildStatus("error");
          addTerminalOutput("Dev server failed to start. Check the logs for details.");
        }

        if (result.files.has("README.md") && !get().activeFile) {
          get().openFile("README.md");
        }

        const successMsg = `I've updated the project based on your request.\n\n${diffMessage}`;

        addChatMessage({
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: successMsg,
          timestamp: new Date(),
          metadata: {
            modifiedFiles: diffs.map((d) => d.path),
          },
        });

    } catch (error) {
        console.error("Generation failed:", error);
        setGenerationStatus("Generation failed. Please try again.");
        
        addChatMessage({
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: "Sorry, I encountered an error while generating the project. Please check the console for details.",
            timestamp: new Date()
        });
    } finally {
        setIsGenerating(false);
        setGenerationStatus("");
    }
  }
}));
