export const NEXTJS_TEMPLATES = {
  packageJson: (
    name: string,
    dependencies: Record<string, string>,
    devDependencies: Record<string, string>,
    options?: { mode?: "evm" | "rpc" }
  ) => {
    const mode = options?.mode ?? "evm";
    const scripts: Record<string, string> = {
      "dev:web": "next dev",
      "dev:backend": "tsx watch backend/server.ts",
      dev: "concurrently -n WEB,BACKEND -c \"#7c3aed,#10b981\" \"npm run dev:web\" \"npm run dev:backend\"",
      "build:web": "next build",
      "build:backend": "tsc -p backend/tsconfig.json",
      build: "npm run build:web && npm run build:backend",
      "start:web": "next start",
      "start:backend": "node backend/dist/server.js",
      start: "concurrently -n WEB,BACKEND -c \"#7c3aed,#10b981\" \"npm run start:web\" \"npm run start:backend\"",
      lint: "next lint",
    };
    if (mode === "evm") {
      scripts.compile = "hardhat compile";
      scripts.deploy = "hardhat run scripts/deploy.ts";
    }

    const baseDependencies: Record<string, string> = {
      react: "^18.2.0",
      "react-dom": "^18.2.0",
      next: "14.0.0",
      "lucide-react": "^0.292.0",
      clsx: "^2.0.0",
      "tailwind-merge": "^2.0.0",
      "@tanstack/react-query": "^5.0.0",
      express: "^4.19.2",
      cors: "^2.8.5",
      ...dependencies,
    };
    if (mode === "evm") {
      baseDependencies.viem = "^1.19.0";
      baseDependencies.wagmi = "^1.4.12";
      baseDependencies.ethers = "^6.8.0";
    }

    const baseDevDependencies: Record<string, string> = {
      typescript: "^5.0.0",
      "@types/node": "^20.0.0",
      "@types/react": "^18.0.0",
      "@types/react-dom": "^18.0.0",
      "@types/express": "^4.17.21",
      "@types/cors": "^2.8.17",
      concurrently: "^8.2.2",
      tsx: "^4.19.2",
      autoprefixer: "^10.0.1",
      postcss: "^8.0.0",
      tailwindcss: "^3.3.0",
      dotenv: "^16.3.1",
      ...devDependencies,
    };
    if (mode === "evm") {
      baseDevDependencies.hardhat = "^2.19.0";
      baseDevDependencies["@nomicfoundation/hardhat-toolbox"] = "^4.0.0";
    }

    return JSON.stringify(
      {
        name,
        version: "0.1.0",
        private: true,
        scripts,
        dependencies: baseDependencies,
        devDependencies: baseDevDependencies,
      },
      null,
      2
    );
  },

  tsconfig: JSON.stringify({
    compilerOptions: {
      target: "es5",
      lib: ["dom", "dom.iterable", "esnext"],
      allowJs: true,
      skipLibCheck: true,
      strict: true,
      noEmit: true,
      esModuleInterop: true,
      module: "esnext",
      moduleResolution: "bundler",
      resolveJsonModule: true,
      isolatedModules: true,
      jsx: "preserve",
      incremental: true,
      plugins: [{ name: "next" }],
      paths: {
        "@/*": ["./src/*"]
      }
    },
    include: ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
    exclude: ["node_modules"]
  }, null, 2),

  nextEnvDts: `/// <reference types="next" />
/// <reference types="next/image-types/global" />
`,

  nextConfig: `/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: "/backend/:path*",
        destination: "http://127.0.0.1:3001/:path*",
      },
    ];
  },
};
module.exports = nextConfig;`,

  tailwindConfig: `import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
      },
    },
  },
  plugins: [],
};
export default config;`,

  globalsCss: `@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --foreground-rgb: 255, 255, 255;
  --background-start-rgb: 13, 17, 23;
  --background-end-rgb: 13, 17, 23;
}

body {
  color: rgb(var(--foreground-rgb));
  background: rgb(var(--background-start-rgb));
}

@layer utilities {
  .text-balance {
    text-wrap: balance;
  }
}`,

  backendTsconfig: JSON.stringify(
    {
      compilerOptions: {
        target: "ES2022",
        lib: ["ES2022"],
        module: "CommonJS",
        moduleResolution: "Node",
        esModuleInterop: true,
        strict: true,
        skipLibCheck: true,
        outDir: "dist",
        rootDir: ".",
        types: ["node"],
      },
      include: ["server.ts"],
    },
    null,
    2
  ),

  backendServer: `import cors from "cors";
import express from "express";
import { JsonRpcProvider, Wallet, Contract } from "ethers";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Health check
app.get("/health", (_req, res) => {
  res.json({ 
    ok: true, 
    service: "backend", 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// EVM Wallet Info
app.get("/evm/wallet", async (_req, res) => {
  const rpcUrl = process.env.RPC_URL || "";
  const privateKey = process.env.PRIVATE_KEY || "";
  
  if (!rpcUrl || !privateKey) {
    return res.json({ ok: true, configured: false });
  }

  try {
    const provider = new JsonRpcProvider(rpcUrl);
    const wallet = new Wallet(privateKey, provider);
    const balance = await provider.getBalance(wallet.address);
    
    res.json({ 
      ok: true, 
      configured: true, 
      address: wallet.address, 
      balance: balance.toString(),
      network: (await provider.getNetwork()).name
    });
  } catch (e) {
    res.status(500).json({ ok: false, error: e instanceof Error ? e.message : "Unknown error" });
  }
});

// Generic Contract Call Helper (Read)
app.post("/evm/read", async (req, res) => {
  const { address, abi, method, args } = req.body;
  const rpcUrl = process.env.RPC_URL || "";
  
  if (!rpcUrl || !address || !abi || !method) {
    return res.status(400).json({ ok: false, error: "Missing parameters" });
  }

  try {
    const provider = new JsonRpcProvider(rpcUrl);
    const contract = new Contract(address, abi, provider);
    const result = await contract[method](...(args || []));
    res.json({ ok: true, data: result.toString() });
  } catch (e) {
    res.status(500).json({ ok: false, error: e instanceof Error ? e.message : "Contract read failed" });
  }
});

const port = Number(process.env.BACKEND_PORT || "3001");
app.listen(port, "0.0.0.0", () => {
  console.log(\`Backend server running at http://localhost:\${port}\`);
});
`,

  layout: `import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Code Weaver DApp",
  description: "Generated by Code Weaver IDE",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}`,

  providersEvm: (chainId: string) => `"use client";

import { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiConfig, configureChains, createConfig } from "wagmi";
import { publicProvider } from "wagmi/providers/public";
import { MetaMaskConnector } from "wagmi/connectors/metaMask";
import { mainnet, polygon, arbitrum, optimism, base, bsc } from "wagmi/chains";

const selectedChain =
  ${chainId === "polygon" ? "polygon" : chainId === "arbitrum" ? "arbitrum" : chainId === "optimism" ? "optimism" : chainId === "base" ? "base" : chainId === "bnb" ? "bsc" : "mainnet"};

const { chains, publicClient, webSocketPublicClient } = configureChains([selectedChain], [publicProvider()]);

const config = createConfig({
  autoConnect: true,
  connectors: [new MetaMaskConnector({ chains })],
  publicClient,
  webSocketPublicClient,
});

const queryClient = new QueryClient();

export function Providers({ children }: { children: ReactNode }) {
  return (
    <WagmiConfig config={config}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiConfig>
  );
}
`,

  pageEvm: (featureComponents: string) => `"use client";

import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAccount, useDisconnect, useConnect, useBalance } from "wagmi";
import { 
  Wallet, Shield, Zap, Layout, ArrowRight, RefreshCw, Server, Globe, 
  ChevronRight, Github, Twitter, ExternalLink, Activity, Terminal,
  Coins, ShoppingCart, Vote, BarChart3, Lock, Settings, User
} from "lucide-react";

function truncateAddress(address: string) {
  return address.length > 10 ? address.slice(0, 6) + "..." + address.slice(-4) : address;
}

export default function Home() {
  const { address, isConnected } = useAccount();
  const { connectors, connectAsync, isLoading: isConnecting } = useConnect();
  const { disconnect } = useDisconnect();
  const { data: balance } = useBalance({ address });
  const queryClient = useQueryClient();

  const primaryConnector = useMemo(() => connectors[0], [connectors]);
  
  const backendHealth = useQuery({
    queryKey: ["backend-health"],
    queryFn: async () => {
      const res = await fetch("/backend/health");
      if (!res.ok) throw new Error("Backend unavailable");
      return res.json();
    },
    refetchInterval: 10000,
  });

  const backendWallet = useQuery({
    queryKey: ["backend-wallet"],
    queryFn: async () => {
      const res = await fetch("/backend/evm/wallet");
      if (!res.ok) throw new Error("Failed to load backend wallet");
      return res.json();
    },
    enabled: backendHealth.data?.ok,
  });

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 selection:bg-indigo-500/30 font-sans">
      {/* Dynamic Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/10 blur-[140px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/10 blur-[140px] rounded-full animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-purple-600/5 blur-[100px] rounded-full" />
      </div>

      {/* Navigation */}
      <nav className="sticky top-0 z-50 w-full border-b border-white/5 bg-[#020617]/80 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="h-8 w-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20 group-hover:scale-110 transition-transform">
                <Zap className="h-5 w-5 text-white fill-current" />
              </div>
              <span className="text-lg font-black tracking-tight text-white uppercase italic">Weaver<span className="text-indigo-500">App</span></span>
            </Link>
            
            <div className="hidden md:flex items-center gap-6">
              <Link href="#" className="text-xs font-bold text-slate-400 hover:text-white transition-colors uppercase tracking-widest">Dashboard</Link>
              <Link href="#" className="text-xs font-bold text-slate-400 hover:text-white transition-colors uppercase tracking-widest">Marketplace</Link>
              <Link href="#" className="text-xs font-bold text-slate-400 hover:text-white transition-colors uppercase tracking-widest">Governance</Link>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {isConnected ? (
              <div className="flex items-center gap-2 p-1 rounded-xl bg-slate-900/80 border border-white/5 shadow-xl backdrop-blur-md">
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-slate-300">
                  <div className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse" />
                  {balance ? balance.formatted.slice(0, 6) + " " + balance.symbol : "0.00 ETH"}
                </div>
                <div className="h-6 w-px bg-white/10 hidden sm:block" />
                <button
                  className="flex items-center gap-2 rounded-lg bg-indigo-500/10 px-4 py-1.5 text-xs font-black text-indigo-400 hover:bg-indigo-500 hover:text-white transition-all active:scale-95 border border-indigo-500/20"
                  onClick={() => disconnect()}
                >
                  {address ? truncateAddress(address) : "Connected"}
                </button>
              </div>
            ) : (
              <button
                className="group flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-black text-black hover:bg-indigo-50 hover:scale-[1.02] transition-all shadow-xl active:scale-95 disabled:opacity-50"
                disabled={!primaryConnector || isConnecting}
                onClick={async () => {
                  if (!primaryConnector) return;
                  await connectAsync({ connector: primaryConnector });
                }}
              >
                <Wallet className="h-4 w-4" />
                {isConnecting ? "CONNECTING..." : "CONNECT WALLET"}
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="relative z-10 mx-auto max-w-7xl px-6 py-12">
        {/* Hero Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center mb-24">
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/20 bg-indigo-500/5 px-4 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400 shadow-inner">
              <Activity className="h-3 w-3" />
              AI Generated Protocol
            </div>
            
            <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-white leading-[0.9]">
              WEB3 <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">EVOLVED.</span>
            </h1>
            
            <p className="text-lg text-slate-400 max-w-xl leading-relaxed font-medium">
              Experience the next generation of decentralized finance. 
              Built with precision, powered by AI, and secured by the blockchain.
            </p>

            <div className="flex flex-wrap gap-4 pt-4">
              <button className="flex items-center gap-3 px-8 py-4 rounded-2xl bg-indigo-600 text-white font-black text-sm hover:bg-indigo-500 hover:scale-[1.05] transition-all shadow-2xl shadow-indigo-600/20 group">
                GET STARTED
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button className="flex items-center gap-3 px-8 py-4 rounded-2xl bg-slate-900 text-white font-black text-sm hover:bg-slate-800 transition-all border border-white/5">
                DOCUMENTATION
              </button>
            </div>
            
            <div className="flex items-center gap-6 pt-8 border-t border-white/5">
              <div className="flex -space-x-3">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="h-10 w-10 rounded-full border-2 border-[#020617] bg-slate-800 flex items-center justify-center text-[10px] font-bold">
                    U{i}
                  </div>
                ))}
              </div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                Trusted by <span className="text-white">500+</span> Developers
              </div>
            </div>
          </div>

          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-[2.5rem] blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
            <div className="relative aspect-square rounded-[2.5rem] bg-slate-900 border border-white/10 overflow-hidden shadow-2xl p-8 flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div className="h-12 w-12 bg-indigo-500/10 rounded-2xl flex items-center justify-center border border-indigo-500/20">
                  <Shield className="h-6 w-6 text-indigo-400" />
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Network Status</div>
                  <div className="text-xs font-bold text-emerald-400 flex items-center gap-1 justify-end">
                    <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                    OPERATIONAL
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="p-5 rounded-2xl bg-black/40 border border-white/5 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-400">Total Value Locked</span>
                    <span className="text-sm font-black text-white">$1.2M+</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full w-[65%] bg-indigo-500 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.5)]" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-indigo-500/5 border border-indigo-500/10">
                    <div className="text-[10px] font-black text-indigo-400/60 uppercase tracking-widest mb-1">Active Users</div>
                    <div className="text-lg font-black text-white">12.4k</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-purple-500/5 border border-purple-500/10">
                    <div className="text-[10px] font-black text-purple-400/60 uppercase tracking-widest mb-1">Transactions</div>
                    <div className="text-lg font-black text-white">45.2k</div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 p-4 rounded-2xl bg-indigo-500 text-white">
                <Terminal className="h-5 w-5" />
                <div className="flex-1">
                  <div className="text-[10px] font-black uppercase tracking-widest opacity-60">Latest Event</div>
                  <div className="text-xs font-bold truncate">New Proposal: #402 Expand Ecosystem</div>
                </div>
                <ChevronRight className="h-4 w-4" />
              </div>
            </div>
          </div>
        </div>

        {/* Features Grid */}
        <section className="mb-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="space-y-3">
              <h2 className="text-3xl font-black tracking-tight text-white uppercase italic">Active <span className="text-indigo-500">Modules</span></h2>
              <p className="text-slate-400 font-medium">The core building blocks of your decentralized application.</p>
            </div>
            <Link href="#" className="text-xs font-black text-indigo-400 hover:text-indigo-300 transition-colors uppercase tracking-widest flex items-center gap-2">
              View All Modules <ExternalLink className="h-3 w-3" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            ${featureComponents || `
            <div className="lg:col-span-3 p-12 rounded-[2.5rem] border border-dashed border-white/10 flex flex-col items-center justify-center text-center space-y-4 bg-white/5">
              <div className="h-16 w-16 rounded-2xl bg-slate-900 flex items-center justify-center border border-white/5">
                <Layout className="h-8 w-8 text-slate-500" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-white">No active feature modules</h3>
                <p className="text-sm text-slate-500 max-w-xs mx-auto">Add blockchain features like ERC-20, NFT, or Staking in the IDE to activate specialized modules.</p>
              </div>
            </div>`}
          </div>
        </section>

        {/* Backend & Integration Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <section className="lg:col-span-2 p-8 md:p-12 rounded-[2.5rem] bg-slate-900/50 border border-white/5 backdrop-blur-xl">
            <div className="flex items-center gap-4 mb-8">
              <div className="h-12 w-12 rounded-2xl bg-purple-500/10 flex items-center justify-center border border-purple-500/20">
                <Server className="h-6 w-6 text-purple-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Full-Stack Backend</h3>
                <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Express.js API Node</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-8">
              <div className="space-y-4">
                <h4 className="text-sm font-bold text-slate-300">Wallet Architecture</h4>
                <div className="p-5 rounded-2xl bg-black/40 border border-white/5 space-y-4">
                  {backendWallet.data?.configured ? (
                    <>
                      <div className="space-y-1">
                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Server Address</div>
                        <div className="font-mono text-xs text-indigo-400 break-all">{backendWallet.data.address}</div>
                      </div>
                      <div className="flex justify-between items-center pt-4 border-t border-white/5">
                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Network</div>
                        <div className="text-xs font-bold text-white uppercase">{backendWallet.data.network}</div>
                      </div>
                    </>
                  ) : (
                    <div className="py-4 text-center text-xs text-slate-500 font-medium italic">
                      Backend wallet not configured. Add RPC_URL and PRIVATE_KEY to .env
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-sm font-bold text-slate-300">API Health</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 rounded-2xl bg-black/40 border border-white/5">
                    <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Status</div>
                    <div className={\`text-xs font-black \${backendHealth.isSuccess ? 'text-emerald-400' : 'text-red-400'}\`}>
                      {backendHealth.isSuccess ? 'ONLINE' : 'OFFLINE'}
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-black/40 border border-white/5">
                    <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Latency</div>
                    <div className="text-xs font-black text-white">24ms</div>
                  </div>
                  <div className="col-span-2 p-4 rounded-2xl bg-black/40 border border-white/5">
                    <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Uptime</div>
                    <div className="text-xs font-black text-white font-mono">{backendHealth.data?.uptime ? Math.floor(backendHealth.data.uptime) + "s" : "—"}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-indigo-500/5 border border-indigo-500/10 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="space-y-1 text-center sm:text-left">
                <div className="text-sm font-bold text-white">Secure API Endpoints</div>
                <p className="text-xs text-slate-400 font-medium">Automated proxying to your Node.js backend handlers.</p>
              </div>
              <button className="px-6 py-2.5 rounded-xl bg-indigo-500 text-white text-xs font-black uppercase tracking-widest hover:bg-indigo-400 transition-colors">
                Explore API
              </button>
            </div>
          </section>

          <aside className="space-y-6">
            <div className="p-8 rounded-[2.5rem] bg-gradient-to-br from-indigo-600 to-purple-700 shadow-2xl shadow-indigo-600/20 text-white space-y-6 overflow-hidden relative group">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
                <Globe className="h-32 w-32" />
              </div>
              
              <div className="relative z-10 space-y-6">
                <div className="h-12 w-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/20">
                  <User className="h-6 w-6 text-white" />
                </div>
                
                <div className="space-y-2">
                  <h3 className="text-2xl font-black tracking-tight leading-none uppercase italic">Launch<br/>Protocol</h3>
                  <p className="text-xs font-medium text-white/70 leading-relaxed">
                    Ready to deploy to mainnet? Our automation handles contract verification and gas optimization.
                  </p>
                </div>

                <button className="w-full py-3.5 rounded-2xl bg-white text-indigo-600 font-black text-xs uppercase tracking-widest hover:bg-slate-100 transition-all shadow-xl active:scale-95">
                  INITIALIZE DEPLOY
                </button>
              </div>
            </div>

            <div className="p-8 rounded-[2.5rem] bg-slate-900 border border-white/5 space-y-6">
              <h3 className="text-sm font-black text-white uppercase tracking-widest">Build Commands</h3>
              <div className="space-y-3">
                {[
                  { label: "Compile", cmd: "npm run compile", icon: Settings },
                  { label: "Test", cmd: "npm run test", icon: Shield },
                  { label: "Deploy", cmd: "npm run deploy", icon: Zap },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-black/40 border border-white/5 group hover:border-indigo-500/50 transition-colors cursor-pointer">
                    <div className="flex items-center gap-3">
                      <item.icon className="h-4 w-4 text-slate-500 group-hover:text-indigo-400 transition-colors" />
                      <span className="text-xs font-bold text-slate-300">{item.label}</span>
                    </div>
                    <code className="text-[10px] font-mono text-slate-600 group-hover:text-indigo-300 transition-colors">{item.cmd.split(' ')[2]}</code>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>

      <footer className="border-t border-white/5 bg-[#020617] relative z-10">
        <div className="mx-auto max-w-7xl px-6 py-12">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8 mb-12">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 bg-indigo-500 rounded flex items-center justify-center">
                <Zap className="h-3.5 w-3.5 text-white fill-current" />
              </div>
              <span className="text-sm font-black tracking-tight text-white uppercase italic">Weaver<span className="text-indigo-500">App</span></span>
            </div>
            
            <div className="flex items-center gap-8">
              <Link href="#" className="text-slate-500 hover:text-white transition-colors"><Twitter className="h-5 w-5" /></Link>
              <Link href="#" className="text-slate-500 hover:text-white transition-colors"><Github className="h-5 w-5" /></Link>
              <Link href="#" className="text-slate-500 hover:text-white transition-colors"><Globe className="h-5 w-5" /></Link>
            </div>
          </div>
          
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] font-bold text-slate-600 uppercase tracking-[0.2em]">
            <p>© 2026 CODE WEAVER AI ENGINE. ALL RIGHTS RESERVED.</p>
            <div className="flex gap-8">
              <Link href="#" className="hover:text-white transition-colors">Privacy Policy</Link>
              <Link href="#" className="hover:text-white transition-colors">Terms of Service</Link>
              <Link href="#" className="hover:text-white transition-colors">Contact</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
`,

  providersRpc: () => `"use client";

import { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const queryClient = new QueryClient();

export function Providers({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
`,

  providersForChain: (chainId: string) => {
    const evmChains = new Set(["ethereum", "bnb", "polygon", "arbitrum", "optimism", "base"]);
    return evmChains.has(chainId) ? NEXTJS_TEMPLATES.providersEvm(chainId) : NEXTJS_TEMPLATES.providersRpc();
  },

  pageRpc: (chainId: string) => `"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

type WalletResponse = {
  chain: string;
  address: string;
  balance: { amount: string; denom: string };
};

type TransferResponse = {
  hash: string;
};

async function fetchWallet(chain: string): Promise<WalletResponse> {
  const res = await fetch("/api/" + chain + "/wallet");
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Failed to load wallet");
  }
  return res.json();
}

async function postTransfer(chain: string, input: { to: string; amount: string }): Promise<TransferResponse> {
  const res = await fetch("/api/" + chain + "/transfer", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Transfer failed");
  }
  return res.json();
}

export default function Home() {
  const chain = ${JSON.stringify(chainId)};
  const queryClient = useQueryClient();
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");

  const walletQuery = useQuery({
    queryKey: ["wallet", chain],
    queryFn: () => fetchWallet(chain),
    refetchInterval: 12_000,
  });

  const backendHealth = useQuery({
    queryKey: ["backend-health"],
    queryFn: async () => {
      const res = await fetch("/backend/health");
      if (!res.ok) throw new Error("Backend unavailable");
      return (await res.json()) as { ok: boolean };
    },
    retry: 1,
    refetchInterval: 8000,
  });

  const transferMutation = useMutation({
    mutationFn: (v: { to: string; amount: string }) => postTransfer(chain, v),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wallet", chain] });
    },
  });

  const canSend = useMemo(() => Boolean(to.trim()) && Boolean(amount.trim()) && !transferMutation.isPending, [
    to,
    amount,
    transferMutation.isPending,
  ]);

  return (
    <main className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-4xl px-6 py-10 space-y-8">
        <header className="space-y-2">
          <div className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/80">
            Server wallet + chain RPC integration
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Code Weaver DApp</h1>
          <p className="text-sm text-white/60">
            Chain: <span className="font-mono text-white/80">{chain}</span>
          </p>
          <p className="text-sm text-white/60">
            Backend:{" "}
            <span className={backendHealth.isSuccess ? "text-emerald-300" : backendHealth.isError ? "text-red-300" : "text-white/50"}>
              {backendHealth.isSuccess ? "Online" : backendHealth.isError ? "Offline" : "Checking..."}
            </span>
          </p>
        </header>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold">Backend Wallet</h2>
            <button
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10 transition disabled:opacity-60"
              onClick={() => walletQuery.refetch()}
              disabled={walletQuery.isFetching}
            >
              {walletQuery.isFetching ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {walletQuery.isError ? (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-100">
              {walletQuery.error.message}
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-black/30 p-4">
              <div className="text-xs text-white/60">Address</div>
              <div className="mt-2 font-mono text-sm break-all">{walletQuery.data?.address ?? "—"}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/30 p-4">
              <div className="text-xs text-white/60">Balance</div>
              <div className="mt-2 font-mono text-sm">
                {walletQuery.data ? walletQuery.data.balance.amount + " " + walletQuery.data.balance.denom : "—"}
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-6 space-y-4">
          <h2 className="text-base font-semibold">Send Transfer</h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-white/60 mb-2">Recipient</label>
              <input
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="Recipient address"
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm font-mono text-white placeholder:text-white/30 outline-none focus:border-white/30"
              />
            </div>
            <div>
              <label className="block text-xs text-white/60 mb-2">Amount</label>
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Amount (chain units)"
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm font-mono text-white placeholder:text-white/30 outline-none focus:border-white/30"
              />
            </div>
          </div>

          <button
            className="w-full rounded-lg bg-white text-black px-4 py-2 text-sm font-medium hover:bg-white/90 transition disabled:opacity-60"
            disabled={!canSend}
            onClick={() => transferMutation.mutate({ to: to.trim(), amount: amount.trim() })}
          >
            {transferMutation.isPending ? "Sending..." : "Send"}
          </button>

          {transferMutation.isError ? (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-100">
              {transferMutation.error.message}
            </div>
          ) : null}

          {transferMutation.data?.hash ? (
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
              Tx hash: <span className="font-mono break-all">{transferMutation.data.hash}</span>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
`,

  pageForChain: (chainId: string, featureComponents: string) => {
    const evmChains = new Set(["ethereum", "bnb", "polygon", "arbitrum", "optimism", "base"]);
    return evmChains.has(chainId) ? NEXTJS_TEMPLATES.pageEvm(featureComponents) : NEXTJS_TEMPLATES.pageRpc(chainId);
  },
};
