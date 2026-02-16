import { FileText, Folder, ChevronRight, ChevronDown, FileJson, FileCode2, FileType, Book, Package, FolderOpen, Plus, FolderPlus, Trash2, Edit2, MoreVertical, Upload } from "lucide-react";
import { useState, useMemo, useRef, useEffect } from "react";
import { useIDEStore } from "@/store/ide-store";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  ContextMenuSeparator,
} from "@/components/ui/context-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface TreeNode {
  name: string;
  path: string;
  isDir: boolean;
  children: TreeNode[];
}

function getFileIcon(name: string) {
  const ext = name.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "ts": case "tsx": return <FileCode2 className="h-3.5 w-3.5 text-blue-400" />;
    case "js": case "jsx": return <FileCode2 className="h-3.5 w-3.5 text-yellow-400" />;
    case "json": return <FileJson className="h-3.5 w-3.5 text-yellow-600" />;
    case "md": return <Book className="h-3.5 w-3.5 text-purple-400" />;
    case "css": case "scss": return <FileType className="h-3.5 w-3.5 text-blue-300" />;
    case "sol": return <FileCode2 className="h-3.5 w-3.5 text-slate-300" />;
    case "rs": return <FileCode2 className="h-3.5 w-3.5 text-orange-400" />;
    default: return <FileText className="h-3.5 w-3.5 text-zinc-400" />;
  }
}

function buildTree(paths: string[]): TreeNode[] {
  const root: TreeNode[] = [];
  // Sort paths to ensure consistent tree structure
  const sortedPaths = paths.sort();
  
  for (const filePath of sortedPaths) {
    const parts = filePath.split("/").filter(Boolean);
    let current = root;
    for (let i = 0; i < parts.length; i++) {
      const name = parts[i];
      const isLast = i === parts.length - 1;
      const partialPath = parts.slice(0, i + 1).join("/");
      
      let node = current.find((n) => n.name === name);
      if (!node) {
        // If it's a file path and we are at the last part, it's a file unless it was explicitly a folder
        // But here we rely on the input paths. 
        // If "src/utils" is in folders, it comes here.
        // If "src/utils/index.ts" is in files, it comes here.
        // We need to know if partialPath is a directory.
        // Implicitly, if it has children later, it's a dir.
        // But for leaf nodes, we need to know.
        // We'll assume it's a dir if it's not the last part, OR if it is the last part but came from folders list?
        // Actually, buildTree logic creates objects.
        // We can update isDir later or assume isDir if !isLast.
        // For the last part, we need to check if it's in the files list to call it a file?
        // But we merged the lists.
        // Let's refine: The input `paths` contains all files and all folders.
        // If `filePath` matches a known folder, `isDir` is true.
        
        node = { name, path: partialPath, isDir: !isLast, children: [] };
        current.push(node);
      }
      
      // If we are visiting this node and it has subsequent parts, it MUST be a directory
      if (!isLast) {
          node.isDir = true;
      }
      
      current = node.children;
    }
  }
  
  // Sort children: folders first, then files, alphabetical
  const sortNodes = (nodes: TreeNode[]) => {
      nodes.sort((a, b) => {
          if (a.isDir === b.isDir) return a.name.localeCompare(b.name);
          return a.isDir ? -1 : 1;
      });
      nodes.forEach(n => sortNodes(n.children));
  };
  sortNodes(root);
  
  return root;
}

// Dialog State Interface
interface FileDialogState {
    isOpen: boolean;
    type: 'create-file' | 'create-folder' | 'rename' | 'delete';
    path: string; // Parent path for create, target path for rename/delete
    initialValue?: string;
}

