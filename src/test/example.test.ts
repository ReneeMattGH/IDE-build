import { describe, it, expect } from "vitest";
import { generator } from "@/lib/ai/generator";

describe("example", () => {
  it("should pass", () => {
    expect(true).toBe(true);
  });
});

describe("generator", () => {
  it("adds RPC API routes for non-EVM chains", async () => {
    const res = await generator.generate({
      chain: "cosmos",
      features: [],
      prompt: "simple wallet and transfer app",
    });

    expect(res.files.has("src/app/api/[chain]/wallet/route.ts")).toBe(true);
    expect(res.files.has("src/app/api/[chain]/transfer/route.ts")).toBe(true);
    expect(res.files.has("hardhat.config.ts")).toBe(false);

    const page = res.files.get("src/app/page.tsx") || "";
    expect(page.includes("/api/${chain}/wallet")).toBe(true);
    expect(page.includes("/api/${chain}/transfer")).toBe(true);
  });
});
