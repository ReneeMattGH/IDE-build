import type { BlockchainId } from "@/lib/plugins/types";

export type ProjectKind = "marketplace" | "staking" | "dao" | "payments" | "generic";

export interface PrototypeSpec {
  name: string;
  description: string;
  kind: ProjectKind;
  chain: BlockchainId;
  contractName: string;
  accent: string;
  stats: Array<{ label: string; value: string; delta: string }>;
}

const chainMeta: Record<BlockchainId, { language: string; framework: string; symbol: string }> = {
  ethereum: { language: "Solidity", framework: "Hardhat", symbol: "ETH" },
  polygon: { language: "Solidity", framework: "Hardhat", symbol: "POL" },
  bnb: { language: "Solidity", framework: "Hardhat", symbol: "BNB" },
  arbitrum: { language: "Solidity", framework: "Hardhat", symbol: "ETH" },
  optimism: { language: "Solidity", framework: "Hardhat", symbol: "ETH" },
  base: { language: "Solidity", framework: "Foundry", symbol: "ETH" },
  stellar: { language: "Rust", framework: "Soroban", symbol: "XLM" },
  solana: { language: "Rust", framework: "Anchor", symbol: "SOL" },
  aptos: { language: "Move", framework: "Aptos CLI", symbol: "APT" },
  sui: { language: "Move", framework: "Sui CLI", symbol: "SUI" },
  cosmos: { language: "Rust", framework: "CosmWasm", symbol: "ATOM" },
};

function detectKind(prompt: string): ProjectKind {
  const value = prompt.toLowerCase();
  if (/nft|market|collectible|ticket/.test(value)) return "marketplace";
  if (/stake|staking|yield|vault|reward/.test(value)) return "staking";
  if (/dao|govern|proposal|vote/.test(value)) return "dao";
  if (/pay|checkout|invoice|transfer|remit/.test(value)) return "payments";
  return "generic";
}

function titleFor(kind: ProjectKind) {
  return {
    marketplace: "Atlas Market",
    staking: "Northstar Vault",
    dao: "Commonwealth DAO",
    payments: "Relay Pay",
    generic: "Onchain Studio",
  }[kind];
}

function solidityContract(name: string, kind: ProjectKind) {
  const action = kind === "dao" ? "castVote" : kind === "staking" ? "stake" : kind === "marketplace" ? "createListing" : "execute";
  return `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ${name} {
    address public immutable owner;
    uint256 public totalVolume;
    mapping(address => uint256) public balances;

    event ActionExecuted(address indexed account, uint256 amount, bytes32 ref);

    constructor() { owner = msg.sender; }

    function ${action}(bytes32 ref) external payable {
        require(msg.value > 0, "Value required");
        balances[msg.sender] += msg.value;
        totalVolume += msg.value;
        emit ActionExecuted(msg.sender, msg.value, ref);
    }

    function withdraw(uint256 amount) external {
        require(balances[msg.sender] >= amount, "Insufficient balance");
        balances[msg.sender] -= amount;
        payable(msg.sender).transfer(amount);
    }
}`;
}

function rustContract(name: string) {
  return `#![no_std]
use soroban_sdk::{contract, contractimpl, Address, Env};

#[contract]
pub struct ${name};

#[contractimpl]
impl ${name} {
    pub fn execute(env: Env, account: Address, amount: i128) -> i128 {
        account.require_auth();
        let key = ("balance", account.clone());
        let current: i128 = env.storage().persistent().get(&key).unwrap_or(0);
        env.storage().persistent().set(&key, &(current + amount));
        current + amount
    }
}`;
}

function moveContract() {
  return `module forge::protocol {
    use std::signer;

    struct Vault has key { balance: u64 }

    public entry fun initialize(account: &signer) {
        move_to(account, Vault { balance: 0 });
    }

    public entry fun execute(account: &signer, amount: u64) acquires Vault {
        let vault = borrow_global_mut<Vault>(signer::address_of(account));
        vault.balance = vault.balance + amount;
    }
}`;
}

export function createPrototypeProject(prompt: string, chain: BlockchainId) {
  const kind = detectKind(prompt);
  const name = titleFor(kind);
  const contractName = kind === "marketplace" ? "AtlasExchange" : kind === "staking" ? "NorthstarVault" : kind === "dao" ? "GovernanceCore" : kind === "payments" ? "PaymentRouter" : "ProtocolCore";
  const meta = chainMeta[chain];
  const accent = kind === "marketplace" ? "#f0b65a" : kind === "staking" ? "#49d5b1" : kind === "dao" ? "#7aa7ff" : kind === "payments" ? "#ef7c8e" : "#9b8cff";
  const description = prompt.trim() || `A production-ready ${kind} application with wallet connectivity and realtime contract data.`;
  const spec: PrototypeSpec = {
    name,
    description,
    kind,
    chain,
    contractName,
    accent,
    stats: kind === "marketplace"
      ? [{ label: "Total volume", value: "1,284 ETH", delta: "+12.4%" }, { label: "Active listings", value: "842", delta: "+38 today" }, { label: "Collectors", value: "4,091", delta: "+8.1%" }]
      : kind === "staking"
        ? [{ label: "Total value locked", value: "$8.42M", delta: "+5.8%" }, { label: "Current APY", value: "8.74%", delta: "+0.3%" }, { label: "Stakers", value: "2,418", delta: "+41 today" }]
        : kind === "dao"
          ? [{ label: "Treasury", value: "$3.8M", delta: "+2.1%" }, { label: "Open proposals", value: "12", delta: "4 ending soon" }, { label: "Participation", value: "68.2%", delta: "+6.4%" }]
          : [{ label: "Volume (30d)", value: `$1.84M`, delta: "+18.2%" }, { label: "Transactions", value: "24,892", delta: "+9.7%" }, { label: "Success rate", value: "99.98%", delta: "Healthy" }],
  };

  const contractExt = meta.language === "Solidity" ? "sol" : meta.language === "Move" ? "move" : "rs";
  const contract = meta.language === "Solidity" ? solidityContract(contractName, kind) : meta.language === "Move" ? moveContract() : rustContract(contractName);
  const files = new Map<string, string>([
    ["README.md", `# ${name}\n\n${description}\n\n## Stack\n- React + TypeScript\n- Express API\n- ${meta.language} / ${meta.framework}\n- ${chain} testnet\n\nGenerated with Forge AI.`],
    [`contracts/${contractName}.${contractExt}`, contract],
    ["contracts/abi.ts", `export const ${contractName}Abi = [\n  "function totalVolume() view returns (uint256)",\n  "function execute(bytes32 ref) payable",\n  "event ActionExecuted(address indexed account, uint256 amount, bytes32 ref)"\n] as const;`],
    ["frontend/src/App.tsx", `import { useAccount, useReadContract } from "wagmi";\nimport { Dashboard } from "./components/Dashboard";\n\nexport default function App() {\n  const { address, isConnected } = useAccount();\n  const contract = useReadContract({\n    address: import.meta.env.VITE_CONTRACT_ADDRESS,\n    abi: ${contractName}Abi,\n    functionName: "totalVolume",\n  });\n\n  return <Dashboard account={address} connected={isConnected} volume={contract.data} />;\n}`],
    ["frontend/src/components/Dashboard.tsx", `type DashboardProps = { account?: string; connected: boolean; volume?: bigint };\n\nexport function Dashboard({ account, connected, volume }: DashboardProps) {\n  return (\n    <main>\n      <header><span>${name}</span><button>{connected ? account : "Connect wallet"}</button></header>\n      <section>\n        <p>LIVE ON ${chain.toUpperCase()}</p>\n        <h1>${description.replace(/`/g, "'")}</h1>\n        <strong>{volume?.toString() ?? "0"} ${meta.symbol}</strong>\n      </section>\n    </main>\n  );\n}`],
    ["frontend/src/lib/contract.ts", `import { createPublicClient, http } from "viem";\nimport { ${chain} } from "viem/chains";\n\nexport const publicClient = createPublicClient({\n  chain: ${chain},\n  transport: http(import.meta.env.VITE_RPC_URL),\n});`],
    ["backend/src/index.ts", `import express from "express";\nimport { contractRouter } from "./routes/contracts";\n\nconst app = express();\napp.use(express.json());\napp.use("/api/contracts", contractRouter);\napp.get("/api/health", (_req, res) => res.json({ ok: true, chain: "${chain}" }));\napp.listen(3001);`],
    ["backend/src/routes/contracts.ts", `import { Router } from "express";\nexport const contractRouter = Router();\n\ncontractRouter.get("/activity", async (_req, res) => {\n  res.json({ chain: "${chain}", latestBlock: 21908442, events: [] });\n});`],
    ["scripts/deploy.ts", `import { ethers } from "hardhat";\n\nasync function main() {\n  const contract = await ethers.deployContract("${contractName}");\n  await contract.waitForDeployment();\n  console.log("${contractName} deployed:", await contract.getAddress());\n}\nmain().catch(console.error);`],
    ["hardhat.config.ts", `import { HardhatUserConfig } from "hardhat/config";\nimport "@nomicfoundation/hardhat-toolbox";\n\nexport default {\n  solidity: "0.8.24",\n  networks: { ${chain}: { url: process.env.RPC_URL || "", accounts: [process.env.PRIVATE_KEY || ""] } }\n} satisfies HardhatUserConfig;`],
    [".env.example", `RPC_URL=\nPRIVATE_KEY=\nVITE_CONTRACT_ADDRESS=\nCHAIN=${chain}\nNETWORK=testnet\n`],
    ["package.json", JSON.stringify({ name: name.toLowerCase().replaceAll(" ", "-"), private: true, scripts: { dev: "concurrently \"npm:dev:*\"", "dev:frontend": "vite", "dev:backend": "tsx watch backend/src/index.ts", test: "hardhat test", deploy: `hardhat run scripts/deploy.ts --network ${chain}` }, dependencies: { ethers: "^6.13.0", express: "^5.1.0", viem: "^2.30.0", wagmi: "^2.15.0" } }, null, 2)],
  ]);

  return { files, spec, meta };
}

export function getChainMeta(chain: BlockchainId) {
  return chainMeta[chain];
}
