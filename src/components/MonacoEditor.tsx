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
    case 'move': return 'move'; // move is with aptos so it would require custom language fixings, complete aptos before you start to work with move.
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

    editor.addAction({
      id: "save-file",
      label: "Save File",
      contextMenuGroupId: "navigation",
      contextMenuOrder: 2,
      keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS],
      run: (ed) => {
        const value = ed.getValue();
        void useIDEStore.getState().saveFile(path, value);
      },
    });
    
    monaco.editor.defineTheme('chainforge-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '444444', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'c084fc' },
        { token: 'string', foreground: '86efac' },
        { token: 'number', foreground: 'fb923c' },
        { token: 'type', foreground: '67e8f9' },
        { token: 'function', foreground: 'e2e8f0' },
        { token: 'variable', foreground: 'e2e8f0' },
      ],
      colors: {
        'editor.background': '#000000',
        'editor.foreground': '#e2e8f0',
        'editor.lineHighlightBackground': '#0f0f0f',
        'editor.selectionBackground': '#8b5cf630',
        'editor.inactiveSelectionBackground': '#8b5cf615',
        'editorLineNumber.foreground': '#2a2a2a',
        'editorLineNumber.activeForeground': '#555555',
        'editorCursor.foreground': '#8b5cf6',
        'editor.findMatchBackground': '#8b5cf640',
        'editorGutter.background': '#000000',
        'editorWidget.background': '#0f0f0f',
        'editorWidget.border': '#1c1c1c',
        'editorSuggestWidget.background': '#0f0f0f',
        'editorSuggestWidget.border': '#1c1c1c',
        'editorSuggestWidget.selectedBackground': '#1a1a1a',
      }
    });
    monaco.editor.setTheme('chainforge-dark');
  };

  return (
    <Editor
      height="100%"
      defaultLanguage="typescript"
      language={getLanguage(path)}
      path={path}
      value={content}
      theme="chainforge-dark"
      onChange={onChange}
      onMount={handleEditorDidMount}
      options={{
        fontSize: 13,
        fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
        fontLigatures: true,
        lineHeight: 22,
        letterSpacing: 0.3,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        renderLineHighlight: 'line',
        lineNumbers: 'on',
        lineNumbersMinChars: 3,
        glyphMargin: false,
        folding: true,
        padding: { top: 16, bottom: 16 },
        smoothScrolling: true,
        cursorBlinking: 'smooth',
        cursorSmoothCaretAnimation: 'on',
        renderWhitespace: 'none',
        bracketPairColorization: { enabled: true },
        guides: { bracketPairs: true },
        overviewRulerBorder: false,
        hideCursorInOverviewRuler: true,
        scrollbar: {
          vertical: 'auto',
          horizontal: 'auto',
          verticalScrollbarSize: 4,
          horizontalScrollbarSize: 4
        }
      }}
    />
  );
}
