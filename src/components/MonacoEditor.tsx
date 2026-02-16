import Editor, { OnMount } from "@monaco-editor/react";
import { useRef } from "react";
import { useIDEStore } from "@/store/ide-store";

interface MonacoEditorProps {
  path: string;
  content: string;
  onChange?: (value: string | undefined) => void;
  language?: string;
}

function getLanguage(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'ts': case 'tsx': return 'typescript';
    case 'js': case 'jsx': return 'javascript';
    case 'json': return 'json';
    case 'css': return 'css';
    case 'html': return 'html';
    case 'md': return 'markdown';
    case 'sol': return 'solidity';
    case 'rs': return 'rust';
    case 'move': return 'move'; // Might need custom language def
    default: return 'plaintext';
  }
}

export function MonacoEditor({ path, content, onChange }: MonacoEditorProps) {
  const editorRef = useRef(null);
  const { setActiveAiAssist } = useIDEStore();

  const handleEditorDidMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    
    // Add "AI Assist" Action
    editor.addAction({
        id: 'ai-assist-action',
        label: 'AI Assist: Modify Selection',
        contextMenuGroupId: 'navigation',
        contextMenuOrder: 1,
        keybindings: [
            monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyK
        ],
        run: (ed) => {
            const selection = ed.getSelection();
            if (selection && !selection.isEmpty()) {
                const selectedText = ed.getModel()?.getValueInRange(selection);
                if (selectedText) {
                    setActiveAiAssist({
                        path,
                        selection: selectedText,
                        range: selection
                    });
                }
            }
        }
    });
    
    // GitHub Dark Dimmed / Modern Editor Theme
    monaco.editor.defineTheme('github-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#0d1117',
        'editor.foreground': '#c9d1d9',
        'editor.lineHighlightBackground': '#161b22', // Subtle highlight
        'editorCursor.foreground': '#58a6ff', // GitHub Blue cursor
        'editorIndentGuide.background': '#30363d',
        'editorIndentGuide.activeBackground': '#8b949e',
        'editorLineNumber.foreground': '#6e7681',
        'editor.selectionBackground': '#1f6feb40',
      }
    });
    monaco.editor.setTheme('github-dark');
  };

  return (
    <Editor
      height="100%"
      defaultLanguage="typescript"
      language={getLanguage(path)}
      path={path} // Important for model URI and intellisense isolation
      value={content}
      theme="github-dark"
      onChange={onChange}
      onMount={handleEditorDidMount}
      options={{
        minimap: { enabled: true, scale: 0.75, renderCharacters: false },
        fontSize: 14,
        lineNumbers: "on",
        scrollBeyondLastLine: false,
        automaticLayout: true,
        padding: { top: 16, bottom: 16 },
        fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
        fontLigatures: true,
        cursorBlinking: "smooth",
        cursorSmoothCaretAnimation: "on",
        smoothScrolling: true,
        renderLineHighlight: "all",
        scrollbar: {
            vertical: 'visible',
            horizontal: 'visible',
            useShadows: false,
            verticalScrollbarSize: 10,
            horizontalScrollbarSize: 10
        }
      }}
    />
  );
}
