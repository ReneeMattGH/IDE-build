import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity, Blocks, Box, Braces, Check, ChevronDown, ChevronRight, CircleDot,
  Code2, Copy, Database, Download, ExternalLink, FileCode2, FileJson, FileText,
  Folder, FolderOpen, GitBranch, Globe2, Hammer, Layers3, Loader2, Network,
  PanelBottomClose, PanelBottomOpen, Play, Rocket, Search, Server, Settings,
  ShieldCheck, Sparkles, TerminalSquare, TestTube2, Wallet, X, Zap,
} from "lucide-react";
import { MonacoEditor } from "@/components/MonacoEditor";
import { useIDEStore } from "@/store/ide-store";
import { BLOCKCHAIN_LABELS } from "@/lib/plugins/registry";
import { getChainMeta, type PrototypeSpec } from "@/lib/prototype-project";
import type { BlockchainId } from "@/lib/plugins/types";
import { toast } from "@/components/ui/sonner";

type WorkspaceView = "code" | "preview" | "architecture";

const chains: Array<{ id: BlockchainId; short: string; color: string }> = [
  { id: "ethereum", short: "ETH", color: "#7692f7" },
  { id: "base", short: "BASE", color: "#4585ff" },
  { id: "polygon", short: "POL", color: "#a481ff" },
  { id: "arbitrum", short: "ARB", color: "#55b4e9" },
  { id: "optimism", short: "OP", color: "#ff5d67" },
  { id: "solana", short: "SOL", color: "#53e2ad" },
  { id: "stellar", short: "XLM", color: "#e0e4ea" },
  { id: "sui", short: "SUI", color: "#6fc6f3" },
];

const presets = [
  "NFT ticket marketplace with creator royalties and event check-in",
  "Liquid staking dashboard with rewards, unstaking, and validator analytics",
  "DAO treasury with proposals, onchain voting, and member delegation",
  "Global checkout with payment links, invoices, and transaction history",
];

function fileIcon(path: string) {
  if (path.endsWith(".json")) return <FileJson size={13} className="file-json" />;
  if (/\.(ts|tsx|sol|rs|move)$/.test(path)) return <FileCode2 size={13} className="file-code" />;
  return <FileText size={13} />;
}

interface TreeNode { name: string; path: string; children?: TreeNode[] }

function buildTree(paths: string[]): TreeNode[] {
  const root: TreeNode[] = [];
  for (const path of paths) {
    let level = root;
    const parts = path.split("/");
    parts.forEach((part, index) => {
      const currentPath = parts.slice(0, index + 1).join("/");
      let node = level.find((item) => item.name === part);
      if (!node) {
        node = { name: part, path: currentPath, children: index < parts.length - 1 ? [] : undefined };
        level.push(node);
      }
      if (node.children) level = node.children;
    });
  }
  const order = (nodes: TreeNode[]) => nodes.sort((a, b) => Number(!a.children) - Number(!b.children) || a.name.localeCompare(b.name)).forEach((node) => node.children && order(node.children));
  order(root);
  return root;
}

