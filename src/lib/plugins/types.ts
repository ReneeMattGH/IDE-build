
export type BlockchainId = 
  | "ethereum" | "bnb" | "polygon" | "arbitrum" | "optimism" | "base"
  | "stellar" | "solana" | "aptos" | "sui" | "cosmos";

export interface FeatureItem {
  id: string;
  label: string;
  description: string;
}

export interface FeatureCategory {
  id: string;
  label: string;
  icon: string; // lucide icon name
  features: FeatureItem[];
}

export interface SmartContractTemplate {
  id: string;
  name: string;
  description: string;
  files: Record<string, string>; // path -> content
}

export interface DeploymentConfig {
  network: string;
  chainId?: number;
  rpcUrl?: string;
}

export interface SDKIntegration {
  name: string;
  package: string;
  version: string;
}

// New Deep Protocol Primitives

export interface FeatureDependency {
  package: string;
  version: string;
  type: "dev" | "prod";
}

export interface FeatureContractLogic {
  contractName: string;
  sourceCode: string; // Or a template string
  abi?: unknown[];
  bytecode?: string;
}

export interface FeatureFrontendHook {
  name: string;
  code: string;
  imports: string[];
}

export interface FeatureDeploymentScript {
  name: string;
  code: string;
  dependencies: string[]; // e.g. "ethers", "hardhat"
}

export interface FeatureEnvVar {
  name: string;
  description: string;
  required: boolean;
  defaultValue?: string;
}

export interface FeatureApiRoute {
  path: string; // e.g., "pages/api/wallet/create.ts" or "app/api/wallet/route.ts"
  code: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
}

export interface FeaturePage {
  path: string; // e.g., "pages/dashboard.tsx" or "app/dashboard/page.tsx"
  code: string;
  name: string;
}

export interface DeepFeatureDefinition {
  id: string;
  label: string;
  description: string;
  category: string;
  
  // Protocol Primitives
  contracts?: FeatureContractLogic[];
  dependencies?: FeatureDependency[];
  frontendHooks?: FeatureFrontendHook[];
  deploymentScripts?: FeatureDeploymentScript[];
  envVars?: FeatureEnvVar[];
  
  // New Full-Stack Primitives
  apiRoutes?: FeatureApiRoute[];
  pages?: FeaturePage[];
}

export interface BlockchainPlugin {
  id: string;
  name: string;
  icon: string; // unicode or asset path
  features: FeatureCategory[];
  templates: SmartContractTemplate[];
  defaultConfig: DeploymentConfig;
  sdks: SDKIntegration[];
}

export interface GeneratedFile {
  path: string;
  content: string;
}
