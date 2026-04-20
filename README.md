# ChainForge IDE

## Project info

AI-powered blockchain IDE built with Vite + React + TypeScript.

## AI Configuration

To use the 4-phase generation pipeline, you need to set up an OpenAI API key.

1. Create a `.env` file in the root directory.
2. Add your OpenAI API key:
   ```env
   DAPP_AI_API_KEY=your_openai_api_key_here
   PORT=3001
   ```

## Getting Started

Follow these steps to run the IDE and the AI backend:

```sh
# Terminal 1: Run the AI backend
npm run server

# Terminal 2: Run the IDE frontend
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS
