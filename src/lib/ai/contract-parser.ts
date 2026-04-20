import { BlockchainId } from "../plugins/types";

export class ContractParser {
  async parse(files: Map<string, string>, chain: BlockchainId) {
    console.log(`Parsing contracts for ${chain}...`);
    const contracts: string[] = [];
    for (const [path, content] of files.entries()) {
      if (path.endsWith(".sol") || path.endsWith(".rs")) {
        contracts.push(path);
      }
    }
    return {
      contracts,
      timestamp: new Date().toISOString(),
    };
  }
}
