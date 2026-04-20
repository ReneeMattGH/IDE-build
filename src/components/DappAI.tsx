"use client";

import { useState, FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Bot, Send, Loader } from "lucide-react";

// Function to send a message to the backend API
async function sendMessage(message: string): Promise<{ reply: string }> {
  const response = await fetch("/backend/ai/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ message }),
  });

  if (!response.ok) {
    throw new Error("Failed to get response from AI");
  }

  return response.json();
}

export function DappAI() {
  const [messages, setMessages] = useState<{ role: "user" | "ai"; content: string }[]>([]);
  const [input, setInput] = useState("");

  const mutation = useMutation({ 
    mutationFn: sendMessage,
    onSuccess: (data) => {
        setMessages((prev) => [...prev, { role: "ai", content: data.reply }]);
    }
   });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    setMessages((prev) => [...prev, { role: "user", content: input }]);
    mutation.mutate(input);
    setInput("");
  };

  return (
    <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 flex flex-col h-[500px]">
      <div className="flex items-center gap-3 mb-4">
        <Bot className="h-6 w-6 text-purple-400" />
        <h3 className="text-lg font-bold text-white">dApp Assistant</h3>
      </div>
      <div className="flex-1 overflow-y-auto pr-4 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : ""}`}>
            <div className={`rounded-lg px-4 py-2 max-w-[80%] text-sm ${msg.role === "user" ? "bg-purple-600 text-white" : "bg-slate-700 text-slate-200"}`}>
              {msg.content}
            </div>
          </div>
        ))}
        {mutation.isPending && (
            <div className="flex justify-start gap-3">
                <div className="rounded-lg px-4 py-2 bg-slate-700 text-slate-200 flex items-center gap-2">
                    <Loader className="h-4 w-4 animate-spin" />
                    <span>Thinking...</span>
                </div>
            </div>
        )}
      </div>
      <form onSubmit={handleSubmit} className="mt-4 flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask your dApp AI..."
          className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-sm text-white placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-purple-500"
        />
        <button type="submit" className="bg-purple-600 text-white rounded-lg p-2 disabled:opacity-50" disabled={mutation.isPending}>
          <Send className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
