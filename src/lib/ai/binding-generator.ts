import { BlockchainId } from "../plugins/types";

export class BindingGenerator {
  async generateBindings(files: Map<string, string>, chain: BlockchainId) {
    console.log(`Generating bindings for ${chain}...`);
    const bindings = new Map<string, string>();
    for (const [path, content] of files.entries()) {
      if (path.endsWith(".sol")) {
        const name = path.split("/").pop()?.replace(".sol", "") || "Contract";
        const bindingPath = `src/lib/bindings/${name}.ts`;
        bindings.set(bindingPath, `export const ${name}ABI = []; // Generated bindings`);
      }
    }
    return bindings;
  }
}
