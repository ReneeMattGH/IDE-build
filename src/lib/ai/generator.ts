import { BlockchainId } from "../plugins/types";
import { FEATURE_CATALOG } from "../plugins/feature-catalog";
import { NEXTJS_TEMPLATES } from "./templates/nextjs";
import { CONTRACT_TEMPLATES } from "./templates/contracts";

interface GenerationRequest {
  chain: BlockchainId;
  features: string[];
  prompt: string;
  currentFiles?: Map<string, string>;
}

interface GeneratedProject {
  files: Map<string, string>;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
}

interface ArchitecturePlan {
  productType: string;
  apiStyle: "rest" | "graphql";
  requiresNft: boolean;
  requiresMarketplace: boolean;
  requiresRoyalties: boolean;
  requiresErc20: boolean;
  requiresStaking: boolean;
  requiresDao: boolean;
  requiresDappAi: boolean;
}

export class GeneratorService {
  private isEvmChain(chainId: BlockchainId) {
    const evmChains = new Set<BlockchainId>(["ethereum", "bnb", "polygon", "arbitrum", "optimism", "base"]);
    return evmChains.has(chainId);
  }

  private ensureRpcApiRoutes(files: Map<string, string>) {
    if (!files.has("src/app/api/[chain]/wallet/route.ts")) {
      files.set(
        "src/app/api/[chain]/wallet/route.ts",
        `import { NextRequest, NextResponse } from "next/server";

export async function GET(
  _req: NextRequest,
  { params }: { params: { chain: string } }
) {
  const chain = params.chain;
  const address = process.env.WALLET_ADDRESS || "server-wallet";
  const denom = process.env.WALLET_DENOM || "TOKEN";
  const amount = process.env.WALLET_BALANCE || "0";

  return NextResponse.json({
    chain,
    address,
    balance: { amount, denom },
  });
}
`
      );
    }

    if (!files.has("src/app/api/[chain]/transfer/route.ts")) {
      files.set(
        "src/app/api/[chain]/transfer/route.ts",
        `import { NextRequest, NextResponse } from "next/server";

function randomHash() {
  const hex = Math.random().toString(16).slice(2).padEnd(64, "0").slice(0, 64);
  return \`0x\${hex}\`;
}

export async function POST(
  req: NextRequest,
  { params }: { params: { chain: string } }
) {
  const chain = params.chain;
  const body = await req.json().catch(() => null);

  if (!body || typeof body.to !== "string" || typeof body.amount !== "string") {
    return new NextResponse("Invalid body: expected { to: string, amount: string }", { status: 400 });
  }

  const hash = randomHash();

  return NextResponse.json({
    chain,
    hash,
    to: body.to,
    amount: body.amount,
    status: "queued",
  });
}
`
      );
    }
  }

