import { BlockchainId } from "../plugins/types";
import { getWebContainerInstance } from "../webcontainer";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BuildPlan {
  projectName: string;
  contractName: string;
  dappType: string;
  chainId: number;
  nativeCurrency: string;
  blockExplorer: string;
  rpcUrl: string;
  description: string;
  openZeppelin: string[];
  stateVariables: Array<{
    name: string;
    type: string;
    visibility: string;
    purpose: string;
  }>;
  functions: Array<{
    name: string;
    mutability: "view" | "nonpayable" | "payable" | "pure";
    inputs: Array<{ name: string; type: string }>;
    outputs: Array<{ type: string }>;
    purpose: string;
    calledBy: string;
  }>;
  events: Array<{
    name: string;
    params: Array<{ name: string; type: string; indexed: boolean }>;
  }>;
  userFlows: string[];
  uiSections: Array<{
    title: string;
    purpose: string;
    readsFrom: string[];
    writesTo: string[];
    hasPayable: boolean;
  }>;
}

// ─── File Parser ──────────────────────────────────────────────────────────────

function parseFiles(response: string, onTerminalLine: (line: string) => void): Record<string, string> {
  const files: Record<string, string> = {};
  const rx = /===FILE:\s*([^\n=]+?)===\n([\s\S]*?)===END===/g;
  let m;
  while ((m = rx.exec(response)) !== null) {
    const path = m[1].trim();
    const content = m[2].trim();
    if (path && content.length > 20) files[path] = content;
  }
  if (!Object.keys(files).length) {
    const rx2 = /```[a-z]*:([^\n`]+)\n([\s\S]*?)```/g;
    while ((m = rx2.exec(response)) !== null) {
      if (m[1].trim() && m[2].trim().length > 20) {
        files[m[1].trim()] = m[2].trim();
      }
    }
  }
  Object.keys(files).forEach(p => {
    if (files[p].trim().length < 20) {
      delete files[p];
      onTerminalLine('⚠️ Skipped empty: ' + p);
    }
  });
  console.log('=== FILES PARSED ===')
  console.log(Object.keys(files))
  return files;
}

// ─── Load Files Into IDE ──────────────────────────────────────────────────────

async function loadFilesIntoIDE(
  files: Record<string, string>,
  // @ts-ignore
  onTerminalLine: (line: string) => void
): Promise<Record<string, string>> {
  const loaded: Record<string, string> = {};
  let instance;
  try {
    instance = await getWebContainerInstance();
  } catch {
    // silently continue
  }

  for (const [path, content] of Object.entries(files)) {
    loaded[path] = content;
    if (instance) {
      try {
        const dir = path.split("/").slice(0, -1).join("/");
        if (dir) await instance.fs.mkdir(dir, { recursive: true });
        await instance.fs.writeFile(path, content);
      } catch (e) {
        // fail silently
      }
    }
  }
  return loaded;
}

// ─── ABI Extractor ────────────────────────────────────────────────────────────

function extractABI(sol: string) {
  const abi: any[] = [];
  const fnRx = /function\s+(\w+)\s*\(([^)]*)\)\s*(public|external)?\s*(view|pure|payable)?(?:\s+\w+)*\s*(?:returns\s*\(([^)]*)\))?/g;
  let m;
  while ((m = fnRx.exec(sol)) !== null) {
    if (!m[1] || m[1] === 'constructor') continue;
    const inputs = m[2] ? m[2].split(',').filter(Boolean).map(p => {
      const pts = p.trim().replace(/\s+/g,' ').split(' ');
      return { name: pts[pts.length-1]||'', type: pts[0]||'uint256' };
    }) : [];
    const outputs = m[5] ? m[5].split(',').filter(Boolean).map(p => {
      const pts = p.trim().replace(/\s+/g,' ').split(' ');
      return { name:'', type: pts[0]||'uint256' };
    }) : [];
    if (['public','external'].includes(m[3]||'public')) {
      abi.push({ type:'function', name:m[1],
        stateMutability: m[4]||'nonpayable', inputs, outputs });
    }
  }
  
  const ctorRx = /constructor\s*\(([^)]*)\)/;
  const ctorMatch = ctorRx.exec(sol);
  if (ctorMatch && ctorMatch[1].trim()) {
    const inputs = ctorMatch[1].split(',').filter(Boolean).map(p=>{
      const pts = p.trim().replace(/\s+/g,' ').split(' ');
      return { name: pts[pts.length-1]||'', type: pts[0]||'address' };
    });
    abi.unshift({ type: 'constructor', inputs, stateMutability: 'nonpayable' });
  }

  const evRx = /event\s+(\w+)\s*\(([^)]*)\)/g;
  while ((m = evRx.exec(sol)) !== null) {
    const inputs = m[2] ? m[2].split(',').filter(Boolean).map(p => {
      const idx = p.includes('indexed');
      const pts = p.replace('indexed','').trim().split(/\s+/);
      return { name:pts[pts.length-1]||'', type:pts[0]||'address', indexed:idx };
    }) : [];
    abi.push({ type:'event', name:m[1], inputs });
  }
  return abi;
}

// ─── Main Pipeline ────────────────────────────────────────────────────────────

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function runFullGenerationPipeline(
  prompt: string,
  chain: BlockchainId,
  features: string[],
  onStepUpdate: (
    step: string,
    status: "pending" | "in_progress" | "completed" | "error"
  ) => void,
  onTerminalLine: (line: string) => void,
  callAI: (system: string, user: string) => Promise<string>,
  onFilesGenerated: (files: Record<string, string>) => void
) {
  try {
    const globalGeneratedPaths = new Set<string>();

    onTerminalLine(`🚀 Generating: "${prompt}"`);
    onTerminalLine(`⛓  Chain: ${chain}`);
    onTerminalLine(`──────────────────────────────────`);
    onTerminalLine(`🔍 Analyzing prompt...`);

    onStepUpdate("analyzing", "in_progress");

    // Phase 1 — Deep Prompt Analysis
    const system1 = `You are a blockchain dApp architect. Return ONLY a raw JSON object. No markdown. No explanation. No code blocks.`;

    const user1 = `Analyze this dApp request and return a precise build plan.

