import { expect, test } from "@playwright/test";

test("generates, previews, connects, and deploys a project", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Build the whole stack,")).toBeVisible();

  await page.getByText("Liquid staking dashboard", { exact: false }).first().click();
  await expect(page.locator("textarea")).toContainText("Liquid staking dashboard");
  await page.getByRole("button", { name: "Generate full-stack app" }).click();

  await expect(page.getByText("Latest build ready")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText("Northstar Vault").first()).toBeVisible();
  await page.getByRole("button", { name: "Preview", exact: true }).first().click();
  await expect(page.getByText("Total value locked")).toBeVisible();

  await page.getByRole("button", { name: "Connect wallet" }).click();
  await expect(page.getByText("0x71F…9C2").first()).toBeVisible();

  await page.getByRole("button", { name: "Deploy", exact: true }).click();
  await expect(page.getByText("Deployed", { exact: true })).toBeVisible({ timeout: 5_000 });
  await expect(page.getByText("Deployed NorthstarVault to", { exact: false })).toBeVisible();
});