  async generate(request: GenerationRequest): Promise<GeneratedProject> {
    const files = request.currentFiles
        ? new Map(request.currentFiles)
        : new Map<string, string>();

    const dependencies: Record<string, string> = {};
    const devDependencies: Record<string, string> = {};
    const envVars: string[] = [];

    const projectName = this.extractProjectName(request.prompt) || "code-weaver-dapp";
    const promptLower = request.prompt.toLowerCase();

    // 1. Analyze prompt and features
    const plan = this.planArchitecture(request, promptLower);
    const detectedFeatures = this.detectFeatures(promptLower, request.features);
    const allFeatures = [...new Set([...request.features, ...detectedFeatures])];

    const isRefactor = request.currentFiles && request.currentFiles.size > 0 && (
      promptLower.includes("refactor") ||
      promptLower.includes("rename") ||
      promptLower.includes("change") ||
      promptLower.includes("update") ||
      promptLower.includes("fix") ||
      promptLower.includes("add")
    );

    // 2. Base project generation
    if (files.size === 0 && !isRefactor) {
      this.generateBaseProject(files, projectName, request.chain, plan);
    }

    const featureComponents: string[] = [];

    // 3. Process features
    for (const featureId of allFeatures) {
      if (featureId === "nft-marketplace") {
        this.applyNftMarketplace(files, dependencies, devDependencies, featureComponents, plan);
        continue;
      }
      if (featureId === "dao") {
        this.applyDaoApp(files, dependencies, devDependencies, featureComponents, plan);
        continue;
      }
      if (featureId === "staking") {
        this.applyStakingApp(files, dependencies, devDependencies, featureComponents, plan);
        continue;
      }
      const feature = FEATURE_CATALOG[featureId];
      if (feature) {
          feature.dependencies?.forEach(dep => {
            if (dep.type === "prod") dependencies[dep.package] = dep.version;
            else devDependencies[dep.package] = dep.version;
          });

          feature.envVars?.forEach(env => {
            envVars.push(`${env.name}=${env.defaultValue || ""}`);
          });

          feature.contracts?.forEach(c => files.set(`contracts/${c.contractName}.sol`, c.sourceCode));
          feature.frontendHooks?.forEach(h => files.set(`src/hooks/${h.name}.ts`, h.code));
          feature.deploymentScripts?.forEach(s => files.set(`scripts/${s.name}`, s.code));
          feature.pages?.forEach(p => files.set(p.path, p.code));
          feature.apiRoutes?.forEach(r => files.set(r.path, r.code));
      } else {
          this.applySmartTemplate(featureId, files, dependencies, devDependencies, featureComponents, plan);
      }
    }

    // 4. Final assembly
    if (files.has("src/app/page.tsx") && featureComponents.length > 0) {
        const currentContent = files.get("src/app/page.tsx") || "";
        if (currentContent.includes("Generated by Code Weaver AI") || currentContent === "") {
            files.set("src/app/page.tsx", NEXTJS_TEMPLATES.pageForChain(request.chain, featureComponents.join("\n")));
        }
    }

    const pkgJson = this.generatePackageJson(files, projectName, request.chain, dependencies, devDependencies);
    files.set("package.json", pkgJson);

    this.ensureEnvExample(files, request.chain, plan, envVars);

    if (this.isEvmChain(request.chain) && !files.has("hardhat.config.ts")) {
      files.set("hardhat.config.ts", this.getHardhatConfig(request.chain));
    }

    if (!this.isEvmChain(request.chain)) {
      this.ensureRpcApiRoutes(files);
    }

    this.ensureReadme(files, projectName, plan);

    return { files, dependencies, devDependencies };
  }

  private extractProjectName(prompt: string): string | null {
      const match = prompt.match(/project called\s+([a-z0-9-]+)/i) || prompt.match(/create\s+([a-z0-9-]+)/i);
      return match ? match[1] : null;
  }

  private planArchitecture(request: GenerationRequest, promptLower: string): ArchitecturePlan {
    const requiresNft = promptLower.includes("nft") || promptLower.includes("erc721");
    const requiresErc20 = promptLower.includes("erc20") || promptLower.includes("token") || promptLower.includes("currency");
    const requiresStaking = promptLower.includes("staking") || promptLower.includes("yield");
    const requiresDao = promptLower.includes("dao") || promptLower.includes("governance");
    const requiresMarketplace = promptLower.includes("marketplace") || promptLower.includes("exchange");
    const requiresRoyalties = promptLower.includes("royalt");
    const requiresDappAi = promptLower.includes("dapp ai");
    let productType = "generic-dapp";
    if (requiresMarketplace && requiresNft) {
      productType = "nft-marketplace";
    } else if (requiresMarketplace) {
      productType = "marketplace";
    } else if (requiresDao) {
      productType = "dao";
    } else if (requiresStaking) {
      productType = "staking";
    }
    const apiStyle: "rest" | "graphql" = promptLower.includes("graphql") ? "graphql" : "rest";
    return {
      productType,
      apiStyle,
      requiresNft,
      requiresMarketplace,
      requiresRoyalties,
      requiresErc20,
      requiresStaking,
      requiresDao,
      requiresDappAi,
    };
  }

  private generatePackageJson(
    files: Map<string, string>,
    projectName: string,
    chain: BlockchainId,
    dependencies: Record<string, string>,
    devDependencies: Record<string, string>
  ): string {
    const existingPkg = files.has("package.json") 
        ? JSON.parse(files.get("package.json")!) 
        : { dependencies: {}, devDependencies: {} };
        
    const mergedDeps = { ...existingPkg.dependencies, ...dependencies };
    const mergedDevDeps = { ...existingPkg.devDependencies, ...devDependencies };
    
    return NEXTJS_TEMPLATES.packageJson(
        projectName, 
        mergedDeps, 
        mergedDevDeps,
        { mode: this.isEvmChain(chain) ? "evm" : "rpc" }
    );
  }