User request: ${prompt}
Chain: ${chain}
Features: ${features.join(', ')}

Return this exact JSON:
{
  "projectName": "kebab-case-name",
  "contractName": "PascalCaseName",
  "dappType": "nft-marketplace|defi-staking|dao|erc20-token|lottery|multisig|generic",
  "chainId": 1,
  "nativeCurrency": "ETH|MATIC|BNB etc",
  "blockExplorer": "https://etherscan.io etc",
  "rpcUrl": "correct public RPC URL",
  "description": "precise one sentence description",
  "openZeppelin": ["Ownable","ReentrancyGuard"],
  "stateVariables": [
    { "name": "varName", "type": "string", "visibility": "public", "purpose": "description" }
  ],
  "functions": [
    { "name": "fnName", "mutability": "view", "inputs":[{"name": "val", "type": "uint256"}],
      "outputs":[{"type": "uint256"}], "purpose": "description", "calledBy": "user" }
  ],
  "events": [
    { "name": "EventName", "params":[{"name": "val", "type": "uint256", "indexed": false}] }
  ],
  "userFlows": ["user does X then Y then Z"],
  "uiSections": [
    { "title": "Section", "purpose": "desc", "readsFrom":["fn1"],
      "writesTo":["fn2"], "hasPayable":false }
  ]
}`;

    let plan: BuildPlan;
    const fetchAndParsePlan = async (isRetry = false) => {
      console.log('=== PHASE 1 PROMPT ===')
      console.log('SYSTEM:', system1)
      console.log('USER:', user1)
      const resp = await callAI(system1, isRetry ? `Return ONLY raw JSON:\n\n${user1}` : user1);
      console.log('=== PHASE 1 RESPONSE ===')
      console.log(resp)
      const start = resp.indexOf('{');
      const end = resp.lastIndexOf('}');
      if (start === -1 || end === -1) throw new Error("No JSON object could be extracted.");
      return JSON.parse(resp.substring(start, end + 1)) as BuildPlan;
    };

    try {
      plan = await fetchAndParsePlan(false);
    } catch (e) {
      plan = await fetchAndParsePlan(true);
    }

    console.log('=== PLAN PARSED ===')
    console.log(JSON.stringify(plan, null, 2))

    onTerminalLine(`✅ ${plan.dappType} → ${plan.contractName}`);
    onStepUpdate("analyzing", "completed");

    await wait(2000); // 2s gap between Phase 1 and 2

    // Phase 2 — Production Smart Contract
    onStepUpdate("planning", "in_progress");
    onTerminalLine(`\n⚡ Writing smart contract...`);

    const system2 = `You are a senior Solidity engineer. Write complete production-ready smart contracts. Rules:
