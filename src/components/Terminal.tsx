import { useEffect, useRef } from 'react';
import { Terminal as XTerm } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';
import { useIDEStore } from '@/store/ide-store';
import { getWebContainerInstance, mapToFileSystemTree } from '@/lib/webcontainer';
import { WebContainer, WebContainerProcess } from '@webcontainer/api';

export function Terminal() {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const loadedRef = useRef(false);
  const terminalOutputIndexRef = useRef(0);

  const { terminalOutput } = useIDEStore();

  useEffect(() => {
    if (!terminalRef.current || loadedRef.current) return;
    loadedRef.current = true;
    
    const {
      generatedFiles,
      refreshFileSystem,
      setPreviewUrl,
      setBuildStatus,
      addTerminalOutput,
    } = useIDEStore.getState();

    // Poll for file changes every 5s
    const pollInterval = setInterval(() => {
        refreshFileSystem();
    }, 5000);

    const term = new XTerm({
      theme: {
        background: '#161b22',
        foreground: '#c9d1d9',
        cursor: '#c9d1d9',
        selectionBackground: '#1f6feb',
        black: '#0d1117',
        red: '#ff7b72',
        green: '#3fb950',
        yellow: '#d29922',
        blue: '#58a6ff',
        magenta: '#bc8cff',
        cyan: '#39c5cf',
        white: '#b1bac4',
        brightBlack: '#6e7681',
        brightRed: '#ffa198',
        brightGreen: '#56d364',
        brightYellow: '#e3b341',
        brightBlue: '#79c0ff',
        brightMagenta: '#d2a8ff',
        brightCyan: '#56d4dd',
        brightWhite: '#f0f6fc',
      },
      fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
      fontSize: 13,
      lineHeight: 1.4,
      cursorBlink: true,
      cursorStyle: 'block',
      allowTransparency: true,
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(terminalRef.current);
    fitAddon.fit();
    xtermRef.current = term;

    term.writeln('\x1b[33mBooting WebContainer...\x1b[0m');

    let shellProcess: WebContainerProcess | null = null;

    async function startShell() {
      try {
        const webContainer = await getWebContainerInstance();

        webContainer.on("server-ready", (port, url) => {
          setPreviewUrl(url);
          setBuildStatus("success");
          term.writeln(`\r\n\x1b[32mDev server ready at ${url}\x1b[0m`);
          addTerminalOutput(`Dev server ready at ${url}`);
        });
        
        // Mount initial files if empty (simple check)
        // In a real app we'd check if we need to hydrate. 
        // For now, we mount whatever is in the store.
        const fileTree = mapToFileSystemTree(generatedFiles);
        await webContainer.mount(fileTree);

        term.writeln('\x1b[32m✔ WebContainer booted.\x1b[0m');
        term.writeln('Welcome to \x1b[1;36mCode Weaver\x1b[0m. Real terminal ready.');

        const shell = await webContainer.spawn('jsh', {
            terminal: {
                cols: term.cols,
                rows: term.rows,
            }
        });
        shellProcess = shell;

        shell.output.pipeTo(new WritableStream({
          write(data) {
            term.write(data);
            // Optional: persist output to store if needed for restoration
            // addTerminalOutput(data); 
          }
        }));

        const input = shell.input.getWriter();
        term.onData((data) => {
          input.write(data);
        });

        // Handle resize
        window.addEventListener('resize', () => {
            fitAddon.fit();
            shell.resize({
                cols: term.cols,
                rows: term.rows
            });
        });

      } catch (err: unknown) {
        console.error('WebContainer failed to boot:', err);
        const message = err instanceof Error ? err.message : 'Unknown error';
        term.writeln(`\x1b[31mFailed to boot WebContainer: ${message}\x1b[0m`);
        term.writeln('Ensure you are using a compatible browser (Chrome/Edge) and serving with correct headers.');
      }
    }

    startShell();

    return () => {
      clearInterval(pollInterval);
      if (shellProcess) {
        shellProcess.kill();
      }
      term.dispose();
    };
  }, []);

  useEffect(() => {
    const term = xtermRef.current;
    if (!term) return;
    const startIndex = terminalOutputIndexRef.current;
    if (terminalOutput.length <= startIndex) return;
    const newItems = terminalOutput.slice(startIndex);
    for (const line of newItems) {
      term.writeln(line);
    }
    terminalOutputIndexRef.current = terminalOutput.length;
  }, [terminalOutput]);

  return (
    <div 
        ref={terminalRef} 
        className="h-full w-full bg-[#161b22] pl-2 pt-2 overflow-hidden"
    />
  );
}
