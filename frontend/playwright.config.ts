import { defineConfig } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

function resolveExecutablePath(): string | undefined {
  if (process.env.PLAYWRIGHT_EXECUTABLE_PATH) {
    return process.env.PLAYWRIGHT_EXECUTABLE_PATH;
  }
  const localAppData = process.env.LOCALAPPDATA;
  if (!localAppData) return undefined;
  const cacheDir = path.join(localAppData, "ms-playwright");
  if (!fs.existsSync(cacheDir)) return undefined;

  const entries = fs
    .readdirSync(cacheDir)
    .filter((entry) => entry.startsWith("chromium-"))
    .sort()
    .reverse();

  for (const entry of entries) {
    const candidate = path.join(cacheDir, entry, "chrome-win64", "chrome.exe");
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

const executablePath = resolveExecutablePath();

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000",
    trace: "on-first-retry",
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
});