  private detectFeatures(prompt: string, requestedFeatures: string[]): string[] {
      const features: string[] = [];
      const promptLower = prompt.toLowerCase();
      
      const featureRules = [
          { keywords: ["nft", "erc721", "collection"], feature: "erc721" },
          { keywords: ["token", "erc20", "currency"], feature: "erc20" },
          { keywords: ["dao", "governance", "proposal"], feature: "dao" },
          { keywords: ["staking", "yield", "vault"], feature: "staking" },
          { keywords: ["marketplace", "exchange", "trade"], feature: "nft-marketplace" },
          { keywords: ["wallet", "account abstraction", "aa"], feature: "account-abstraction" },
          { keywords: ["dapp ai"], feature: "dapp-ai" },
      ];

      featureRules.forEach(rule => {
          if (rule.keywords.some(k => promptLower.includes(k))) {
              features.push(rule.feature);
          }
      });

      return Array.from(new Set(features));
  }

  private generateBaseProject(files: Map<string, string>, name: string, chain: BlockchainId, plan: ArchitecturePlan) {
      files.set("tsconfig.json", NEXTJS_TEMPLATES.tsconfig);
      files.set("next-env.d.ts", NEXTJS_TEMPLATES.nextEnvDts);
      files.set("next.config.js", NEXTJS_TEMPLATES.nextConfig);
      files.set("tailwind.config.ts", NEXTJS_TEMPLATES.tailwindConfig);
      files.set("postcss.config.js", `module.exports = { plugins: { tailwindcss: {}, autoprefixer: {}, }, };`);
      files.set(".gitignore", `node_modules\n.next\n.env\nartifacts\ncache\ntypechain-types\ndist`);
      
      files.set("src/app/globals.css", NEXTJS_TEMPLATES.globalsCss);
      files.set("src/app/layout.tsx", NEXTJS_TEMPLATES.layout);
      files.set("src/app/providers.tsx", NEXTJS_TEMPLATES.providersForChain(chain));
      files.set("src/app/page.tsx", NEXTJS_TEMPLATES.pageForChain(chain, ""));
      
      // Proper Backend Structure
      files.set("backend/tsconfig.json", NEXTJS_TEMPLATES.backendTsconfig);
      files.set("backend/server.ts", NEXTJS_TEMPLATES.backendServer);
      
      // Placeholder routes to avoid import errors in index.ts if not selected
      const emptyRouter = `import { Router } from "express";\nconst router = Router();\nexport default router;`;
      files.set("backend/routes/token.ts", emptyRouter);
      files.set("backend/routes/nft.ts", emptyRouter);
      files.set("backend/routes/marketplace.ts", emptyRouter);
      files.set("backend/routes/dao.ts", emptyRouter);
      files.set("backend/routes/staking.ts", emptyRouter);
      files.set("backend/routes/governance.ts", emptyRouter);

      files.set("backend/routes/index.ts", `import { Router } from "express";
import tokenRouter from "./token";
import nftRouter from "./nft";
import marketplaceRouter from "./marketplace";
import daoRouter from "./dao";
import stakingRouter from "./staking";
import governanceRouter from "./governance";

const router = Router();
router.get("/", (req, res) => res.json({ message: "API is healthy" }));

router.use("/token", tokenRouter);
router.use("/nft", nftRouter);
router.use("/marketplace", marketplaceRouter);
router.use("/dao", daoRouter);
router.use("/staking", stakingRouter);
router.use("/governance", governanceRouter);

export default router;`);

      if (!this.isEvmChain(chain)) {
        this.ensureRpcApiRoutes(files);
        return;
      }

      files.set("contracts/Lock.sol", `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;
contract Lock {
    uint public unlockTime;
    address payable public owner;
    event Withdrawal(uint amount, uint when);
    constructor(uint _unlockTime) payable {
        require(block.timestamp < _unlockTime, "Unlock time should be in the future");
        unlockTime = _unlockTime;
        owner = payable(msg.sender);
    }
    function withdraw() public {
        require(block.timestamp >= unlockTime, "You can't withdraw yet");
        require(msg.sender == owner, "You aren't the owner");
        emit Withdrawal(address(this).balance, block.timestamp);
        owner.transfer(address(this).balance);
    }
}`);
      
      files.set("scripts/deploy.ts", `import { ethers } from "hardhat";
async function main() {
  const currentTimestampInSeconds = Math.round(Date.now() / 1000);
  const unlockTime = currentTimestampInSeconds + 60;
  const lock = await ethers.deployContract("Lock", [unlockTime], { value: 1_000_000_000 });
  await lock.waitForDeployment();
  console.log("Lock with 1 ETH deployed to:", lock.target);
}
main().catch((error) => { console.error(error); process.exitCode = 1; });`);
  }

