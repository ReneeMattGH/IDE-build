
import { DeepFeatureDefinition } from "./types";
import { ACCOUNT_ABSTRACTION_FEATURE } from "./features/account-abstraction";

export type FeatureId = string;
export type CategoryId = "smart-contracts" | "tokens" | "defi" | "identity" | "oracles" | "storage" | "frontend" | "payments" | "rwa" | "modules" | "security";

export interface CategoryDefinition {
  id: CategoryId;
  label: string;
  icon: string; // lucide icon name
}

export const FEATURE_CATEGORIES: Record<CategoryId, CategoryDefinition> = {
  "smart-contracts": { id: "smart-contracts", label: "Smart Contracts", icon: "scroll-text" },
  "tokens": { id: "tokens", label: "Tokens & Assets", icon: "coins" },
  "defi": { id: "defi", label: "DeFi Modules", icon: "landmark" },
  "identity": { id: "identity", label: "Identity & Wallets", icon: "shield-check" },
  "oracles": { id: "oracles", label: "Oracles & Automation", icon: "radio-tower" },
  "storage": { id: "storage", label: "Storage & Data", icon: "database" },
  "frontend": { id: "frontend", label: "Frontend & UI", icon: "layout-dashboard" },
  "payments": { id: "payments", label: "Payments", icon: "banknote" },
  "rwa": { id: "rwa", label: "RWA & Invoicing", icon: "building-2" },
  "modules": { id: "modules", label: "SDK Modules", icon: "box" },
  "security": { id: "security", label: "Security", icon: "lock" },
};

export const FEATURE_CATALOG: Record<string, DeepFeatureDefinition> = {
  // EVM / General
  "solidity": { id: "solidity", label: "Solidity Contracts", description: "Standard Solidity smart contract development", category: "smart-contracts" },
  "erc20": { id: "erc20", label: "ERC-20 Token", description: "Fungible token standard", category: "tokens" },
  "erc721": { id: "erc721", label: "ERC-721 NFT", description: "Non-fungible token standard", category: "tokens" },
  "erc1155": { id: "erc1155", label: "ERC-1155 Multi-Token", description: "Multi-token standard", category: "tokens" },
  "upgradeable": { id: "upgradeable", label: "Upgradeable Contracts", description: "Proxy patterns for contract upgrades", category: "smart-contracts" },
  "the-graph": { id: "the-graph", label: "The Graph Integration", description: "Indexing protocol for querying networks", category: "storage" },
  
  // Detailed Feature
  "account-abstraction": ACCOUNT_ABSTRACTION_FEATURE,

  "gnosis-safe": { id: "gnosis-safe", label: "Gnosis Safe", description: "Multi-sig wallet integration", category: "security" },
  "chainlink": { id: "chainlink", label: "Chainlink Oracles", description: "Price feeds and VRF", category: "oracles" },
  "bep20": { id: "bep20", label: "BEP-20 Token", description: "BNB Chain token standard", category: "tokens" },
  "greenfield": { id: "greenfield", label: "Greenfield Storage", description: "BNB Greenfield decentralized storage", category: "storage" },
  "bridge": { id: "bridge", label: "Cross-Chain Bridge", description: "Bridge integration for asset transfer", category: "defi" },
  "gasless": { id: "gasless", label: "Gasless Transactions", description: "Meta-transactions and relayers", category: "defi" },
  
  // Stellar
  "soroban": { id: "soroban", label: "Soroban Contracts", description: "Rust-based smart contracts for Stellar", category: "smart-contracts" },
  "stellar-assets": { id: "stellar-assets", label: "Asset Issuance", description: "Native Stellar asset issuance", category: "tokens" },
  "amm": { id: "amm", label: "AMM Pools", description: "Automated Market Maker liquidity pools", category: "defi" },
  "multisig": { id: "multisig", label: "Multi-Sig Accounts", description: "Native multi-signature configurations", category: "security" },
  
  // Solana
  "anchor": { id: "anchor", label: "Anchor Framework", description: "Rust framework for Solana programs", category: "smart-contracts" },
  "spl-token": { id: "spl-token", label: "SPL Token", description: "Solana Program Library tokens", category: "tokens" },
  "nft-metaplex": { id: "nft-metaplex", label: "Metaplex NFTs", description: "NFT minting and candy machines", category: "tokens" },
  "serum": { id: "serum", label: "Serum/OpenBook", description: "Orderbook DEX integration", category: "defi" },
  
  // Common
  "react-scaffold": { id: "react-scaffold", label: "React dApp Scaffold", description: "Modern React UI with wallet hooks", category: "frontend" },
  "wallet-connect": { id: "wallet-connect", label: "WalletConnect", description: "Universal wallet connection protocol", category: "identity" },
  "ipfs": { id: "ipfs", label: "IPFS Storage", description: "InterPlanetary File System", category: "storage" },
};