function TreeItem({ node, depth, active, onOpen }: { node: TreeNode; depth: number; active: string | null; onOpen: (path: string) => void }) {
  const [expanded, setExpanded] = useState(depth < 1);
  if (node.children) {
    return <>
      <button className="tree-row" style={{ paddingLeft: 10 + depth * 14 }} onClick={() => setExpanded(!expanded)}>
        {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        {expanded ? <FolderOpen size={13} className="folder-icon" /> : <Folder size={13} className="folder-icon" />}
        <span>{node.name}</span>
      </button>
      {expanded && node.children.map((child) => <TreeItem key={child.path} node={child} depth={depth + 1} active={active} onOpen={onOpen} />)}
    </>;
  }
  return <button className={`tree-row ${active === node.path ? "active" : ""}`} style={{ paddingLeft: 22 + depth * 14 }} onClick={() => onOpen(node.path)}>
    {fileIcon(node.path)}<span>{node.name}</span>
  </button>;
}

function EmptyWorkspace({ onPreset }: { onPreset: (value: string) => void }) {
  return <div className="empty-workspace">
    <div className="empty-mark"><Blocks size={28} /></div>
    <p className="eyebrow">PROMPT TO PROTOCOL</p>
    <h1>Build the whole stack,<br />not just the contract.</h1>
    <p className="empty-copy">Describe an onchain product. Forge creates its smart contracts, API, application UI, deployment scripts, and typed bindings as one working project.</p>
    <div className="suggestion-grid">
      {presets.map((preset, index) => <button key={preset} onClick={() => onPreset(preset)}><span>0{index + 1}</span>{preset}</button>)}
    </div>
  </div>;
}

function AppPreview({ spec, network, connected, onConnect }: { spec: PrototypeSpec; network: string; connected: boolean; onConnect: () => void }) {
  const [actionDone, setActionDone] = useState(false);
  const [activity, setActivity] = useState(["Contract indexed", "Dashboard synchronized", "RPC health checked"]);
  const actionLabel = spec.kind === "staking" ? "Stake assets" : spec.kind === "dao" ? "Create proposal" : spec.kind === "marketplace" ? "Explore listings" : "New transaction";
  const runAction = () => {
    if (!connected) return onConnect();
    setActionDone(true);
    setActivity((items) => [`${actionLabel} submitted`, ...items]);
    toast.success("Transaction submitted", { description: "0x8f4…3a91" });
  };
  return <div className="preview-shell" style={{ "--project-accent": spec.accent } as React.CSSProperties}>
    <div className="preview-browserbar"><div className="browser-dots"><i /><i /><i /></div><div className="browser-url"><ShieldCheck size={12} /> localhost:4173</div><ExternalLink size={14} /></div>
    <div className="dapp-preview">
      <header><div className="preview-brand"><div>{spec.name.slice(0, 1)}</div><span>{spec.name}</span></div><nav><button>Overview</button><button>Activity</button><button>Protocol</button></nav><button className="wallet-button" onClick={onConnect}><Wallet size={14} />{connected ? "0x71F…9C2" : "Connect wallet"}</button></header>
      <main>
        <section className="preview-hero"><div><p className="live-label"><i /> LIVE ON {BLOCKCHAIN_LABELS[spec.chain].toUpperCase()} {network.toUpperCase()}</p><h2>{spec.description}</h2><p>Verified contracts, realtime indexer data, and wallet-native actions in one interface.</p></div><button className="primary-action" onClick={runAction}>{actionDone ? <Check size={16} /> : <Zap size={16} />}{actionDone ? "Transaction submitted" : actionLabel}</button></section>
        <section className="metric-row">{spec.stats.map((stat) => <article key={stat.label}><p>{stat.label}</p><strong>{stat.value}</strong><span>{stat.delta}</span></article>)}</section>
        <section className="preview-grid"><article className="activity-panel"><div className="panel-heading"><div><p>PROTOCOL ACTIVITY</p><h3>Recent events</h3></div><Activity size={18} /></div>{activity.map((item, index) => <div className="event-row" key={`${item}-${index}`}><div className="event-icon"><Box size={14} /></div><div><strong>{item}</strong><span>{index === 0 ? "just now" : `${index * 3 + 2} min ago`}</span></div><code>0x{(9201 + index * 113).toString(16)}…{(712 + index * 8).toString(16)}</code></div>)}</article><article className="contract-panel"><p>SMART CONTRACT</p><h3>{spec.contractName}</h3><div className="contract-state"><div><span>Network</span><strong>{BLOCKCHAIN_LABELS[spec.chain]}</strong></div><div><span>Status</span><strong className="verified"><Check size={12} /> Verified</strong></div><div><span>Events indexed</span><strong>48,291</strong></div></div><button onClick={() => toast.success("Address copied")}>0x71f4...8a2c <Copy size={13} /></button></article></section>
      </main>
    </div>
  </div>;
}

function ArchitectureView({ spec }: { spec: PrototypeSpec }) {
  const meta = getChainMeta(spec.chain);
  const layers = [
    { icon: Code2, title: "Frontend", subtitle: "React + TypeScript", detail: "Wallet-aware dashboard and transaction flows", color: "#7aa7ff" },
    { icon: Server, title: "Backend", subtitle: "Express API", detail: "REST endpoints, event indexing, validation", color: "#f0b65a" },
    { icon: Blocks, title: "Contracts", subtitle: `${meta.language} + ${meta.framework}`, detail: `${spec.contractName} with typed ABI`, color: "#49d5b1" },
    { icon: Database, title: "Data", subtitle: "RPC + Event indexer", detail: "Realtime chain state and activity history", color: "#ef7c8e" },
  ];
  return <div className="architecture-view"><div className="architecture-head"><p className="eyebrow">GENERATED SYSTEM</p><h2>{spec.name} architecture</h2><span>Every layer shares generated types and environment configuration.</span></div><div className="architecture-flow">{layers.map(({ icon: Icon, ...layer }, index) => <div className="arch-wrap" key={layer.title}><article><div className="arch-icon" style={{ color: layer.color, background: `${layer.color}16` }}><Icon size={20} /></div><p>{layer.title}</p><strong>{layer.subtitle}</strong><span>{layer.detail}</span><div><Check size={12} /> Ready</div></article>{index < layers.length - 1 && <div className="flow-line"><ChevronRight size={16} /></div>}</div>)}</div><div className="architecture-details"><div><Network size={16} /><span>Target network</span><strong>{BLOCKCHAIN_LABELS[spec.chain]} testnet</strong></div><div><Braces size={16} /><span>Generated files</span><strong>11 production files</strong></div><div><ShieldCheck size={16} /><span>Contract checks</span><strong>Passed</strong></div></div></div>;
}

function ConsolePanel({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { terminalOutput, clearTerminalOutput, buildStatus } = useIDEStore();
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [terminalOutput]);
  return <section className={`studio-console ${collapsed ? "collapsed" : ""}`}><div className="console-head"><div><button className="console-tab active"><TerminalSquare size={13} /> Terminal</button><button className="console-tab"><CircleDot size={13} /> Problems <span>0</span></button><button className="console-tab"><TestTube2 size={13} /> Tests</button></div><div><span className={`build-state ${buildStatus}`}><i /> {buildStatus === "building" ? "Building" : buildStatus === "success" ? "Build passed" : "Idle"}</span><button title="Clear console" onClick={clearTerminalOutput}><X size={14} /></button><button title={collapsed ? "Open panel" : "Close panel"} onClick={onToggle}>{collapsed ? <PanelBottomOpen size={14} /> : <PanelBottomClose size={14} />}</button></div></div>{!collapsed && <div className="console-body"><p><span className="prompt-mark">forge</span> ~/workspace <span className="branch-mark">git:(main)</span></p>{terminalOutput.length === 0 ? <p className="muted-line">Ready. Generate a project to see build output.</p> : terminalOutput.map((line, index) => <p key={index} className={line.includes("success") ? "success-line" : ""}>{line}</p>)}<div ref={endRef} /></div>}</section>;
}

function BuilderPanel({ view, onView, onPreset }: { view: WorkspaceView; onView: (view: WorkspaceView) => void; onPreset: (value: string) => void }) {
  const { userPrompt, setUserPrompt, selectedBlockchain, setSelectedBlockchain, generateApp, isGenerating, generationStatus, chatMessages, prototypeSpec, deployPrototype, buildStatus } = useIDEStore();
  const [showChains, setShowChains] = useState(false);
  const selected = chains.find((chain) => chain.id === selectedBlockchain) || chains[1];
  return <aside className="builder-panel"><div className="builder-heading"><div><Sparkles size={15} /><strong>Forge AI</strong><span>BUILDER</span></div><button title="Builder settings"><Settings size={15} /></button></div><div className="builder-scroll"><section className="builder-intro"><p>What are we building?</p><span>Describe the product and Forge will create every layer.</span></section><section className="prompt-box"><textarea value={userPrompt} onChange={(event) => setUserPrompt(event.target.value)} placeholder="Build an NFT marketplace with creator royalties, collection analytics, and wallet checkout..." onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void generateApp(); } }} /><div className="prompt-tools"><div className="chain-picker"><button onClick={() => setShowChains(!showChains)}><i style={{ background: selected.color }} />{selected.short}<ChevronDown size={12} /></button>{showChains && <div className="chain-menu">{chains.map((chain) => <button key={chain.id} onClick={() => { setSelectedBlockchain(chain.id); setShowChains(false); }}><i style={{ background: chain.color }} /><span>{BLOCKCHAIN_LABELS[chain.id]}</span>{selectedBlockchain === chain.id && <Check size={13} />}</button>)}</div>}</div><span>⌘ ↵</span></div></section><button className="generate-button" disabled={isGenerating || !userPrompt.trim()} onClick={() => void generateApp()}>{isGenerating ? <Loader2 className="spin" size={15} /> : <Sparkles size={15} />}{isGenerating ? generationStatus : prototypeSpec ? "Build next iteration" : "Generate full-stack app"}</button><div className="quick-prompts"><p>START WITH A TEMPLATE</p>{presets.slice(0, 3).map((preset) => <button key={preset} onClick={() => onPreset(preset)}><span>{preset}</span><ChevronRight size={13} /></button>)}</div>{isGenerating && <div className="build-progress"><div><Loader2 className="spin" size={14} /><strong>{generationStatus}</strong></div><div className="progress-track"><i /></div><span>Generating production-ready files...</span></div>}{prototypeSpec && !isGenerating && <><section className="build-summary"><div><Check size={14} /><strong>Latest build ready</strong><span>{prototypeSpec.name}</span></div><div className="summary-grid"><button onClick={() => onView("preview")}><Globe2 size={16} /><span>Preview</span></button><button onClick={() => onView("architecture")}><Layers3 size={16} /><span>Architecture</span></button><button onClick={() => void deployPrototype()} disabled={buildStatus === "building"}><Rocket size={16} /><span>Deploy</span></button></div></section><section className="generated-stack"><p>GENERATED STACK</p>{[[Code2, "Frontend", "React + wagmi"], [Server, "Backend", "Express + REST"], [Blocks, "Contract", getChainMeta(prototypeSpec.chain).language], [Database, "Indexer", "Realtime events"]].map(([Icon, title, value]) => { const LayerIcon = Icon as typeof Code2; return <div key={String(title)}><LayerIcon size={14} /><span>{String(title)}</span><strong>{String(value)}</strong><Check size={12} /></div>; })}</section></>}{chatMessages.length > 1 && <section className="iteration-log"><p>RECENT ITERATIONS</p>{chatMessages.filter((message) => message.role === "user").slice(-3).reverse().map((message) => <button key={message.id} onClick={() => setUserPrompt(message.content)}><GitBranch size={12} /><span>{message.content}</span></button>)}</section>}</div><div className="builder-footer"><span><i /> AI generator online</span><span>Local prototype</span></div></aside>;
}

