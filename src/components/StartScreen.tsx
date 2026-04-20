import { 
    FolderOpen, 
    Plus, 
    Monitor, 
    Github,
    Upload,
    Sparkles,
    Code2,
    Cpu,
    Zap
} from "lucide-react";
import { useState, useRef } from "react";
import { useIDEStore } from "@/store/ide-store";
import { motion, AnimatePresence } from "framer-motion";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function StartScreen() {
    const { addFiles, createFile, createFolder } = useIDEStore();
    const [isDragging, setIsDragging] = useState(false);
    const [dialogState, setDialogState] = useState<{
        isOpen: boolean;
        type: 'new-project' | 'clone-repo' | null;
    }>({ isOpen: false, type: null });
    
    const [inputValue, setInputValue] = useState("");
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        setIsDragging(false);
    };

    const handleDrop = async (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);

        const items = e.dataTransfer.items;
        if (!items) return;

        const filesMap = new Map<string, string>();
        const foldersList: string[] = [];

        const readFile = (file: File): Promise<string> => {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result as string);
                reader.onerror = reject;
                reader.readAsText(file);
            });
        };

        const traverseFileTree = async (item: FileSystemEntry, path = "") => {
            if (item.isFile) {
                const file = await new Promise<File>((resolve) =>
                    (item as FileSystemFileEntry).file(resolve)
                );
                if (item.name === ".DS_Store") return;
                try {
                    const content = await readFile(file);
                    const filePath = path ? `${path}/${item.name}` : item.name;
                    filesMap.set(filePath, content);
                } catch (err) {
                    console.error("Error reading file:", item.name, err);
                }
            } else if (item.isDirectory) {
                const dirPath = path ? `${path}/${item.name}` : item.name;
                foldersList.push(dirPath);
                const dirReader = (item as FileSystemDirectoryEntry).createReader();
                const readEntries = async (): Promise<void> => {
                    const entries = await new Promise<FileSystemEntry[]>((resolve) => {
                        dirReader.readEntries(resolve);
                    });
                    if (entries.length > 0) {
                        for (const entry of entries) {
                            await traverseFileTree(entry, dirPath);
                        }
                        await readEntries();
                    }
                };
                await readEntries();
            }
        };

        const promises = [];
        for (let i = 0; i < items.length; i++) {
            const item = items[i].webkitGetAsEntry ? items[i].webkitGetAsEntry() : null;
            if (item) {
                promises.push(traverseFileTree(item));
            } else if (items[i].kind === 'file') {
                const file = items[i].getAsFile();
                if (file) {
                    promises.push(readFile(file).then(content => {
                        filesMap.set(file.name, content);
                    }));
                }
            }
        }

        await Promise.all(promises);
        if (filesMap.size > 0 || foldersList.length > 0) {
            addFiles(filesMap, foldersList);
        }
    };

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const files = Array.from(e.target.files);
            const filesMap = new Map<string, string>();
            const foldersList: string[] = [];

            for (const file of files) {
                if (file.name === ".DS_Store") continue;
                const path = file.webkitRelativePath || file.name;
                
                const parts = path.split('/');
                let currentPath = "";
                for (let i = 0; i < parts.length - 1; i++) {
                    currentPath = currentPath ? `${currentPath}/${parts[i]}` : parts[i];
                    if (!foldersList.includes(currentPath)) {
                        foldersList.push(currentPath);
                    }
                }

                try {
                    const text = await file.text();
                    filesMap.set(path, text);
                } catch (err) {
                    console.error("Error reading file", file.name, err);
                }
            }

            if (filesMap.size > 0) {
                addFiles(filesMap, foldersList);
            }
        }
    };

    const handleDialogSubmit = async () => {
        const value = inputValue.trim();
        if (!value) return;

        if (dialogState.type === 'new-project') {
            createFolder(value);
            createFile(`${value}/README.md`);
            addFiles(new Map([[`${value}/README.md`, `# ${value}\n\nProject created with Code Weaver`]]), [`${value}`]);
        } else if (dialogState.type === 'clone-repo') {
            const repoName = value.split('/').pop()?.replace('.git', '') || "cloned-repo";
            createFolder(repoName);
            const mockFiles = new Map<string, string>();
            mockFiles.set(`${repoName}/README.md`, `# ${repoName}\n\nCloned from ${value}`);
            mockFiles.set(`${repoName}/package.json`, `{\n  "name": "${repoName}",\n  "version": "1.0.0"\n}`);
            mockFiles.set(`${repoName}/.gitignore`, `node_modules\ndist\n.env`);
            addFiles(mockFiles, [repoName]);
        }

        setDialogState({ isOpen: false, type: null });
        setInputValue("");
    };

    const actions = [
        { 
            title: "New Project", 
            description: "Start a fresh project from templates", 
            icon: Plus, 
            color: "text-primary",
            bg: "bg-primary/10",
            onClick: () => setDialogState({ isOpen: true, type: 'new-project' }) 
        },
        { 
            title: "Open Folder", 
            description: "Import an existing local directory", 
            icon: FolderOpen, 
            color: "text-blue-400",
            bg: "bg-blue-400/10",
            onClick: () => fileInputRef.current?.click() 
        },
        { 
            title: "Clone Repository", 
            description: "Pull a project from GitHub or GitLab", 
            icon: Github, 
            color: "text-zinc-400",
            bg: "bg-zinc-400/10",
            onClick: () => setDialogState({ isOpen: true, type: 'clone-repo' }) 
        },
    ];

    const features = [
        { icon: Sparkles, text: "AI-Powered Autocomplete" },
        { icon: Code2, text: "Multi-Chain Deployment" },
        { icon: Cpu, text: "Smart Contract Analysis" },
        { icon: Zap, text: "Instant Preview" },
    ];

    return (
        <div 
            className="h-full w-full flex flex-col items-center justify-center p-8 bg-background relative overflow-hidden"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            {/* Background Gradients */}
            <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 blur-[120px] rounded-full" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full" />
            </div>

            {/* Drag Overlay */}
            {isDragging && (
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute inset-0 z-50 bg-primary/10 backdrop-blur-md border-4 border-primary border-dashed flex flex-col items-center justify-center m-4 rounded-3xl"
                >
                    <Upload className="h-20 w-20 text-primary mb-4 animate-bounce" />
                    <h2 className="text-2xl font-bold text-white">Drop to Import</h2>
                    <p className="text-muted-foreground">Release your files to add them to the workspace</p>
                </motion.div>
            )}

            <div className="max-w-4xl w-full z-10">
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-12"
                >
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-bold uppercase tracking-widest mb-6">
                        <Sparkles className="h-3 w-3" />
                        Next-Gen AI IDE
                    </div>
                    <h1 className="text-5xl font-black tracking-tight mb-4 bg-clip-text text-transparent bg-gradient-to-b from-white to-white/60">
                        Welcome to Code Weaver
                    </h1>
                    <p className="text-lg text-muted-foreground max-w-xl mx-auto">
                        The ultimate developer environment for building, deploying, and scaling on any blockchain.
                    </p>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
                    {actions.map((action, i) => (
                        <motion.button
                            key={action.title}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            whileHover={{ y: -5, scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={action.onClick}
                            className="flex flex-col items-start p-6 rounded-2xl bg-card border border-border/50 hover:border-primary/50 hover:shadow-[0_0_30px_rgba(124,58,237,0.1)] transition-all text-left group"
                        >
                            <div className={`h-12 w-12 rounded-xl ${action.bg} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                                <action.icon className={`h-6 w-6 ${action.color}`} />
                            </div>
                            <h3 className="text-lg font-bold mb-2">{action.title}</h3>
                            <p className="text-sm text-muted-foreground leading-relaxed">{action.description}</p>
                        </motion.button>
                    ))}
                </div>

                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                    className="flex flex-wrap items-center justify-center gap-8 border-t border-border/50 pt-12"
                >
                    {features.map((feature, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs font-medium text-muted-foreground/80 hover:text-foreground transition-colors cursor-default">
                            <feature.icon className="h-4 w-4 text-primary/60" />
                            {feature.text}
                        </div>
                    ))}
                </motion.div>
            </div>

            <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                // @ts-ignore
                webkitdirectory="" 
                multiple 
                onChange={handleFileSelect}
            />

            {/* Dialogs */}
            <Dialog open={dialogState.isOpen} onOpenChange={(open) => setDialogState(s => ({ ...s, isOpen: open }))}>
                <DialogContent className="bg-card/95 backdrop-blur-xl border-border shadow-2xl">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold">
                            {dialogState.type === 'new-project' && "Start New Project"}
                            {dialogState.type === 'clone-repo' && "Clone Repository"}
                        </DialogTitle>
                        <DialogDescription className="text-muted-foreground">
                            {dialogState.type === 'new-project' && "Choose a name for your new workspace."}
                            {dialogState.type === 'clone-repo' && "Enter the URL of the repository you want to clone."}
                        </DialogDescription>
                    </DialogHeader>
                    
                    <div className="py-6">
                        <Input 
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            placeholder={dialogState.type === 'clone-repo' ? "https://github.com/..." : "Project Name"}
                            className="bg-background/50 border-border focus:ring-primary/20 h-12"
                            autoFocus
                        />
                    </div>

                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setDialogState({ isOpen: false, type: null })}>
                            Cancel
                        </Button>
                        <Button onClick={handleDialogSubmit} className="bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20 px-8">
                            Proceed
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
