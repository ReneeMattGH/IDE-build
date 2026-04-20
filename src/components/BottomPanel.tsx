
import { useIDEStore } from "@/store/ide-store";
import { Terminal as TerminalComponent } from "./Terminal";
import { Terminal, AlertCircle, MessageSquare, Bug, History, Monitor, X, Trash2 } from "lucide-react";
import * as React from "react";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

type Tab = "terminal" | "preview" | "problems" | "output" | "debug";

export function BottomPanel() {
  const [activeTab, setActiveTab] = useState<Tab>("terminal");
  const { previewUrl } = useIDEStore();
  const lastPreviewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!previewUrl) {
      lastPreviewUrlRef.current = null;
      return;
    }
    if (previewUrl === lastPreviewUrlRef.current) return;
    lastPreviewUrlRef.current = previewUrl;
    if (activeTab === "terminal") {
      setActiveTab("preview");
    }
  }, [previewUrl, activeTab]);

  const tabs = [
    { id: "terminal", label: "Terminal", icon: Terminal },
    { id: "preview", label: "Preview", icon: Monitor },
    { id: "problems", label: "Problems", icon: AlertCircle, count: 0 },
    { id: "output", label: "Output", icon: MessageSquare },
    { id: "debug", label: "Debug Console", icon: Bug },
  ];

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '260px',
      background: 'var(--bg-base)',
      borderTop: '1px solid var(--border-primary)',
      overflow: 'hidden',
      flexShrink: 0
    }}>
      {/* Tab Header */}
      <div style={{
        height: '36px',
        borderBottom: '1px solid var(--border-secondary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        background: 'var(--bg-base)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', height: '100%', gap: '4px' }}>
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <div 
                key={tab.id}
                onClick={() => setActiveTab(tab.id as Tab)}
                style={{
                  fontSize: 'var(--font-size-sm)',
                  color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '0 12px',
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  borderBottom: isActive ? '2px solid var(--accent-purple)' : '2px solid transparent',
                  transition: 'all 0.1s ease',
                  fontWeight: isActive ? 500 : 400
                }}
                className="hover:text-[var(--text-primary)]"
              >
                {tab.label}
              </div>
            );
          })}
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', paddingRight: '12px' }}>
            <button title="Clear Console" className="hover:text-[var(--text-primary)] transition-colors">
              <Trash2 className="h-4 w-4 cursor-pointer" />
            </button>
            <button title="Close Panel" className="hover:text-[var(--text-primary)] transition-colors">
              <X className="h-4 w-4 cursor-pointer" />
            </button>
        </div>
      </div>

      {/* Panel Content */}
      <div style={{ flex: 1, overflow: 'hidden', background: '#000000' }}>
        <AnimatePresence mode="wait">
          {activeTab === "terminal" && (
            <div key="terminal" className="h-full">
              <TerminalComponent />
            </div>
          )}
          
          {activeTab === "preview" && (
            <div key="preview" className="h-full flex flex-col">
              {previewUrl ? (
                <iframe 
                  src={previewUrl} 
                  style={{ width: '100%', height: '100%', border: 'none' }}
                  title="Project Preview"
                />
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-[var(--text-muted)] gap-3">
                  <Monitor className="h-8 w-8 opacity-20" />
                  <p className="text-xs">Start a server to preview</p>
                </div>
              )}
            </div>
          )}

          {(activeTab === "problems" || activeTab === "output" || activeTab === "debug") && (
            <div key="empty" className="flex items-center justify-center h-full text-[var(--text-muted)] text-[11px] font-medium opacity-50">
              No content to display
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
