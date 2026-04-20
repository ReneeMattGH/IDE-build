import { FileText, Folder, ChevronRight, ChevronDown, FileJson, FileCode2, FileType, Book, FolderOpen, Plus, FolderPlus, Trash2, Edit2, MoreVertical, Search, RefreshCcw } from "lucide-react";
import * as React from "react";
import { useState, useMemo, useEffect } from "react";
import { useIDEStore } from "@/store/ide-store";
import { motion, AnimatePresence } from "framer-motion";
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
    case "sol": 
      return <span style={{ color: '#8b5cf6', fontSize: '14px', lineHeight: 1 }}>◆</span>;
    case "ts": case "tsx": case "js": case "jsx": 
      return <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#60a5fa' }} />;
    case "json": 
      return <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#fbbf24' }} />;
    case "md": 
      return <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#888888' }} />;
    default: 
      return <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#444444' }} />;
  }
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

  useEffect(() => {
      if (activeFile?.startsWith(node.path + "/")) {
          setOpen(true);
      }
  }, [activeFile, node.path]);

  const itemClass = isActive 
    ? "bg-[var(--bg-selected)] text-[var(--text-primary)]" 
    : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]";

  if (node.isDir) {
    return (
      <div className="select-none flex flex-col items-stretch">
        <ContextMenu>
            <ContextMenuTrigger>
                <div
                  onClick={() => setOpen(!open)}
                  className={`w-full flex items-center gap-2 transition-all duration-100 ease-in whitespace-nowrap overflow-hidden text-ellipsis cursor-pointer group relative ${itemClass}`}
                  style={{
                    padding: `3px 14px 3px calc(14px + ${depth * 12}px)`,
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 500,
                    borderRadius: 0,
                  }}
                >
                  <span style={{ color: '#888888', fontSize: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '12px', flexShrink: 0 }}>
                    {open ? '▾' : '▸'}
                  </span>
                  
                  <span className="flex-1 truncate text-left">{node.name}</span>
                  
                  <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity absolute right-2">
                    <button
                      type="button"
                      className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                      title="New File"
                      onClick={(e) => { e.stopPropagation(); onAction('create-file', node); }}
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                      title="New Folder"
                      onClick={(e) => { e.stopPropagation(); onAction('create-folder', node); }}
                    >
                      <FolderPlus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
            </ContextMenuTrigger>
            <ContextMenuContent className="w-48 bg-card/95 backdrop-blur-md border-border shadow-2xl">
                <ContextMenuItem className="gap-2 text-xs" onClick={() => onAction('create-file', node)}>
                    <Plus className="h-3.5 w-3.5" /> New File
                </ContextMenuItem>
                <ContextMenuItem className="gap-2 text-xs" onClick={() => onAction('create-folder', node)}>
                    <FolderPlus className="h-3.5 w-3.5" /> New Folder
                </ContextMenuItem>
                <ContextMenuSeparator className="bg-border/50" />
                <ContextMenuItem className="gap-2 text-xs" onClick={() => onAction('rename', node)}>
                    <Edit2 className="h-3.5 w-3.5" /> Rename
                </ContextMenuItem>
                <ContextMenuItem className="gap-2 text-xs text-destructive focus:text-destructive" onClick={() => onAction('delete', node)}>
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                </ContextMenuItem>
            </ContextMenuContent>
        </ContextMenu>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="overflow-hidden relative"
            >
              {/* Vertical line for hierarchy */}
              <div 
                className="absolute left-0 top-0 bottom-0 w-[1px] bg-[var(--border-subtle)]" 
                style={{ marginLeft: `calc(14px + ${depth * 12}px + 5px)` }} 
              />
              {node.children.map((child) => (
                <TreeItem 
                    key={child.path} 
                    node={child} 
                    depth={depth + 1} 
                    activeFile={activeFile} 
                    onSelect={onSelect} 
                    onAction={onAction}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <ContextMenu>
        <ContextMenuTrigger>
            <div
              onClick={() => onSelect(node.path)}
              className={`w-full flex items-center gap-2 transition-all duration-100 ease-in whitespace-nowrap overflow-hidden text-ellipsis cursor-pointer relative ${itemClass}`}
              style={{
                padding: `3px 14px 3px calc(14px + ${depth * 12}px)`,
                fontSize: 'var(--font-size-sm)',
                borderRadius: 0,
              }}
            >
              <div className="flex items-center justify-center w-3 shrink-0">
                  {getFileIcon(node.name)}
              </div>
              <span className="flex-1 truncate text-left">{node.name}</span>
            </div>
        </ContextMenuTrigger>
        <ContextMenuContent className="w-48 bg-card/95 backdrop-blur-md border-border shadow-2xl">
            <ContextMenuItem className="gap-2 text-xs" onClick={() => onAction('rename', node)}>
                <Edit2 className="h-3.5 w-3.5" /> Rename
            </ContextMenuItem>
            <ContextMenuSeparator className="bg-border/50" />
            <ContextMenuItem className="gap-2 text-xs text-destructive focus:text-destructive" onClick={() => onAction('delete', node)}>
                <Trash2 className="h-3.5 w-3.5" /> Delete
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

  const [searchQuery, setSearchQuery] = useState("");
  const [dialogState, setDialogState] = useState<FileDialogState>({ isOpen: false, type: 'create-file', path: '' });
  const [inputValue, setInputValue] = useState("");

  const tree = useMemo(() => {
    const paths = Array.from(new Set([...generatedFiles.keys(), ...folders]));
    const filteredPaths = searchQuery 
      ? paths.filter(p => p.toLowerCase().includes(searchQuery.toLowerCase()))
      : paths;
    
    const root: TreeNode[] = [];
    const sortedPaths = filteredPaths.sort();
    
    for (const filePath of sortedPaths) {
      const parts = filePath.split("/").filter(Boolean);
      let current = root;
      for (let i = 0; i < parts.length; i++) {
        const name = parts[i];
        const isLast = i === parts.length - 1;
        const partialPath = parts.slice(0, i + 1).join("/");
        
        let node = current.find((n) => n.name === name);
        if (!node) {
          node = { name, path: partialPath, isDir: !isLast, children: [] };
          current.push(node);
        }
        if (!isLast) node.isDir = true;
        current = node.children;
      }
    }
    
    const sortNodes = (nodes: TreeNode[]) => {
        nodes.sort((a, b) => {
            if (a.isDir === b.isDir) return a.name.localeCompare(b.name);
            return a.isDir ? -1 : 1;
        });
        nodes.forEach(n => sortNodes(n.children));
    };
    sortNodes(root);
    return root;
  }, [generatedFiles, folders, searchQuery]);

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
      const { type, path } = dialogState;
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
    <div className="flex flex-col h-full bg-[var(--bg-sidebar)]" style={{ borderRight: '1px solid var(--border-primary)', padding: 0, overflowY: 'auto' }}>
      
      {/* Header section (project name / logo area) */}
      <div style={{
          padding: '16px 14px 12px',
          borderBottom: '1px solid var(--border-secondary)',
          fontSize: 'var(--font-size-sm)',
          fontWeight: 600,
          color: 'var(--text-primary)',
          letterSpacing: '0.02em',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
      }}>
          <div style={{ width: '16px', height: '16px', backgroundColor: 'var(--accent-purple)', borderRadius: '4px' }} />
          <span>code-weaver</span>
      </div>

      {/* Section label (EXPLORER text) */}
      <div style={{
          fontSize: '10px',
          fontWeight: 600,
          color: 'var(--text-muted)',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          padding: '12px 14px 6px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
      }}>
          <span>EXPLORER</span>
          <div className="flex items-center gap-1">
             <button title="New File" onClick={() => handleAction('create-file')} className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors">
               <Plus className="h-3 w-3" />
             </button>
             <button title="New Folder" onClick={() => handleAction('create-folder')} className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors">
               <FolderPlus className="h-3 w-3" />
             </button>
          </div>
      </div>

      {/* Search Input */}
      {/* (Skipped rendering search to focus strictly on requested layout rules) */}

      {/* File Tree */}
      <div className="flex-1 overflow-x-hidden overflow-y-auto scrollbar-thin">
        {isLoading ? (
          <div className="px-4 py-8 text-center space-y-3">
            <div className="h-4 w-4 mx-auto border-2 border-[var(--border-primary)] border-t-[var(--accent-purple)] rounded-full animate-spin" />
            <p className="text-xs text-[var(--text-muted)]">Loading...</p>
          </div>
        ) : tree.length > 0 ? (
          <div className="py-1">
            {tree.map((node) => (
              <TreeItem 
                key={node.path} 
                node={node} 
                depth={0} 
                activeFile={activeFile} 
                onSelect={openFile} 
                onAction={handleAction}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-40 text-[var(--text-muted)] gap-2">
            <span className="text-[11px]">No files found</span>
          </div>
        )}
      </div>

      {/* Dialogs */}
      <Dialog open={dialogState.isOpen} onOpenChange={(open) => !open && setDialogState({ ...dialogState, isOpen: false })}>
        <DialogContent className="bg-card/95 backdrop-blur-xl border-border shadow-2xl max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              {dialogState.type === 'create-file' && "Create New File"}
              {dialogState.type === 'create-folder' && "Create New Folder"}
              {dialogState.type === 'rename' && "Rename Item"}
              {dialogState.type === 'delete' && "Delete Item"}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground text-sm">
              {dialogState.type === 'delete' 
                ? `Are you sure you want to delete ${dialogState.path}? This action cannot be undone.`
                : "Enter the name for the new item."}
            </DialogDescription>
          </DialogHeader>
          
          {dialogState.type !== 'delete' && (
            <div className="py-4">
              <Input 
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Name..."
                className="bg-background/50 border-border focus:ring-primary/20"
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              />
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setDialogState({ ...dialogState, isOpen: false })}>Cancel</Button>
            <Button 
              variant={dialogState.type === 'delete' ? 'destructive' : 'default'}
              onClick={handleSubmit}
              className={dialogState.type !== 'delete' ? "bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20" : ""}
            >
              {dialogState.type === 'delete' ? "Delete" : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