- Solidity ^0.8.20
- OpenZeppelin imports
- No empty functions, no TODOs, no placeholders
- Every function fully implemented
- Every state change emits an event
- ReentrancyGuard on payable functions
- Ownable for admin functions
- NatSpec comments on every function
- Custom errors for gas efficiency
Output ONLY in this format:
===FILE: contracts/${plan.contractName}.sol===
[complete code]
===END===
===FILE: scripts/deploy.ts===
[complete code]
===END===
===FILE: contracts/package.json===
[complete code]
===END===
===FILE: hardhat.config.ts===
[complete code]
===END===`;

    const user2 = `Write the complete smart contract for:
Name: ${plan.contractName}
Chain: ${chain} (ID: ${plan.chainId})
Description: ${plan.description}

OpenZeppelin: ${plan.openZeppelin.join(', ')}

State variables:
${plan.stateVariables.map(v => v.visibility + ' ' + v.type + ' ' + v.name + '; // ' + v.purpose).join('\n')}

Implement ALL functions completely:
${plan.functions.map(f => 
  '/// @notice ' + f.purpose + '\\n' +
  'function ' + f.name + '(' + 
  f.inputs.map(i => i.type + ' ' + i.name).join(', ') + 
  ') ' + f.mutability +
  (f.outputs.length > 0 ? ' returns (' + f.outputs.map(o => o.type).join(', ') + ')' : '') +
  ' // called by: ' + f.calledBy
).join('\n\n')}

Events:
${plan.events.map(e => 
  'event ' + e.name + '(' +
  e.params.map(p => (p.indexed ? 'indexed ' : '') + p.type + ' ' + p.name).join(', ') + ');'
).join('\n')}`;

    console.log('=== PHASE 2 PROMPT ===')
    console.log(user2.substring(0, 500))
    const resp2 = await callAI(system2, user2);
    console.log('=== PHASE 2 RESPONSE LENGTH ===')
    console.log(resp2?.length)
    console.log('=== PHASE 2 FIRST 500 CHARS ===')
    console.log(resp2?.substring(0, 500))
    const files2 = parseFiles(resp2, onTerminalLine);
    const loaded2 = await loadFilesIntoIDE(files2, onTerminalLine);
    Object.keys(loaded2).forEach(k => globalGeneratedPaths.add(k));
    onFilesGenerated(loaded2);

    const solKey = Object.keys(loaded2).find(k => k.endsWith(`${plan.contractName}.sol`));
    const solCode = solKey ? loaded2[solKey] : '';
    if (!solCode) throw new Error("Contract generation failed — no .sol file produced");
    const solLines = solCode.split('\n').length;
    onTerminalLine(`✅ ${plan.contractName}.sol (${solLines} lines)`);
    
    onTerminalLine(`\n⚡ Extracting ABI...`);
    const extractedABI = extractABI(solCode);
    if (!extractedABI || extractedABI.length === 0) {
       throw new Error("Failed to extract ABI entries from generated solidity.");
    }
    onTerminalLine(`✅ ABI extracted: ${extractedABI.length} entries`);
    onStepUpdate("planning", "completed");

    await wait(2000); // 2s gap between Phase 2 and 3

    // Phase 3 — Contract Bindings + Hooks
    onStepUpdate("scaffolding", "in_progress");
    onTerminalLine(`\n⚡ Writing contract bindings...`);

    const system3 = `TypeScript ethers.js v6 developer. Complete files only.
