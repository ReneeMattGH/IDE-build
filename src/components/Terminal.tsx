import * as React from "react";
import { useEffect, useRef } from "react";
import { Terminal as XTerm } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';
import { useIDEStore } from '@/store/ide-store';
import { getWebContainerInstance, mapToFileSystemTree } from '@/lib/webcontainer';
import { WebContainer } from '@webcontainer/api';
import type { WebContainerProcess } from '@webcontainer/api';
import { toast } from "@/components/ui/sonner";

function hslToRgb(h: number, s: number, l: number) {
  const sN = s / 100;
  const lN = l / 100;
  const c = (1 - Math.abs(2 * lN - 1)) * sN;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lN - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (h >= 0 && h < 60) {
    r = c;
    g = x;
  } else if (h >= 60 && h < 120) {
    r = x;
    g = c;
  } else if (h >= 120 && h < 180) {
    g = c;
    b = x;
  } else if (h >= 180 && h < 240) {
    g = x;
    b = c;
  } else if (h >= 240 && h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

function rgbToHex({ r, g, b }: { r: number; g: number; b: number }) {
  const toHex = (n: number) => n.toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function getCssHsl(varName: string) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  if (!raw) return null;
  const parts = raw.split(/\s+/);
  if (parts.length < 3) return null;
  const h = Number.parseFloat(parts[0]);
  const s = Number.parseFloat(parts[1].replace("%", ""));
  const l = Number.parseFloat(parts[2].replace("%", ""));
  if (!Number.isFinite(h) || !Number.isFinite(s) || !Number.isFinite(l)) return null;
  return { h, s, l };
}

function cssVarToHex(varName: string, fallback: string) {
  const hsl = getCssHsl(varName);
  if (!hsl) return fallback;
  return rgbToHex(hslToRgb(hsl.h, hsl.s, hsl.l));
}

function cssVarToRgba(varName: string, alpha: number, fallback: string) {
  const hsl = getCssHsl(varName);
  if (!hsl) return fallback;
  const { r, g, b } = hslToRgb(hsl.h, hsl.s, hsl.l);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function Terminal() {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const shellProcessRef = useRef<WebContainerProcess | null>(null);
  const terminalOutputIndexRef = useRef(0);

  const { terminalOutput } = useIDEStore();

  useEffect(() => {
    if (!terminalRef.current) return;
    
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
        background: "#000000",
        foreground: "#e2e8f0",
        cursor: "#8b5cf6",
        selectionBackground: "rgba(139, 92, 246, 0.3)",
        black: "#000000",
        red: '#ef4444',
        green: '#10b981',
        yellow: '#f59e0b',
        blue: '#8b5cf6',
        magenta: '#c084fc',
        cyan: '#67e8f9',
        white: '#e2e8f0',
        brightBlack: '#555555',
        brightRed: '#ef4444',
        brightGreen: '#10b981',
        brightYellow: '#f59e0b',
        brightBlue: '#8b5cf6',
        brightMagenta: '#c084fc',
        brightCyan: '#67e8f9',
        brightWhite: '#ffffff',
      },
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: 13,
      lineHeight: 1.6,
      cursorBlink: true,
      cursorStyle: 'bar',
      allowTransparency: false,
      letterSpacing: 0.3,
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(terminalRef.current);
    fitAddon.fit();
    xtermRef.current = term;
    fitAddonRef.current = fitAddon;

    term.writeln('\x1b[33mBooting WebContainer...\x1b[0m');

    let resizeHandler: (() => void) | null = null;

    async function startShell() {
      try {
        const webContainer = await getWebContainerInstance();

        webContainer.on("server-ready", (port, url) => {
          const existing = useIDEStore.getState().previewUrl;
          const localUrl = `http://localhost:${port}`;
          const next = existing ? (port === 3000 ? localUrl : existing) : localUrl;
          setPreviewUrl(next);
          setBuildStatus("success");
          term.writeln(`\r\n\x1b[32mDev server ready at ${localUrl}\x1b[0m`);
          addTerminalOutput(`Dev server ready at ${localUrl}`);
          toast.success("Dev server ready", { description: localUrl });
        });
        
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
        shellProcessRef.current = shell;

        shell.output.pipeTo(new WritableStream({
          write(data) {
            term.write(data);
          }
        }));

        shell.exit.then((code) => {
          if (code !== 0) {
            setBuildStatus("error");
            const message = `Terminal exited with code ${code}`;
            term.writeln(`\r\n\x1b[31m${message}\x1b[0m`);
            addTerminalOutput(message);
            toast.error("Terminal error", { description: message });
          }
        });

        const input = shell.input.getWriter();
        const disposable = term.onData((data) => {
          input.write(data);
        });

        resizeHandler = () => {
          fitAddon.fit();
          shell.resize({
            cols: term.cols,
            rows: term.rows,
          });
        };
        window.addEventListener("resize", resizeHandler);

        return () => disposable.dispose();
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        term.writeln(`\x1b[31mFailed to boot WebContainer: ${message}\x1b[0m`);
        toast.error("Terminal error", { description: message });
      }
    }

    const cleanupShell = startShell();

    return () => {
      clearInterval(pollInterval);
      if (resizeHandler) {
        window.removeEventListener("resize", resizeHandler);
      }
      cleanupShell.then(cleanup => cleanup?.()).catch(console.error);
      if (shellProcessRef.current) {
        shellProcessRef.current.kill();
      }
      term.dispose();
      xtermRef.current = null;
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
        style={{
          height: '100%',
          width: '100%',
          background: '#000000',
          padding: '12px 16px',
          overflow: 'hidden'
        }}
    />
  );
}
