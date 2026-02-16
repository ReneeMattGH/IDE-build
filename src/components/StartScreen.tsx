import { 
    FolderOpen, 
    Plus, 
    GitBranch, 
    Monitor, 
    FilePlus, 
    ArrowRight,
    Github,
    Upload
} from "lucide-react";
import { useState, useRef } from "react";
import { useIDEStore } from "@/store/ide-store";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function StartScreen() {
    const { addFiles, createFile, createFolder } = useIDEStore();
    const [isDragging, setIsDragging] = useState(false);
    const [dialogState, setDialogState] = useState<{
        isOpen: boolean;
        type: 'new-project' | 'clone-repo' | 'remote-host' | null;
    }>({ isOpen: false, type: null });
    
    const [inputValue, setInputValue] = useState("");
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Drag and Drop Logic (Reused/Similar to FileExplorer)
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

    // Open Folder (Input)
    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const files = Array.from(e.target.files);
            const filesMap = new Map<string, string>();
            const foldersList: string[] = [];

            for (const file of files) {
                if (file.name === ".DS_Store") continue;
                // webkitRelativePath gives us the relative path including the folder name
                // e.g., "MyProject/src/index.ts"
                const path = file.webkitRelativePath || file.name;
                
                // Add folders to list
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
            // Create a root folder and a README
            createFolder(value);
            createFile(`${value}/README.md`);
            addFiles(new Map([[`${value}/README.md`, `# ${value}\n\nProject created with Code Weaver`]]), [`${value}`]);
        } else if (dialogState.type === 'clone-repo') {
            // Simulate Git Clone
            const repoName = value.split('/').pop()?.replace('.git', '') || "cloned-repo";
            
            // Mock delay
            // In a real app, we would call a backend or use isomorphic-git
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

    return (
        <div 
            className="flex-1 h-full flex items-center justify-center bg-[#1e1e1e] relative overflow-hidden"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            {/* Drag Overlay */}
            {isDragging && (
                <div className="absolute inset-0 bg-blue-500/20 z-50 flex flex-col items-center justify-center border-2 border-blue-500 border-dashed backdrop-blur-sm">
                    <Upload className="h-16 w-16 text-blue-400 mb-4 animate-bounce" />
                    <p className="text-xl font-medium text-blue-100">Drop project to open</p>
                </div>
            )}

            {/* Hidden Input for Folder Select */}
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                className="hidden"
                // @ts-expect-error - webkitdirectory is a non-standard but widely supported attribute
                webkitdirectory=""
                directory=""
                multiple
            />

            <div className="w-full max-w-3xl grid grid-cols-2 gap-12 p-12">
                {/* Left: Branding/Logo Area */}
                <div className="flex flex-col justify-center space-y-6">
                    <div className="h-20 w-20 bg-gradient-to-br from-red-600 to-rose-900 rounded-2xl flex items-center justify-center shadow-2xl shadow-red-900/20">
                        <Monitor className="h-10 w-10 text-white" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-white tracking-tight mb-2">Code Weaver</h1>
                        <p className="text-zinc-400 text-lg">Production-grade Blockchain IDE</p>
                    </div>
                    <div className="space-y-2 pt-4">
                        <p className="text-sm text-zinc-500">Recent Projects</p>
                        <div className="text-sm text-zinc-600 italic">No recent projects</div>
                    </div>
                </div>

                {/* Right: Actions List */}
                <div className="flex flex-col space-y-3 justify-center">
                    <h2 className="text-xl font-semibold text-zinc-200 mb-4">Start</h2>
                    
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="group flex items-center gap-3 p-3 -ml-3 rounded-lg hover:bg-zinc-800/50 transition-all text-zinc-400 hover:text-red-400 text-left"
                    >
                        <FolderOpen className="h-5 w-5" />
                        <div className="flex-1">
                            <div className="font-medium text-zinc-300 group-hover:text-red-400">Open Folder</div>
                            <div className="text-xs text-zinc-500">Open existing project from disk</div>
                        </div>
                    </button>

                    <button 
                        onClick={() => {
                            setInputValue("");
                            setDialogState({ isOpen: true, type: 'new-project' });
                        }}
                        className="group flex items-center gap-3 p-3 -ml-3 rounded-lg hover:bg-zinc-800/50 transition-all text-zinc-400 hover:text-red-400 text-left"
                    >
                        <Plus className="h-5 w-5" />
                        <div className="flex-1">
                            <div className="font-medium text-zinc-300 group-hover:text-red-400">Create a new project</div>
                            <div className="text-xs text-zinc-500">Initialize a new dApp workspace</div>
                        </div>
                    </button>

                    <button 
                        onClick={() => {
                            setInputValue("");
                            setDialogState({ isOpen: true, type: 'clone-repo' });
                        }}
                        className="group flex items-center gap-3 p-3 -ml-3 rounded-lg hover:bg-zinc-800/50 transition-all text-zinc-400 hover:text-red-400 text-left"
                    >
                        <GitBranch className="h-5 w-5" />
                        <div className="flex-1">
                            <div className="font-medium text-zinc-300 group-hover:text-red-400">Clone Git Repository</div>
                            <div className="text-xs text-zinc-500">Clone and analyze from GitHub</div>
                        </div>
                    </button>

                    <button 
                        onClick={() => setDialogState({ isOpen: true, type: 'remote-host' })}
                        className="group flex items-center gap-3 p-3 -ml-3 rounded-lg hover:bg-zinc-800/50 transition-all text-zinc-400 hover:text-red-400 text-left"
                    >
                        <Monitor className="h-5 w-5" />
                        <div className="flex-1">
                            <div className="font-medium text-zinc-300 group-hover:text-red-400">Connect Remote Host</div>
                            <div className="text-xs text-zinc-500">SSH into remote development server</div>
                        </div>
                    </button>

                    <button 
                        onClick={() => createFile("untitled.txt")}
                        className="group flex items-center gap-3 p-3 -ml-3 rounded-lg hover:bg-zinc-800/50 transition-all text-zinc-400 hover:text-red-400 text-left"
                    >
                        <FilePlus className="h-5 w-5" />
                        <div className="flex-1">
                            <div className="font-medium text-zinc-300 group-hover:text-red-400">New File</div>
                            <div className="text-xs text-zinc-500">Create a scratchpad file</div>
                        </div>
                    </button>
                </div>
            </div>

            {/* Dialogs */}
            <Dialog open={dialogState.isOpen} onOpenChange={(open) => !open && setDialogState({ isOpen: false, type: null })}>
                <DialogContent className="sm:max-w-[425px] bg-zinc-950 border-zinc-800 text-zinc-100">
                    <DialogHeader>
                        <DialogTitle className="text-zinc-100 flex items-center gap-2">
                            {dialogState.type === 'new-project' && <Plus className="h-5 w-5 text-red-500" />}
                            {dialogState.type === 'clone-repo' && <Github className="h-5 w-5 text-red-500" />}
                            {dialogState.type === 'remote-host' && <Monitor className="h-5 w-5 text-red-500" />}
                            
                            {dialogState.type === 'new-project' && 'Create New Project'}
                            {dialogState.type === 'clone-repo' && 'Clone Repository'}
                            {dialogState.type === 'remote-host' && 'Connect Remote'}
                        </DialogTitle>
                        <DialogDescription className="text-zinc-400">
                            {dialogState.type === 'new-project' && 'Enter the name for your new project folder.'}
                            {dialogState.type === 'clone-repo' && 'Enter the Git URL to clone.'}
                            {dialogState.type === 'remote-host' && 'Enter the SSH connection string.'}
                        </DialogDescription>
                    </DialogHeader>
                    
                    <div className="py-4">
                        <Input 
                            value={inputValue} 
                            onChange={(e) => setInputValue(e.target.value)} 
                            onKeyDown={(e) => e.key === 'Enter' && handleDialogSubmit()}
                            autoFocus
                            className="bg-zinc-900 border-zinc-700 text-zinc-100 focus-visible:ring-red-500"
                            placeholder={
                                dialogState.type === 'new-project' ? 'my-dapp' : 
                                dialogState.type === 'clone-repo' ? 'https://github.com/username/repo.git' :
                                'user@host:path'
                            }
                        />
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDialogState({ isOpen: false, type: null })} className="border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white">Cancel</Button>
                        <Button 
                            onClick={handleDialogSubmit} 
                            className="bg-red-600 hover:bg-red-700 text-white"
                        >
                            {dialogState.type === 'clone-repo' ? 'Clone' : 
                             dialogState.type === 'remote-host' ? 'Connect' : 'Create'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