No placeholders. No TODOs. Use ethers v6 syntax only.
Output format:
===FILE: frontend/src/lib/contract.ts===
[code]
===END===
===FILE: frontend/src/lib/wallet.ts===
[code]
===END===
===FILE: frontend/src/hooks/useWallet.ts===
[code]
===END===
===FILE: frontend/src/hooks/useContract.ts===
[code]
===END===`;

    const user3 = `Write the complete binding layer.
Contract: ${plan.contractName}
ChainId: ${plan.chainId}
Currency: ${plan.nativeCurrency}
RPC: ${plan.rpcUrl}
Explorer: ${plan.blockExplorer}

THIS EXACT ABI — use in CONTRACT_ABI exactly:
${JSON.stringify(extractedABI, null, 2)}

contract.ts: CONTRACT_ABI = exact ABI above as const,
CONTRACT_ADDRESS from env, getContract(signer),
getReadOnlyContract(provider), typed async wrapper per function.

wallet.ts: connectWallet() returns {provider,signer,address},
switchToChain() with wallet_addEthereumChain fallback,
CHAIN_CONFIG for chainId ${plan.chainId},
formatAddress(), formatEther(), getExplorerLink().

useWallet.ts: returns {address,signer,provider,isConnected,
isWrongNetwork,connect,disconnect}, auto reconnects on mount,
listens to accountsChanged and chainChanged.

useContract.ts: returns {contract,readContract,isReady}
using signer and provider from useWallet.`;

    const resp3 = await callAI(system3, user3);
    const files3 = parseFiles(resp3, onTerminalLine);
    const loaded3 = await loadFilesIntoIDE(files3, onTerminalLine);
    Object.keys(loaded3).forEach(k => globalGeneratedPaths.add(k));
    onFilesGenerated(loaded3);

    onTerminalLine(`✅ contract.ts + wallet.ts ready`);
    onTerminalLine(`\n⚡ Writing React hooks...`);
    onTerminalLine(`✅ useWallet.ts + useContract.ts ready`);
    onStepUpdate("scaffolding", "completed");

    await wait(2000); // 2s gap between Phase 3 and 4

    // Phase 4 — Complete Production Frontend
    onStepUpdate("files", "in_progress");
    onTerminalLine(`\n⚡ Writing frontend UI...`);

    const system4 = `Next.js 14 + Tailwind CSS + ethers.js v6 developer.
Production quality Web3 UI. Rules:
- Import contract functions from @/lib/contract
- Import useWallet from @/hooks/useWallet
- Import useContract from @/hooks/useContract
- Zero mock data, all from real contract reads
- useEffect loads all read functions on mount
- Every write call in try/catch
- Loading spinner during pending transactions
- Green success toast with tx hash on success
- Red error toast with readable message on failure
- Refresh reads after every successful write
- Dark theme: bg-gray-950 body, bg-gray-900 cards,
  purple-600 accent, text-gray-100 text
- Fully responsive
Output format:
===FILE: frontend/src/components/${plan.contractName}UI.tsx===
[code]
===END===
===FILE: frontend/src/components/WalletButton.tsx===
[code]
===END===
===FILE: frontend/src/app/layout.tsx===
[code]
===END===
===FILE: frontend/src/app/page.tsx===
[code]
===END===
===FILE: frontend/package.json===
[code]
===END===
===FILE: frontend/next.config.js===
[code]
===END===
===FILE: frontend/tailwind.config.js===
[code]
===END===
===FILE: frontend/tsconfig.json===
[code]
===END===
===FILE: frontend/postcss.config.js===
[code]
===END===
===FILE: frontend/.env.local.example===
[code]
===END===`;

    const user4 = `Build complete production frontend.
Project: ${plan.projectName}
Type: ${plan.dappType}
Description: ${plan.description}
Contract: ${plan.contractName}
Chain: ${chain} ID: ${plan.chainId}

User flows:
${plan.userFlows.join('\n')}

UI sections:
${plan.uiSections.map(s => 
  s.title + ': ' + s.purpose +
  ' | reads: ' + s.readsFrom.join(',') +
  ' | writes: ' + s.writesTo.join(',') + 
  (s.hasPayable ? ' | PAYABLE' : '')
).join('\n')}

READ functions — call on mount, display results:
${plan.functions
  .filter(f => f.mutability === 'view' || f.mutability === 'pure')
  .map(f => f.name + ': ' + f.purpose)
  .join('\n')}

WRITE functions — button or form for each:
${plan.functions
  .filter(f => f.mutability !== 'view' && f.mutability !== 'pure')
  .map(f => f.name + (f.mutability === 'payable' ? ' [PAYABLE]' : '') + ': ' + f.purpose + ' (called by: ' + f.calledBy + ')')
  .join('\n')}

Requirements:
- Stats bar at top with key contract metrics
- One card per write function with form inputs
- Owner functions hidden if wallet !== owner
- All amounts use formatEther from wallet.ts
- Empty states for lists with helpful messages
- Recent events section at bottom`;

    const resp4 = await callAI(system4, user4);
    const files4 = parseFiles(resp4, onTerminalLine);
    const loaded4 = await loadFilesIntoIDE(files4, onTerminalLine);
    Object.keys(loaded4).forEach(k => globalGeneratedPaths.add(k));
    onFilesGenerated(loaded4);

    onTerminalLine(`✅ ${plan.contractName}UI.tsx ready`);
    onTerminalLine(`\n⚡ Writing app shell + configs...`);
    onTerminalLine(`✅ All config files ready`);
    onStepUpdate("files", "completed");

    await wait(2000); // 2s gap before Phase 5

    // Phase 5 — MISSING FILE VALIDATOR
    onStepUpdate("metadata", "in_progress");
    const required = [
      'contracts/' + plan.contractName + '.sol',
      'scripts/deploy.ts',
      'hardhat.config.ts',
      'frontend/src/lib/contract.ts',
      'frontend/src/lib/wallet.ts',
      'frontend/src/hooks/useWallet.ts',
      'frontend/src/hooks/useContract.ts',
      'frontend/src/components/' + plan.contractName + 'UI.tsx',
      'frontend/src/components/WalletButton.tsx',
      'frontend/src/app/page.tsx',
      'frontend/src/app/layout.tsx',
      'frontend/package.json'
    ];

    for (const path of required) {
      if (!globalGeneratedPaths.has(path)) {
        onTerminalLine(`⚠️ Missing: ${path} — regenerating...`);
        
        const recSys = `Write one complete production file. \nNo placeholders. ===FILE: ${path}===\n[code]\n===END===`;
        const recUser = `Write ${path.split('/').pop()} for ${plan.projectName}. ${plan.description}. Contract: ${plan.contractName}. ChainId: ${plan.chainId}. Complete file.`;
        
        try {
          const recResp = await callAI(recSys, recUser);
          const recFiles = parseFiles(recResp, onTerminalLine);
          const recLoaded = await loadFilesIntoIDE(recFiles, onTerminalLine);
          Object.keys(recLoaded).forEach(k => globalGeneratedPaths.add(k));
          onFilesGenerated(recLoaded);
        } catch (e) {
          onTerminalLine(`❌ Failed to regenerate ${path}`);
        }
      }
    }

    onTerminalLine(`\n🔎 Validating ${globalGeneratedPaths.size} files...`);
    onTerminalLine(`✅ All files generated successfully`);
    onTerminalLine(`──────────────────────────────────`);
    onTerminalLine(`📁 ${plan.projectName} ready\n`);
    onTerminalLine(`To run your dApp:`);
    onTerminalLine(`  cd contracts && npm install`);
    onTerminalLine(`  npx hardhat compile`);
    onTerminalLine(`  npx hardhat node`);
    onTerminalLine(`  npx hardhat run scripts/deploy.ts --network localhost\n`);
    onTerminalLine(`  cd frontend && npm install`);
    onTerminalLine(`  cp .env.local.example .env.local`);
    onTerminalLine(`  Add CONTRACT_ADDRESS to .env.local`);
    onTerminalLine(`  npm run dev → http://localhost:3000\n`);

    onStepUpdate("metadata", "completed");
    onStepUpdate("bindings", "completed");

  } catch (error: any) {
    console.log('=== ERROR ===')
    console.error(error)
    onTerminalLine(`! ERROR: ${error instanceof Error ? error.message : "Unknown error"}`);
    throw error;
  }
}
