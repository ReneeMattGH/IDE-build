import { Router, Request, Response } from "express";
import { callGemini } from "../../server/aiCaller";

const router = Router();

// Route to handle chat completions
router.post("/chat", async (req: Request, res: Response): Promise<void> => {
  try {
    const { message } = req.body;

    if (!message) {
      res.status(400).json({ error: "Message is required" });
      return;
    }

    const reply = await callGemini(
      "You are a helpful Web3 development assistant.",
      message
    );

    res.json({ reply });
  } catch (error: any) {
    console.error("Error with Gemini API:", error);
    res.status(error.message?.includes("not configured") ? 503 : 500).json({ 
      error: error.message || "Failed to get response from AI" 
    });
  }
});

// Route to handle 4-phase generation pipeline AI calls
router.post("/generate", async (req: Request, res: Response): Promise<void> => {
  try {
    const { system, user } = req.body;

    if (!user) {
      res.status(400).json({ error: "User prompt is required" });
      return;
    }

    const text = await callGemini(system || "You are a helpful Web3 dApp generator assistant.", user);

    res.json({ text });
  } catch (error: any) {
    console.error("Error with Gemini API during generation:", error);
    res.status(error.message?.includes("not configured") ? 503 : 500).json({ 
      error: error.message || "Failed to generate project content" 
    });
  }
});

export default router;