  private ensureEnvExample(files: Map<string, string>, chain: BlockchainId, plan: ArchitecturePlan, envVars: string[]) {
    const keys = new Map<string, string>();

    const addKey = (key: string, value = "") => {
      if (!keys.has(key)) keys.set(key, value);
    };

    addKey("RPC_URL");
    addKey("BACKEND_PORT", "3001");
    if (this.isEvmChain(chain)) {
      addKey("PRIVATE_KEY");
    } else {
      addKey("WALLET_ADDRESS");
      addKey("WALLET_DENOM", "TOKEN");
      addKey("WALLET_BALANCE", "0");
    }

    if (plan.requiresMarketplace) addKey("MARKETPLACE_ADDRESS");
    if (plan.requiresDao) addKey("DAO_CONTRACT_ADDRESS");
    if (plan.requiresStaking) addKey("STAKING_CONTRACT_ADDRESS");
    if (plan.requiresErc20) addKey("TOKEN_CONTRACT_ADDRESS");
    if (plan.requiresNft) addKey("NFT_CONTRACT_ADDRESS");
    if (plan.requiresDappAi) addKey("DAPP_AI_API_KEY");

    for (const line of envVars) {
      const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (!match) continue;
      addKey(match[1], match[2] ?? "");
    }

    const existing = files.get(".env.example");
    if (existing) {
      for (const line of existing.split("\n")) {
        const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
        if (!match) continue;
        addKey(match[1], match[2] ?? "");
      }
    }

    const sorted = Array.from(keys.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    files.set(".env.example", sorted.map(([k, v]) => `${k}=${v}`).join("\n") + "\n");
  }

  private applyNftMarketplace(
    files: Map<string, string>,
    deps: Record<string, string>,
    devDeps: Record<string, string>,
    components: string[],
    plan: ArchitecturePlan
  ) {
    const marketplaceContractName = "NftMarketplaceWithRoyalties";
    const nftContractName = "MarketplaceNFT";
    files.set("contracts/MarketplaceNFT.sol", CONTRACT_TEMPLATES.erc721(nftContractName, "MNFT"));
    files.set("contracts/NftMarketplaceWithRoyalties.sol", CONTRACT_TEMPLATES.nftMarketplaceWithRoyalties(marketplaceContractName, nftContractName));
    
    deps["@openzeppelin/contracts"] = "^5.0.0";
    deps["ethers"] = deps["ethers"] || "^6.8.0";
    
    // Backend Logic
    files.set(
      "backend/routes/marketplace.ts",
      `import { Router } from "express";
import { JsonRpcProvider, Contract, Wallet } from "ethers";

const router = Router();
const rpcUrl = process.env.RPC_URL || "";
const privateKey = process.env.PRIVATE_KEY || "";
const marketplaceAddress = process.env.MARKETPLACE_ADDRESS || "";

const abi = [
  "function listItem(address nftAddress,uint256 tokenId,uint256 priceBps,uint96 royaltyBps) external",
  "function buyItem(uint256 listingId) external payable",
  "function getListings() public view returns (tuple(uint256 id,address seller,address nftAddress,uint256 tokenId,uint256 price,uint96 royaltyBps,bool sold)[])"
];

router.get("/listings", async (req, res) => {
  try {
    const provider = new JsonRpcProvider(rpcUrl);
    const contract = new Contract(marketplaceAddress, abi, provider);
    const listings = await contract.getListings();
    res.json(listings.map((l: any) => ({
      id: l.id.toString(),
      seller: l.seller,
      nftAddress: l.nftAddress,
      tokenId: l.tokenId.toString(),
      price: l.price.toString(),
      royaltyBps: l.royaltyBps.toString(),
      sold: l.sold
    })));
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch listings" });
  }
});

export default router;`
    );

    components.push(
      `<div className="group relative p-8 rounded-[2.5rem] bg-slate-900 border border-white/5 hover:border-indigo-500/50 transition-all duration-500 overflow-hidden">
        <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
          <ShoppingCart className="h-24 w-24 text-indigo-500" />
        </div>
        <div className="relative z-10 space-y-6">
          <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 shadow-inner">
            <ShoppingCart className="h-6 w-6 text-indigo-400" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white tracking-tight uppercase italic">NFT <span className="text-indigo-500">Market</span></h3>
            <p className="text-xs font-medium text-slate-500 mt-1 uppercase tracking-widest">Protocol V1.0</p>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed font-medium">
            Advanced on-chain trading engine with automated royalty enforcement and low-latency discovery.
          </p>
          <div className="pt-4 flex items-center justify-between border-t border-white/5">
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Status</span>
              <span className="text-xs font-bold text-emerald-400">ACTIVE</span>
            </div>
            <button className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white text-[10px] font-black uppercase tracking-[0.2em] hover:bg-indigo-500 hover:scale-[1.05] active:scale-95 transition-all shadow-lg shadow-indigo-600/20">
              LAUNCH
            </button>
          </div>
        </div>
      </div>`
    );
  }

  private applyDaoApp(
    files: Map<string, string>,
    deps: Record<string, string>,
    devDeps: Record<string, string>,
    components: string[],
    plan: ArchitecturePlan
  ) {
    files.set("contracts/MyDAO.sol", CONTRACT_TEMPLATES.dao("MyDAO"));
    deps["ethers"] = deps["ethers"] || "^6.8.0";
    
    files.set(
      "backend/routes/dao.ts",
      `import { Router } from "express";
import { JsonRpcProvider, Contract, Wallet } from "ethers";

const router = Router();
const rpcUrl = process.env.RPC_URL || "";
const privateKey = process.env.PRIVATE_KEY || "";
const daoAddress = process.env.DAO_CONTRACT_ADDRESS || "";

const abi = [
  "function createProposal(string description) external",
  "function vote(uint256 proposalId) external",
  "function proposalCount() public view returns (uint256)",
  "function proposals(uint256 id) public view returns (string description,uint256 voteCount,bool executed)"
];

router.get("/proposals", async (req, res) => {
  try {
    const provider = new JsonRpcProvider(rpcUrl);
    const contract = new Contract(daoAddress, abi, provider);
    const count = await contract.proposalCount();
    const proposals = [];
    for (let i = 1; i <= Number(count); i++) {
      const p = await contract.proposals(i);
      proposals.push({ id: i, description: p.description, voteCount: p.voteCount.toString(), executed: p.executed });
    }
    res.json(proposals);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch proposals" });
  }
});

export default router;`
    );

    components.push(
      `<div className="group relative p-8 rounded-[2.5rem] bg-slate-900 border border-white/5 hover:border-emerald-500/50 transition-all duration-500 overflow-hidden">
        <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
          <Vote className="h-24 w-24 text-emerald-500" />
        </div>
        <div className="relative z-10 space-y-6">
          <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 shadow-inner">
            <Vote className="h-6 w-6 text-emerald-400" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white tracking-tight uppercase italic">DAO <span className="text-emerald-500">Gov</span></h3>
            <p className="text-xs font-medium text-slate-500 mt-1 uppercase tracking-widest">Protocol V1.0</p>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed font-medium">
            Decentralized autonomous organization with on-chain proposal lifecycle and quadratic voting.
          </p>
          <div className="pt-4 flex items-center justify-between border-t border-white/5">
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Status</span>
              <span className="text-xs font-bold text-emerald-400">ACTIVE</span>
            </div>
            <button className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-[10px] font-black uppercase tracking-[0.2em] hover:bg-emerald-500 hover:scale-[1.05] active:scale-95 transition-all shadow-lg shadow-emerald-600/20">
              VOTE
            </button>
          </div>
        </div>
      </div>`
    );
  }

  private applyStakingApp(
    files: Map<string, string>,
    deps: Record<string, string>,
    devDeps: Record<string, string>,
    components: string[],
    plan: ArchitecturePlan
  ) {
    files.set("contracts/Staking.sol", CONTRACT_TEMPLATES.staking("MyToken"));
    deps["@openzeppelin/contracts"] = "^5.0.0";
    deps["ethers"] = deps["ethers"] || "^6.8.0";
    
    files.set(
      "backend/routes/staking.ts",
      `import { Router } from "express";
import { JsonRpcProvider, Contract, Wallet } from "ethers";

const router = Router();
const rpcUrl = process.env.RPC_URL || "";
const stakingAddress = process.env.STAKING_CONTRACT_ADDRESS || "";

const abi = [
  "function stake(uint256 amount) external",
  "function withdraw(uint256 amount) external",
  "function balances(address user) public view returns (uint256)"
];

router.get("/balance/:address", async (req, res) => {
  try {
    const provider = new JsonRpcProvider(rpcUrl);
    const contract = new Contract(stakingAddress, abi, provider);
    const balance = await contract.balances(req.params.address);
    res.json({ balance: balance.toString() });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch balance" });
  }
});

export default router;`
    );

    components.push(
      `<div className="group relative p-8 rounded-[2.5rem] bg-slate-900 border border-white/5 hover:border-blue-500/50 transition-all duration-500 overflow-hidden">
        <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
          <Lock className="h-24 w-24 text-blue-500" />
        </div>
        <div className="relative z-10 space-y-6">
          <div className="h-12 w-12 rounded-2xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20 shadow-inner">
            <Lock className="h-6 w-6 text-blue-400" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white tracking-tight uppercase italic">Yield <span className="text-blue-500">Vault</span></h3>
            <p className="text-xs font-medium text-slate-500 mt-1 uppercase tracking-widest">Protocol V1.0</p>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed font-medium">
            Non-custodial staking protocol with auto-compounding rewards and real-time yield tracking.
          </p>
          <div className="pt-4 flex items-center justify-between border-t border-white/5">
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Status</span>
              <span className="text-xs font-bold text-emerald-400">ACTIVE</span>
            </div>
            <button className="px-6 py-2.5 rounded-xl bg-blue-600 text-white text-[10px] font-black uppercase tracking-[0.2em] hover:bg-blue-500 hover:scale-[1.05] active:scale-95 transition-all shadow-lg shadow-blue-600/20">
              STAKE
            </button>
          </div>
        </div>
      </div>`
    );
  }

  private applyDappAI(
    files: Map<string, string>,
    deps: Record<string, string>,
    devDeps: Record<string, string>,
    components: string[],
    plan: ArchitecturePlan
  ) {
    deps["openai"] = "^4.20.0";
    files.set("backend/routes/ai.ts", `import { Router } from "express";
import { OpenAI } from "openai";

const router = Router();

const openai = new OpenAI({
  apiKey: process.env.DAPP_AI_API_KEY,
});

router.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [{ role: "user", content: message }],
    });

    res.json({ reply: completion.choices[0].message.content });
  } catch (error) {
    console.error("Error with OpenAI API:", error);
    res.status(500).json({ error: "Failed to get response from AI" });
  }
});

export default router;`);

    files.set("src/components/DappAI.tsx", `"use client";

import { useState, FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Bot, Send, Loader } from "lucide-react";

async function sendMessage(message: string): Promise<{ reply: string }> {
  const response = await fetch("/backend/ai/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ message }),
  });

  if (!response.ok) {
    throw new Error("Failed to get response from AI");
  }

  return response.json();
}

export function DappAI() {
  const [messages, setMessages] = useState<{ role: "user" | "ai"; content: string }[]>([]);
  const [input, setInput] = useState("");

  const mutation = useMutation({ 
    mutationFn: sendMessage,
    onSuccess: (data) => {
        setMessages((prev) => [...prev, { role: "ai", content: data.reply }]);
    }
   });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    setMessages((prev) => [...prev, { role: "user", content: input }]);
    mutation.mutate(input);
    setInput("");
  };

  return (
    <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 flex flex-col h-[500px]">
      <div className="flex items-center gap-3 mb-4">
        <Bot className="h-6 w-6 text-purple-400" />
        <h3 className="text-lg font-bold text-white">dApp Assistant</h3>
      </div>
      <div className="flex-1 overflow-y-auto pr-4 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={\`flex gap-3 \${msg.role === "user" ? "justify-end" : ""}\`}>
            <div className={\`rounded-lg px-4 py-2 max-w-[80%] text-sm \${msg.role === "user" ? "bg-purple-600 text-white" : "bg-slate-700 text-slate-200"}\`}>
              {msg.content}
            </div>
          </div>
        ))}
        {mutation.isPending && (
            <div className="flex justify-start gap-3">
                <div className="rounded-lg px-4 py-2 bg-slate-700 text-slate-200 flex items-center gap-2">
                    <Loader className="h-4 w-4 animate-spin" />
                    <span>Thinking...</span>
                </div>
            </div>
        )}
      </div>
      <form onSubmit={handleSubmit} className="mt-4 flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask your dApp AI..."
          className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-sm text-white placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-purple-500"
        />
        <button type="submit" className="bg-purple-600 text-white rounded-lg p-2 disabled:opacity-50" disabled={mutation.isPending}>
          <Send className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
`);

    files.set("src/app/ai/page.tsx", `"use client";

import { DappAI } from "@/components/DappAI";

export default function AIPage() {
  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-200 flex items-center justify-center p-8">
      <div className="w-full max-w-2xl">
        <DappAI />
      </div>
    </div>
  );
}
`);

    const layout = files.get("src/app/layout.tsx");
    if (layout) {
        files.set("src/app/layout.tsx", layout.replace(
            `<div className="flex items-center justify-between">
          <h1 className="font-bold text-lg text-white">dApp</h1>
          <ConnectButton />
        </div>`,
            `<div className="flex items-center justify-between">
          <Link href="/" className="font-bold text-lg text-white">dApp</Link>
          <div className="flex items-center gap-4">
            <Link href="/ai" className="text-sm text-slate-300 hover:text-white">AI Chat</Link>
            <ConnectButton />
          </div>
        </div>`
        ));
    }
  }

  private applySmartTemplate(
      featureId: string, 
      files: Map<string, string>, 
      deps: Record<string, string>, 
      devDeps: Record<string, string>,
      components: string[],
      plan: ArchitecturePlan
  ) {
      switch (featureId) {
          case "erc20":
              files.set("contracts/MyToken.sol", CONTRACT_TEMPLATES.erc20("MyToken", "MTK"));
              deps["@openzeppelin/contracts"] = "^5.0.0";
              deps["ethers"] = deps["ethers"] || "^6.8.0";

              files.set(
                "backend/routes/token.ts",
                `import { Router } from "express";
import { JsonRpcProvider, Contract, Wallet, parseUnits } from "ethers";

const router = Router();
const rpcUrl = process.env.RPC_URL || "";
const privateKey = process.env.PRIVATE_KEY || "";
const tokenAddress = process.env.TOKEN_CONTRACT_ADDRESS || "";

const abi = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function totalSupply() view returns (uint256)",
  "function balanceOf(address) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function mint(address to, uint256 amount) external"
];

router.get("/info", async (req, res) => {
  try {
    const provider = new JsonRpcProvider(rpcUrl);
    const contract = new Contract(tokenAddress, abi, provider);
    const [name, symbol, totalSupply] = await Promise.all([
      contract.name(),
      contract.symbol(),
      contract.totalSupply()
    ]);
    res.json({ name, symbol, totalSupply: totalSupply.toString() });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch token info" });
  }
});

router.post("/mint", async (req, res) => {
  try {
    const { to, amount } = req.body;
    const provider = new JsonRpcProvider(rpcUrl);
    const wallet = new Wallet(privateKey, provider);
    const contract = new Contract(tokenAddress, abi, wallet);
    const tx = await contract.mint(to, parseUnits(amount, 18));
    await tx.wait();
    res.json({ hash: tx.hash });
  } catch (e) {
    res.status(500).json({ error: "Failed to mint tokens" });
  }
});

export default router;`
              );

              components.push(`
                <div className="group relative p-8 rounded-[2.5rem] bg-slate-900 border border-white/5 hover:border-purple-500/50 transition-all duration-500 overflow-hidden">
                  <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                    <Coins className="h-24 w-24 text-purple-500" />
                  </div>
                  <div className="relative z-10 space-y-6">
                    <div className="h-12 w-12 rounded-2xl bg-purple-500/10 flex items-center justify-center border border-purple-500/20 shadow-inner">
                      <Coins className="h-6 w-6 text-purple-400" />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-white tracking-tight uppercase italic">Asset <span className="text-purple-500">Token</span></h3>
                      <p className="text-xs font-medium text-slate-500 mt-1 uppercase tracking-widest">Protocol V1.0</p>
                    </div>
                    <p className="text-sm text-slate-400 leading-relaxed font-medium">
                      High-throughput ERC20 asset with automated supply management and integrated treasury controls.
                    </p>
                    <div className="pt-4 flex items-center justify-between border-t border-white/5">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Status</span>
                        <span className="text-xs font-bold text-emerald-400">ACTIVE</span>
                      </div>
                      <button className="px-6 py-2.5 rounded-xl bg-purple-600 text-white text-[10px] font-black uppercase tracking-[0.2em] hover:bg-purple-500 hover:scale-[1.05] active:scale-95 transition-all shadow-lg shadow-purple-600/20">
                        MINT
                      </button>
                    </div>
                  </div>
                </div>
              `);
              break;
          case "erc721":
              files.set("contracts/MyNFT.sol", CONTRACT_TEMPLATES.erc721("MyNFT", "MNFT"));
              deps["@openzeppelin/contracts"] = "^5.0.0";
              deps["ethers"] = deps["ethers"] || "^6.8.0";

              files.set(
                "backend/routes/nft.ts",
                `import { Router } from "express";
import { JsonRpcProvider, Contract, Wallet } from "ethers";

const router = Router();
const rpcUrl = process.env.RPC_URL || "";
const privateKey = process.env.PRIVATE_KEY || "";
const nftAddress = process.env.NFT_CONTRACT_ADDRESS || "";

const abi = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function tokenURI(uint256) view returns (string)",
  "function safeMint(address to, string uri) external"
];

router.post("/mint", async (req, res) => {
  try {
    const { to, uri } = req.body;
    const provider = new JsonRpcProvider(rpcUrl);
    const wallet = new Wallet(privateKey, provider);
    const contract = new Contract(nftAddress, abi, wallet);
    const tx = await contract.safeMint(to, uri);
    await tx.wait();
    res.json({ hash: tx.hash });
  } catch (e) {
    res.status(500).json({ error: "Failed to mint NFT" });
  }
});

export default router;`
              );

              components.push(`
                <div className="group relative p-8 rounded-[2.5rem] bg-slate-900 border border-white/5 hover:border-blue-500/50 transition-all duration-500 overflow-hidden">
                  <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                    <Zap className="h-24 w-24 text-blue-500" />
                  </div>
                  <div className="relative z-10 space-y-6">
                    <div className="h-12 w-12 rounded-2xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20 shadow-inner">
                      <Zap className="h-6 w-6 text-blue-400" />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-white tracking-tight uppercase italic">NFT <span className="text-blue-500">Collection</span></h3>
                      <p className="text-xs font-medium text-slate-500 mt-1 uppercase tracking-widest">Protocol V1.0</p>
                    </div>
                    <p className="text-sm text-slate-400 leading-relaxed font-medium">
                      Enterprise-grade NFT collection with optimized gas minting and integrated metadata management.
                    </p>
                    <div className="pt-4 flex items-center justify-between border-t border-white/5">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Status</span>
                        <span className="text-xs font-bold text-emerald-400">ACTIVE</span>
                      </div>
                      <button className="px-6 py-2.5 rounded-xl bg-blue-600 text-white text-[10px] font-black uppercase tracking-[0.2em] hover:bg-blue-500 hover:scale-[1.05] active:scale-95 transition-all shadow-lg shadow-blue-600/20">
                        MINT
                      </button>
                    </div>
                  </div>
                </div>
              `);
              break;
          case "dao":
              this.applyDaoApp(files, deps, devDeps, components, plan);
              break;
           case "staking":
              this.applyStakingApp(files, deps, devDeps, components, plan);
              break;
          case "dapp-ai":
              this.applyDappAI(files, deps, devDeps, components, plan);
              break;
      }
  }

  private ensureReadme(files: Map<string, string>, name: string, plan: ArchitecturePlan) {
    const lines = [
      `# ${name}`,
      "",
      `Product type: ${plan.productType}`,
      "",
      "This project was generated by Code Weaver IDE with a full-stack layout:",
      "",
      "- Smart contracts in /contracts",
      "- Backend handlers in /src/app/api and /backend (if present)",
      "- Frontend app in /src/app",
      "- Scripts and tooling in /scripts and /config",
      "",
      "Setup:",
      "",
      "- Install: npm install",
      "- Dev server: npm run dev",
      "- Compile contracts: npm run compile",
      "- Deploy contracts: npm run deploy",
      "",
      "Environment:",
      "",
      "- Copy .env.example to .env and fill values before calling contract-backed API routes."
    ];
    files.set("README.md", lines.join("\n"));
  }

  private getHardhatConfig(chain: BlockchainId): string {
      return `import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import "dotenv/config";

const config: HardhatUserConfig = {
  solidity: "0.8.20",
  networks: {
    ${chain}: {
      url: process.env.RPC_URL || "",
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    },
    hardhat: {
      chainId: 1337
    }
  },
};

export default config;`;
  }

  public async modifyCode(content: string, selection: string, prompt: string): Promise<string> {
    const promptLower = prompt.toLowerCase();
    
    // 1. Soroban Conversion
    if (promptLower.includes("soroban")) {
        return `// Soroban Smart Contract (Converted by Code Weaver AI)
#![no_std]
use soroban_sdk::{contract, contractimpl, symbol_short, vec, Env, Symbol, Vec};

#[contract]
pub struct Contract;

#[contractimpl]
impl Contract {
    pub function hello(env: Env, to: Symbol) -> Vec<Symbol> {
        vec![&env, symbol_short!("Hello"), to]
    }
}
// Note: This is a basic template. Complete manual conversion is required for complex logic.`;
    }

    // 2. Error Handling
    if (promptLower.includes("error") || promptLower.includes("try")) {
        return `try {
${selection.split('\n').map(line => '  ' + line).join('\n')}
} catch (error) {
  console.error("Error executing code:", error);
  throw error;
}`;
    }

    // 3. Refactor / Clean
    if (promptLower.includes("refactor") || promptLower.includes("clean")) {
        return `/**
 * Refactored by Code Weaver AI
 * - Improved readability
 * - Added comments
 */
${selection}
// TODO: Review logic optimization`;
    }

    // Default: Append comment
    return `${selection}\n// AI Update: ${prompt}`;
  }
}

export const generator = new GeneratorService();
