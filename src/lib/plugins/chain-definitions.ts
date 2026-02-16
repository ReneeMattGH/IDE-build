
import { BlockchainId } from "./types";

export interface ChainConfig {
  name: string;
  features: string[]; // List of Feature IDs from the catalog
}

export const CHAINS_CONFIG: Record<BlockchainId, ChainConfig> = {
  ethereum: {
    name: "Ethereum",
    features: [
      "erc20",
      "erc721",
      "erc1155",
      "upgradeable",
      "the-graph",
      "account-abstraction",
      "gnosis-safe",
      "chainlink",
      "react-scaffold"
    ]
  },
  bnb: {
    name: "BNB Chain",
    features: [
      "bep20",
      "greenfield",
      "bridge",
      "gasless",
      "erc721", // Compatible
      "react-scaffold"
    ]
  },
  stellar: {
    name: "Stellar",
    features: [
      "soroban",
      "stellar-assets",
      "amm",
      "multisig",
      "react-scaffold"
    ]
  },
  solana: {
    name: "Solana",
    features: [
      "anchor",
      "spl-token",
      "nft-metaplex",
      "serum",
      "react-scaffold"
    ]
  },
  polygon: {
    name: "Polygon",
    features: [
      "erc20",
      "erc721",
      "erc1155",
      "chainlink",
      "the-graph",
      "account-abstraction",
      "gasless",
      "react-scaffold"
    ]
  },
  arbitrum: {
    name: "Arbitrum",
    features: [
      "erc20",
      "erc721",
      "chainlink",
      "the-graph",
      "upgradeable",
      "react-scaffold"
    ]
  },
  optimism: {
    name: "Optimism",
    features: [
      "erc20",
      "erc721",
      "chainlink",
      "the-graph",
      "upgradeable",
      "react-scaffold"
    ]
  },
  base: {
    name: "Base",
    features: [
      "erc20",
      "erc721",
      "account-abstraction",
      "chainlink",
      "react-scaffold"
    ]
  },
  aptos: {
    name: "Aptos",
    features: [
      "react-scaffold"
      // Add specific Aptos features to catalog if needed
    ]
  },
  sui: {
    name: "Sui",
    features: [
      "react-scaffold"
      // Add specific Sui features to catalog if needed
    ]
  },
  cosmos: {
    name: "Cosmos",
    features: [
      "react-scaffold"
      // Add specific Cosmos features to catalog if needed
    ]
  }
};