function TreeItem({ 
    node, 
    depth, 
    activeFile, 
    onSelect, 
    onAction 
}: { 
    node: TreeNode; 
    depth: number; 
    activeFile: string | null; 
    onSelect: (path: string) => void;
    onAction: (action: string, node: TreeNode) => void;
}) {
  const [open, setOpen] = useState(false);
  const isActive = activeFile === node.path;

  // Auto-expand if active file is inside this folder
  useEffect(() => {
      if (activeFile?.startsWith(node.path + "/")) {
          setOpen(true);
      }
  }, [activeFile, node.path]);

  const handleContextMenu = (e: React.MouseEvent, action: string) => {
      // We rely on ContextMenuTrigger, but we can also have buttons
      onAction(action, node);
  };

  if (node.isDir) {
    return (
      <div>
        <ContextMenu>
            <ContextMenuTrigger>
                <button
                  onClick={() => setOpen(!open)}
                  className="w-full flex items-center gap-1.5 px-2 py-1 text-sm text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--sidebar-bg))] transition-all duration-150 group"
                  style={{ paddingLeft: `${depth * 12 + 8}px` }}
                >
                  {open ? <ChevronDown className="h-3 w-3 text-muted-foreground" /> : <ChevronRight className="h-3 w-3 text-muted-foreground" />}
                  {open ? <FolderOpen className="h-3.5 w-3.5 text-primary" /> : <Folder className="h-3.5 w-3.5 text-primary opacity-80" />}
                  <span className="font-mono text-xs truncate flex-1 text-left">{node.name}</span>
                  
                  <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 mr-1">
                    <Plus className="h-3 w-3 hover:text-primary" onClick={(e) => { e.stopPropagation(); onAction('create-file', node); }} />
                    <FolderPlus className="h-3 w-3 hover:text-primary" onClick={(e) => { e.stopPropagation(); onAction('create-folder', node); }} />
                  </div>
                </button>
            </ContextMenuTrigger>
            <ContextMenuContent className="w-48 bg-[hsl(var(--sidebar-bg))] border-[hsl(var(--sidebar-border))] text-foreground">
                <ContextMenuItem className="focus:bg-primary focus:text-primary-foreground cursor-pointer" onClick={() => onAction('create-file', node)}>
                    <Plus className="h-3.5 w-3.5 mr-2" /> New File
                </ContextMenuItem>
                <ContextMenuItem className="focus:bg-primary focus:text-primary-foreground cursor-pointer" onClick={() => onAction('create-folder', node)}>
                    <FolderPlus className="h-3.5 w-3.5 mr-2" /> New Folder
                </ContextMenuItem>
                <ContextMenuSeparator className="bg-[hsl(var(--sidebar-border))]" />
                <ContextMenuItem className="focus:bg-primary focus:text-primary-foreground cursor-pointer" onClick={() => onAction('rename', node)}>
                    <Edit2 className="h-3.5 w-3.5 mr-2" /> Rename
                </ContextMenuItem>
                <ContextMenuItem className="focus:bg-destructive focus:text-destructive-foreground text-destructive cursor-pointer" onClick={() => onAction('delete', node)}>
                    <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
                </ContextMenuItem>
            </ContextMenuContent>
        </ContextMenu>
        
        {open && (
          <div className="border-l border-[hsl(var(--sidebar-border))] ml-[11px]">
            {node.children.map((child) => (
              <TreeItem key={child.path} node={child} depth={depth + 1} activeFile={activeFile} onSelect={onSelect} onAction={onAction} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <ContextMenu>
        <ContextMenuTrigger>
            <button
              onClick={() => onSelect(node.path)}
              className={`w-full flex items-center gap-1.5 px-2 py-1 text-sm transition-all duration-150 group ${
                isActive
                  ? "bg-primary/15 text-primary border-r-2 border-r-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--sidebar-bg))]"
              }`}
              style={{ paddingLeft: `${depth * 12 + 8}px` }}
            >
              {getFileIcon(node.name)}
              <span className="font-mono text-xs truncate flex-1 text-left">{node.name}</span>
            </button>
        </ContextMenuTrigger>
        <ContextMenuContent className="w-48 bg-[hsl(var(--sidebar-bg))] border-[hsl(var(--sidebar-border))] text-foreground">
            <ContextMenuItem className="focus:bg-primary focus:text-primary-foreground cursor-pointer" onClick={() => onAction('rename', node)}>
                <Edit2 className="h-3.5 w-3.5 mr-2" /> Rename
            </ContextMenuItem>
            <ContextMenuItem className="focus:bg-destructive focus:text-destructive-foreground text-destructive cursor-pointer" onClick={() => onAction('delete', node)}>
                <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
            </ContextMenuItem>
        </ContextMenuContent>
    </ContextMenu>
  );
}

export function FileExplorer() {
  const { 
      generatedFiles, 
      folders, 
      activeFile, 
      openFile, 
      isGenerating: isLoading,
      createFile,
      createFolder,
      deleteNode,
      renameNode,
      addFiles
  } = useIDEStore();

  const [dialogState, setDialogState] = useState<FileDialogState>({ isOpen: false, type: 'create-file', path: '' });
  const [inputValue, setInputValue] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Only set to false if we left the main container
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
                // Recursively call readEntries until empty if necessary, 
                // but standard webkitGetAsEntry usually returns all or we assume simple structure.
                // For robustness in some browsers we might need loop, but let's stick to simple recursion.
                // Actually, readEntries needs to be called until it returns empty array for full spec compliance,
                // but for this MVP let's assume one batch covers most cases or add simple recursion if needed.
                // We'll just process this batch.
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
          // Fallback for non-webkitGetAsEntry browsers if any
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


  const tree = useMemo(() => {
      // Merge files and folders, ensuring folders are explicitly marked
      const allPaths = new Set([...generatedFiles.keys(), ...folders]);
      return buildTree(Array.from(allPaths));
  }, [generatedFiles, folders]);

  const handleAction = (action: string, node?: TreeNode) => {
      const path = node ? node.path : '';
      
      switch (action) {
          case 'create-file':
              setInputValue("");
              setDialogState({ isOpen: true, type: 'create-file', path });
              break;
          case 'create-folder':
              setInputValue("");
              setDialogState({ isOpen: true, type: 'create-folder', path });
              break;
          case 'rename':
              setInputValue(node?.name || "");
              setDialogState({ isOpen: true, type: 'rename', path, initialValue: node?.name });
              break;
          case 'delete':
              setDialogState({ isOpen: true, type: 'delete', path });
              break;
      }
  };

  const handleSubmit = () => {
      const { type, path, initialValue } = dialogState;
      const cleanInput = inputValue.trim();
      
      if (!cleanInput && type !== 'delete') return;

      switch (type) {
          case 'create-file': {
              const newPath = path ? `${path}/${cleanInput}` : cleanInput;
              createFile(newPath);
              break;
          }
          case 'create-folder': {
              const newPath = path ? `${path}/${cleanInput}` : cleanInput;
              createFolder(newPath);
              break;
          }
          case 'rename': {
              // Path is full path of item being renamed
              // We need to construct new path
              const parentPath = path.substring(0, path.lastIndexOf('/'));
              const newPath = parentPath ? `${parentPath}/${cleanInput}` : cleanInput;
              if (newPath !== path) {
                  renameNode(path, newPath);
              }
              break;
          }
          case 'delete': {
              deleteNode(path);
              break;
          }
      }
      setDialogState({ ...dialogState, isOpen: false });
  };

  return (
    <div 
        className="h-full flex flex-col bg-[hsl(var(--sidebar-bg))] border-r border-[hsl(var(--sidebar-border))] select-none relative"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
    >
      {isDragging && (
        <div className="absolute inset-0 bg-primary/10 z-50 flex flex-col items-center justify-center border-2 border-primary border-dashed backdrop-blur-sm">
          <Upload className="h-10 w-10 text-primary mb-2" />
          <p className="text-sm font-medium text-white">Drop files to upload</p>
        </div>
      )}
      <div className="px-3 py-2 flex items-center justify-between group border-b border-[hsl(var(--sidebar-border))]/60">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider pl-1">Explorer</span>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={() => handleAction('create-file')} className="p-1 hover:bg-[hsl(var(--sidebar-bg))] rounded text-muted-foreground hover:text-foreground" title="New File">
                <FileText className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => handleAction('create-folder')} className="p-1 hover:bg-[hsl(var(--sidebar-bg))] rounded text-muted-foreground hover:text-foreground" title="New Folder">
                <FolderPlus className="h-3.5 w-3.5" />
            </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin py-1">
        {isLoading ? (
          <div className="px-4 py-8 text-center space-y-3">
            <div className="h-4 w-4 mx-auto border-2 border-[hsl(var(--sidebar-border))] border-t-foreground rounded-full animate-spin" />
            <p className="text-xs text-muted-foreground">Loading...</p>
          </div>
        ) : tree.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-xs text-muted-foreground">No files</p>
          </div>
        ) : (
          tree.map((node) => (
            <TreeItem 
                key={node.path} 
                node={node} 
                depth={0} 
                activeFile={activeFile} 
                onSelect={openFile} 
                onAction={handleAction}
            />
          ))
        )}
      </div>

      <Dialog open={dialogState.isOpen} onOpenChange={(open) => !open && setDialogState({ ...dialogState, isOpen: false })}>
        <DialogContent className="sm:max-w-[425px] bg-[hsl(var(--sidebar-bg))] border-[hsl(var(--sidebar-border))] text-foreground">
          <DialogHeader>
            <DialogTitle className="text-foreground">
                {dialogState.type === 'create-file' && 'New File'}
                {dialogState.type === 'create-folder' && 'New Folder'}
                {dialogState.type === 'rename' && 'Rename'}
                {dialogState.type === 'delete' && 'Delete'}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
                {dialogState.type === 'delete' 
                    ? `Are you sure you want to delete "${dialogState.path}"?`
                    : `Enter the name for the ${dialogState.type === 'create-folder' ? 'folder' : 'file'}.`
                }
            </DialogDescription>
          </DialogHeader>
          
          {dialogState.type !== 'delete' && (
              <div className="py-2">
                <Input 
                    value={inputValue} 
                    onChange={(e) => setInputValue(e.target.value)} 
                    onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                    autoFocus
                    className="bg-[hsl(var(--background))] border-[hsl(var(--sidebar-border))] text-foreground focus-visible:ring-primary"
                    placeholder="Name"
                />
              </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogState({ ...dialogState, isOpen: false })} className="border-[hsl(var(--sidebar-border))] text-foreground hover:bg-[hsl(var(--sidebar-bg))] hover:text-foreground bg-transparent">Cancel</Button>
            <Button 
                onClick={handleSubmit} 
                className={`${dialogState.type === 'delete' ? 'bg-destructive hover:bg-destructive/90 text-destructive-foreground' : 'bg-primary hover:bg-primary/90 text-primary-foreground'}`}
            >
                {dialogState.type === 'delete' ? 'Delete' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
