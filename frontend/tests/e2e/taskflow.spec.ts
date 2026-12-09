import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const SCREENSHOT_DIR = path.resolve(process.cwd(), "../docs/screenshots");

test.describe("TaskFlow full-stack integration", () => {
  test("registration, CRUD, search, filter, session restore, responsiveness, and logout", async ({
    page,
  }) => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

    const unique = Date.now().toString(36);
    const email = `pw_${unique}@taskflow.local`;
    const password = "Password123!";
    const fullName = "Playwright Smoke";

    // 1. Protected route redirects unauthenticated user to /login
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "login-desktop.png"),
      fullPage: true,
    });

    // 2. Register a disposable account
    await page.getByRole("link", { name: /create one/i }).click();
    await expect(page).toHaveURL(/\/register/);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "register-desktop.png"),
      fullPage: true,
    });
    await page.getByLabel("Full name").fill(fullName);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByLabel("Confirm password", { exact: true }).fill(password);
    await page.getByRole("button", { name: /create account/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(
      page.getByRole("heading", { name: `Welcome, ${fullName}` })
    ).toBeVisible();

    // Verify no JWT stored in localStorage or sessionStorage
    const storageCheck = await page.evaluate(() => ({
      localKeys: Object.keys(window.localStorage),
      sessionKeys: Object.keys(window.sessionStorage),
    }));
    expect(storageCheck.localKeys.join(",")).not.toContain("token");
    expect(storageCheck.sessionKeys.join(",")).not.toContain("token");

    // 3. Create 2 tasks (one overdue TODO, one upcoming IN_PROGRESS)
    await page.getByRole("button", { name: /new task/i }).first().click();
    await page.getByLabel("Title").fill("Audit Neon Indexes");
    await page.getByLabel("Description").fill("Verify composite user_id indexes");
    await page.getByLabel("Status", { exact: true }).selectOption("TODO");
    await page.getByLabel("Due date").fill("2025-01-15");
    await page.getByRole("button", { name: /create task/i }).click();
    await expect(page.getByText("Audit Neon Indexes").first()).toBeVisible();

    await page.getByRole("button", { name: /new task/i }).first().click();
    await page.getByLabel("Title").fill("Deploy TaskFlow Frontend");
    await page.getByLabel("Description").fill("Configure Vercel rewrite proxy");
    await page.getByLabel("Status", { exact: true }).selectOption("IN_PROGRESS");
    await page.getByLabel("Due date").fill("2026-12-12");
    await page.getByRole("button", { name: /create task/i }).click();
    await expect(page.getByText("Deploy TaskFlow Frontend").first()).toBeVisible();

    // Verify dashboard stats reflect both tasks
    await expect(page.getByLabel("Task statistics")).toContainText("Total Tasks");
    await expect(page.getByLabel("Task statistics")).toContainText("2");
    await expect(page.getByLabel("Task statistics")).toContainText("Overdue");
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "dashboard-desktop.png"),
      fullPage: true,
    });

    // 4. Navigate to /tasks
    await page.getByRole("link", { name: "All Tasks", exact: true }).first().click();
    await expect(page).toHaveURL(/\/tasks/);
    await expect(page.getByText("Audit Neon Indexes").first()).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "tasks-desktop.png"),
      fullPage: true,
    });

    // 5. Edit a task
    await page.getByRole("button", { name: "Edit Audit Neon Indexes" }).first().click();
    const titleInput = page.getByLabel("Title");
    await titleInput.fill("Audit Neon Composite Indexes");
    await page.getByRole("button", { name: /save changes/i }).click();
    await expect(page.getByText("Audit Neon Composite Indexes").first()).toBeVisible();

    // 6. Change status inline
    const statusSelect = page
      .getByLabel("Status for Audit Neon Composite Indexes")
      .first();
    await statusSelect.selectOption("COMPLETED");
    await expect(statusSelect).toHaveValue("COMPLETED");

    // 7. Search and Status Filter
    await page.getByLabel("Search tasks").fill("Composite");
    await expect(page.getByText("1 task found")).toBeVisible();
    await page.getByLabel("Filter by status").selectOption("COMPLETED");
    await expect(page.getByText("Audit Neon Composite Indexes").first()).toBeVisible();
    await page.getByRole("button", { name: /clear filters/i }).first().click();
    await expect(page.getByText("2 tasks found")).toBeVisible();

    // 8. Browser refresh restores authenticated session
    await page.reload();
    await expect(page).toHaveURL(/\/tasks/);
    await expect(page.getByText("Audit Neon Composite Indexes").first()).toBeVisible();

    // 9. Verify responsive layout across required widths with zero horizontal overflow
    const viewports = [
      { width: 360, height: 800 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ];
    for (const vp of viewports) {
      await page.setViewportSize(vp);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow, `Horizontal overflow detected at ${vp.width}px`).toBe(false);
      if (vp.width === 390) {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "tasks-mobile-390.png"),
          fullPage: true,
        });
      }
    }

    // Check mobile dashboard screenshot too
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/dashboard");
    await expect(
      page.getByRole("heading", { name: `Welcome, ${fullName}` })
    ).toBeVisible();
    await expect(page.getByLabel("Task statistics")).toContainText("Total Tasks");
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "dashboard-mobile-390.png"),
      fullPage: true,
    });

    // 10. Clean up both disposable tasks via Delete confirmation dialog
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/tasks");

    await page
      .getByRole("button", { name: "Delete Audit Neon Composite Indexes" })
      .first()
      .click();
    await page.getByRole("button", { name: /^delete task$/i }).click();
    await expect(page.getByText("1 task found")).toBeVisible();

    await page
      .getByRole("button", { name: "Delete Deploy TaskFlow Frontend" })
      .first()
      .click();
    await page.getByRole("button", { name: /^delete task$/i }).click();
    await expect(page.getByText(/no tasks yet/i)).toBeVisible();

    // 11. Logout, invalid login feedback & valid re-login verification
    await page.getByRole("button", { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill("WrongPassword1!");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page.getByText("Invalid email or password")).toBeVisible();

    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(
      page.getByRole("heading", { name: `Welcome, ${fullName}` })
    ).toBeVisible();
  });
});