export function BlockchainStudio() {
  const { generatedFiles, activeFile, openTabs, openFile, closeTab, updateFileContent, prototypeSpec, selectedBlockchain, network, setNetwork, deployedAddress } = useIDEStore();
  const [view, setView] = useState<WorkspaceView>("code");
  const [consoleCollapsed, setConsoleCollapsed] = useState(false);
  const [connected, setConnected] = useState(false);
  const [explorerOpen, setExplorerOpen] = useState(true);
  const tree = useMemo(() => buildTree(Array.from(generatedFiles.keys())), [generatedFiles]);
  const activeContent = activeFile ? generatedFiles.get(activeFile) : undefined;
  const selectPreset = (value: string) => { useIDEStore.getState().setUserPrompt(value); };
  const exportProject = () => {
    const blob = new Blob([JSON.stringify(Object.fromEntries(generatedFiles), null, 2)], { type: "application/json" });
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `${prototypeSpec?.name || "forge-project"}.json`; link.click(); URL.revokeObjectURL(link.href);
    toast.success("Project exported");
  };
  return <div className="studio-root">
    <header className="studio-topbar"><div className="topbar-brand"><div className="brand-mark"><Blocks size={18} /></div><strong>FORGE</strong><span>AI</span><i /></div><div className="project-crumb"><Box size={13} /><span>{prototypeSpec?.name || "untitled-project"}</span><span className="crumb-sep">/</span><strong>{activeFile?.split("/").pop() || "workspace"}</strong></div><div className="topbar-actions"><div className="network-toggle"><button className={network === "testnet" ? "active" : ""} onClick={() => setNetwork("testnet")}>Testnet</button><button className={network === "mainnet" ? "active" : ""} onClick={() => setNetwork("mainnet")}>Mainnet</button></div><button className="icon-action" title="Export project" onClick={exportProject} disabled={!prototypeSpec}><Download size={15} /></button><button className="wallet-top" onClick={() => setConnected(!connected)}><Wallet size={14} />{connected ? "0x71F…9C2" : "Connect"}</button></div></header>
    <div className={`studio-grid ${explorerOpen ? "" : "explorer-closed"}`}>
      <nav className="activity-rail"><div><button className={explorerOpen ? "active" : ""} title="Explorer" onClick={() => setExplorerOpen(!explorerOpen)}><FileText size={19} /></button><button title="Search"><Search size={19} /></button><button title="Source control"><GitBranch size={19} /><span className="rail-badge">2</span></button><button title="Contracts" onClick={() => setView("architecture")}><Blocks size={19} /></button><button title="Network"><Network size={19} /></button></div><div><button title="Settings"><Settings size={19} /></button></div></nav>
      {explorerOpen && <aside className="file-explorer"><div className="explorer-heading"><span>EXPLORER</span><button title="Collapse explorer" onClick={() => setExplorerOpen(false)}><ChevronDown size={14} /></button></div><div className="workspace-name"><ChevronDown size={12} /><strong>{(prototypeSpec?.name || "FORGE WORKSPACE").toUpperCase()}</strong></div><div className="file-tree">{tree.length ? tree.map((node) => <TreeItem key={node.path} node={node} depth={0} active={activeFile} onOpen={(path) => { openFile(path); setView("code"); }} />) : <div className="tree-empty"><FolderOpen size={22} /><span>Files appear after generation</span></div>}</div><div className="explorer-section"><ChevronRight size={12} /> OUTLINE</div><div className="explorer-section"><ChevronRight size={12} /> CONTRACTS</div></aside>}
      <main className="workspace"><div className="workspace-toolbar"><div className="view-tabs"><button className={view === "code" ? "active" : ""} onClick={() => setView("code")}><Code2 size={14} /> Code</button><button className={view === "preview" ? "active" : ""} onClick={() => setView("preview")} disabled={!prototypeSpec}><Globe2 size={14} /> Preview {prototypeSpec && <i />}</button><button className={view === "architecture" ? "active" : ""} onClick={() => setView("architecture")} disabled={!prototypeSpec}><Layers3 size={14} /> Architecture</button></div><div className="workspace-actions"><span className={`chain-chip chain-${selectedBlockchain}`}><i />{selectedBlockchain ? BLOCKCHAIN_LABELS[selectedBlockchain] : "Select chain"}</span>{deployedAddress && <span className="deployed-chip"><Check size={11} /> Deployed</span>}<button title="Run preview" onClick={() => setView("preview")} disabled={!prototypeSpec}><Play size={14} /></button></div></div>
        {view === "code" && <div className="editor-zone"><div className="editor-tabs">{openTabs.map((tab) => <button key={tab} className={tab === activeFile ? "active" : ""} onClick={() => openFile(tab)}>{fileIcon(tab)}<span>{tab.split("/").pop()}</span><X size={12} onClick={(event) => { event.stopPropagation(); closeTab(tab); }} /></button>)}</div><div className="editor-body">{activeFile && activeContent !== undefined ? <MonacoEditor path={activeFile} content={activeContent} onChange={(value) => void updateFileContent(activeFile, value || "")} /> : <EmptyWorkspace onPreset={selectPreset} />}</div></div>}
        {view === "preview" && prototypeSpec && <AppPreview spec={prototypeSpec} network={network} connected={connected} onConnect={() => setConnected(true)} />}
        {view === "architecture" && prototypeSpec && <ArchitectureView spec={prototypeSpec} />}
        <ConsolePanel collapsed={consoleCollapsed} onToggle={() => setConsoleCollapsed(!consoleCollapsed)} />
      </main>
      <BuilderPanel view={view} onView={setView} onPreset={selectPreset} />
    </div>
    <footer className="studio-status"><div><span><GitBranch size={11} /> main*</span><span><Check size={11} /> 0 errors</span><span><Hammer size={11} /> {prototypeSpec ? "Build ready" : "Awaiting prompt"}</span></div><div><span>{selectedBlockchain ? BLOCKCHAIN_LABELS[selectedBlockchain] : "No chain"}</span><span>{network}</span><span>TypeScript</span><span>UTF-8</span></div></footer>
  </div>;
}
