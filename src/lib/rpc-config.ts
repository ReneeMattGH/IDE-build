
import { BlockchainId } from "./plugins/types";

export const RPC_CONFIG: Record<BlockchainId, string> = {
  ethereum: "https://eth.llamarpc.com",
  bnb: "https://binance.llamarpc.com",
  polygon: "https://polygon.llamarpc.com",
  arbitrum: "https://arbitrum.llamarpc.com",
  optimism: "https://optimism.llamarpc.com",
  base: "https://base.llamarpc.com",
  stellar: "https://horizon.stellar.org",
  solana: "https://api.mainnet-beta.solana.com",
  aptos: "https://fullnode.mainnet.aptoslabs.com/v1",
  sui: "https://fullnode.mainnet.sui.io:443",
  cosmos: "https://cosmos-rpc.publicnode.com:443"
};

export const EXPLORER_URLS: Record<BlockchainId, string> = {
  ethereum: "https://etherscan.io",
  bnb: "https://bscscan.com",
  polygon: "https://polygonscan.com",
  arbitrum: "https://arbiscan.io",
  optimism: "https://optimistic.etherscan.io",
  base: "https://basescan.org",
  stellar: "https://stellar.expert/explorer/public",
  solana: "https://solscan.io",
  aptos: "https://explorer.aptoslabs.com",
  sui: "https://suiscan.xyz",
  cosmos: "https://www.mintscan.io/cosmos"
};
