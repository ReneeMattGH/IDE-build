# Forge AI Blockchain IDE

Forge is a functional browser prototype for generating complete blockchain applications from a prompt. A build produces a chain-specific smart contract, typed ABI, backend routes, React frontend, deployment script, environment template, and an interactive live preview.

## Prototype workflow

1. Choose a target chain in the builder.
2. Describe an app or start from a template.
3. Generate and inspect the contract, backend, and frontend in the IDE.
4. Switch between code, live preview, and system architecture.
5. Connect the demo wallet and exercise a transaction flow.
6. Deploy the contract to the simulated testnet and inspect the console output.

The prototype generator is deterministic and does not require API credentials. The Express/Gemini endpoint remains available for future model-backed generation through `DAPP_AI_API_KEY`.

## Run locally

```sh
npm install
npm run dev
```

The Vite workbench runs at [http://localhost:8080](http://localhost:8080) and the optional AI server runs at `http://localhost:3001`.

## Verification

```sh
npm run build
npm test
npm run test:e2e
```

The end-to-end test uses the locally installed Chrome browser and covers generation, preview, wallet connection, and deployment.
