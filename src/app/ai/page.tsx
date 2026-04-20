"use client";

import { DappAI } from "@/components/DappAI";

export default function AIPage() {
  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-200 flex items-center justify-center p-8">
      <div className="w-full max-w-2xl">
        <DappAI />
      </div>
    </div>
  );
}
