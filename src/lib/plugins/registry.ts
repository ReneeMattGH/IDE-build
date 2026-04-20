
import { BlockchainId, FeatureCategory, FeatureItem } from "./types";
import { CHAINS_CONFIG } from "./chain-definitions";
import { FEATURE_CATALOG, FEATURE_CATEGORIES, CategoryId } from "./feature-catalog";

export type { BlockchainId };

export const BLOCKCHAIN_LABELS: Record<BlockchainId, string> = Object.entries(CHAINS_CONFIG).reduce(
  (acc, [id, config]) => ({ ...acc, [id]: config.name }),
  {} as Record<BlockchainId, string>
);

export const BLOCKCHAIN_ICONS: Record<BlockchainId, string> = {
  ethereum: "⟠",
  bnb: "◆",
  polygon: "▲",
  arbitrum: "◈",
  optimism: "⊕",
  base: "◉",
  stellar: "✦",
  solana: "◎",
  aptos: "⬡",
  sui: "〰",
  cosmos: "⚛",
};

class PluginRegistry {
  getFeatures(chain: BlockchainId): FeatureCategory[] {
    const config = CHAINS_CONFIG[chain];
    if (!config) return [];

    // Group features by category
    const groupedFeatures: Record<string, FeatureItem[]> = {};
    
    config.features.forEach(featureId => {
      const featureDef = FEATURE_CATALOG[featureId];
      if (featureDef) {
        if (!groupedFeatures[featureDef.category]) {
          groupedFeatures[featureDef.category] = [];
        }
        groupedFeatures[featureDef.category].push({
          id: featureDef.id,
          label: featureDef.label,
          description: featureDef.description
        });
      }
    });

    // Convert to FeatureCategory array, sorted by strict category order
    const categoryOrder: CategoryId[] = [
      "smart-contracts", "tokens", "defi", "identity", 
      "oracles", "storage", "frontend", "payments", 
      "rwa", "modules", "security"
    ];

    return categoryOrder
      .map(catId => {
        const features = groupedFeatures[catId];
        if (!features || features.length === 0) return null;
        
        const catDef = FEATURE_CATEGORIES[catId];
        return {
          id: catDef.id as string,
          label: catDef.label,
          icon: catDef.icon,
          features
        };
      })
      .filter((c): c is FeatureCategory => c !== null);
  }

  getLabel(chain: BlockchainId): string {
    return BLOCKCHAIN_LABELS[chain];
  }

  getIcon(chain: BlockchainId): string {
    return BLOCKCHAIN_ICONS[chain];
  }
}

export const registry = new PluginRegistry();
