
import { DeepFeatureDefinition } from "../types";

export const ACCOUNT_ABSTRACTION_FEATURE: DeepFeatureDefinition = {
  id: "account-abstraction",
  label: "Account Abstraction (ERC-4337)",
  description: "Complete ERC-4337 Smart Account implementation with Paymaster and Bundler support",
  category: "identity",
  
  dependencies: [
    { package: "@account-abstraction/contracts", version: "^0.6.0", type: "prod" },
    { package: "userop", version: "^0.3.0", type: "prod" },
    { package: "ethers", version: "^6.0.0", type: "prod" }
  ],

  envVars: [
    { name: "BUNDLER_URL", description: "Url of the ERC-4337 bundler service", required: true },
    { name: "PAYMASTER_URL", description: "Url of the Paymaster service (optional)", required: false },
    { name: "ENTRYPOINT_ADDRESS", description: "Address of the global EntryPoint contract", required: true, defaultValue: "0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789" }
  ],

  contracts: [
    {
      contractName: "SimpleAccount",
      sourceCode: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.12;

import "@account-abstraction/contracts/core/BaseAccount.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

contract SimpleAccount is BaseAccount, Initializable {
    using ECDSA for bytes32;
    using MessageHashUtils for bytes32;

    address public owner;
    IEntryPoint private immutable _entryPoint;

    event SimpleAccountInitialized(IEntryPoint indexed entryPoint, address indexed owner);

    modifier onlyOwner() {
        _onlyOwner();
        _;
    }

    constructor(IEntryPoint anEntryPoint) {
        _entryPoint = anEntryPoint;
        _disableInitializers();
    }

    function _onlyOwner() internal view {
        //directly from EOA owner, or through the account itself (which gets redirected through execute())
        require(msg.sender == owner || msg.sender == address(this), "only owner");
    }

    function initialize(address anOwner) public virtual initializer {
        _initialize(anOwner);
    }

    function _initialize(address anOwner) internal virtual {
        owner = anOwner;
        emit SimpleAccountInitialized(_entryPoint, owner);
    }

    /// @inheritdoc BaseAccount
    function entryPoint() public view virtual override returns (IEntryPoint) {
        return _entryPoint;
    }

    /// @inheritdoc BaseAccount
    function _validateSignature(UserOperation calldata userOp, bytes32 userOpHash)
    internal virtual override returns (uint256 validationData) {
        bytes32 hash = userOpHash.toEthSignedMessageHash();
        if (owner != hash.recover(userOp.signature)) {
            return SIG_VALIDATION_FAILED;
        }
        return 0;
    }

    function execute(address dest, uint256 value, bytes calldata func) external {
        _requireFromEntryPointOrOwner();
        _call(dest, value, func);
    }

    function _call(address target, uint256 value, bytes memory data) internal {
        (bool success, bytes memory result) = target.call{value: value}(data);
        if (!success) {
            assembly {
                revert(add(result, 32), mload(result))
            }
        }
    }

    function _requireFromEntryPointOrOwner() internal view {
        require(msg.sender == address(entryPoint()) || msg.sender == owner, "account: not Owner or EntryPoint");
    }

    receive() external payable {}
}
`
    }
  ],

  frontendHooks: [
    {
      name: "useSmartAccount",
      imports: [
        "import { useState, useEffect } from 'react';",
        "import { Client, Presets } from 'userop';",
        "import { ethers } from 'ethers';"
      ],
      code: `
export function useSmartAccount(provider, signer) {
  const [smartAccount, setSmartAccount] = useState(null);
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function initAccount() {
      if (!signer || !provider) return;
      
      setLoading(true);
      try {
        const bundlerUrl = process.env.NEXT_PUBLIC_BUNDLER_URL;
        const simpleAccount = await Presets.Builder.SimpleAccount.init(
          signer,
          bundlerUrl
        );
        
        const client = await Client.init(bundlerUrl);
        
        const address = simpleAccount.getSender();
        setAddress(address);
        setSmartAccount({ builder: simpleAccount, client });
      } catch (error) {
        console.error("Error initializing smart account:", error);
      } finally {
        setLoading(false);
      }
    }

    initAccount();
  }, [signer, provider]);

  const sendTransaction = async (to, value, data) => {
    if (!smartAccount) throw new Error("Smart account not initialized");
    
    const res = await smartAccount.client.sendUserOperation(
      smartAccount.builder.execute(to, value, data),
      {
        onBuild: (op) => console.log("Signed UserOp:", op),
      }
    );
    
    return res;
  };

  return { smartAccount, address, loading, sendTransaction };
}
`
    }
  ],
  
  deploymentScripts: [
    {
      name: "deploy-factory.ts",
      dependencies: ["hardhat", "ethers"],
      code: `
import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying AccountFactory with account:", deployer.address);

  const entryPointAddress = process.env.ENTRYPOINT_ADDRESS;
  if (!entryPointAddress) throw new Error("ENTRYPOINT_ADDRESS env var not set");

  const SimpleAccountFactory = await ethers.getContractFactory("SimpleAccountFactory");
  const factory = await SimpleAccountFactory.deploy(entryPointAddress);

  await factory.waitForDeployment();

  console.log("SimpleAccountFactory deployed to:", await factory.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
`
    }
  ],

  pages: [
    {
      name: "Wallet Dashboard",
      path: "src/pages/wallet.tsx",
      code: `
import { useState } from 'react';
import { useSmartAccount } from '@/hooks/useSmartAccount';

export default function WalletDashboard() {
  // Mock provider/signer for demo
  const provider = null; 
  const signer = null;

  const { smartAccount, address, loading, sendTransaction } = useSmartAccount(provider, signer);
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');

  const handleSend = async () => {
    if (!recipient || !amount) return;
    try {
      const tx = await sendTransaction(recipient, ethers.parseEther(amount), "0x");
      console.log("Transaction sent:", tx);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Smart Account Wallet</h1>
      
      <div className="bg-card border rounded-lg p-6 mb-6">
        <h2 className="text-sm font-medium text-muted-foreground mb-2">Your Address</h2>
        <div className="font-mono bg-muted p-3 rounded text-sm">
          {loading ? "Loading..." : address || "Connect Wallet"}
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Recipient</label>
          <input 
            type="text" 
            className="w-full p-2 bg-background border rounded"
            placeholder="0x..."
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Amount (ETH)</label>
          <input 
            type="text" 
            className="w-full p-2 bg-background border rounded"
            placeholder="0.0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <button 
          className="w-full bg-primary text-primary-foreground py-2 rounded font-medium hover:bg-primary/90"
          onClick={handleSend}
          disabled={loading || !smartAccount}
        >
          Send Transaction
        </button>
      </div>
    </div>
  );
}
`
    }
  ],

  apiRoutes: [
    {
      method: "POST",
      path: "src/pages/api/paymaster/sponsor.ts",
      code: `
import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { userOp } = req.body;

  // Mock Paymaster logic
  // In production, verify the userOp and check sponsorship policies
  
  console.log("Sponsoring UserOp:", userOp);

  return res.status(200).json({ 
    paymasterAndData: "0x..." // Signed paymaster data
  });
}
`
    }
  ]
};
