import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const SCREENSHOT_DIR = path.resolve(process.cwd(), "../docs/screenshots");

async function dragCardToColumn(
  page: import("@playwright/test").Page,
  cardTitle: string,
  targetStatus: "TODO" | "IN_PROGRESS" | "COMPLETED"
) {
  const card = page
    .locator('[data-testid^="kanban-card-"]', { hasText: cardTitle })
    .first();
  const titleEl = card.locator("h3");
  const titleBox = await titleEl.boundingBox();
  const col = page.getByTestId(`kanban-column-${targetStatus}`);
  const colBox = await col.boundingBox();
  if (!titleBox || !colBox) {
    throw new Error(`Missing bounding box for ${cardTitle} or ${targetStatus}`);
  }
  await page.mouse.move(titleBox.x + 20, titleBox.y + 8);
  await page.mouse.down();
  await page.mouse.move(titleBox.x + 40, titleBox.y + 16, { steps: 4 });
  await page.mouse.move(colBox.x + colBox.width / 2, colBox.y + 120, {
    steps: 12,
  });
  await page.mouse.up();
}

test.describe("TaskFlow full-stack integration", () => {
  test("full workflow: priority, CRUD, board, calendar, analytics, settings, token invalidation, cross-user isolation, responsiveness", async ({
    browser,
    page,
  }) => {
    test.setTimeout(120_000);
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

    const hydrationWarnings: string[] = [];
    const unexpectedErrors: string[] = [];
    page.on("console", (msg) => {
      const txt = msg.text();
      if (/hydrat|mismatch|did not match/i.test(txt)) {
        hydrationWarnings.push(txt);
      } else if (
        msg.type() === "error" &&
        !/the server responded with a status of 401\b/.test(txt)
      ) {
        unexpectedErrors.push(txt);
      }
    });
    page.on("pageerror", (err) => unexpectedErrors.push(err.message));

    const unique = Date.now().toString(36);
    const email = `demo_${unique}@taskflow.local`;
    const initialPassword = "Password123!";
    const rotatedPassword = "RotatedPass123!";
    const fullName = "Alex Rivera";
    const updatedName = "Alex M. Rivera";

    // 1. Protected route redirects unauthenticated user to /login
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "login-desktop.png"),
      fullPage: true,
    });

    // 2. Register disposable User A
    await page.getByRole("link", { name: /create one/i }).click();
    await expect(page).toHaveURL(/\/register/);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "register-desktop.png"),
      fullPage: true,
    });
    await page.getByLabel("Full name").fill(fullName);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(initialPassword);
    await page.getByLabel("Confirm password", { exact: true }).fill(initialPassword);
    await page.getByRole("button", { name: /create account/i }).click();

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 25_000 });
    await expect(
      page.getByRole("heading", { name: `Welcome, ${fullName}` })
    ).toBeVisible({ timeout: 15_000 });

    // Verify no JWT stored in localStorage or sessionStorage
    const storageCheck = await page.evaluate(() => ({
      localKeys: Object.keys(window.localStorage),
      sessionKeys: Object.keys(window.sessionStorage),
    }));
    expect(storageCheck.localKeys.join(",")).not.toContain("token");
    expect(storageCheck.sessionKeys.join(",")).not.toContain("token");

    // 3. Create 3 tasks covering High/Medium/Low priorities, Overdue, Upcoming, Completed
    const today = new Date();
    const toIso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;
    const overdueDate = "2025-01-15";
    const upcomingDate = toIso(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2));
    const midMonthDate = toIso(new Date(today.getFullYear(), today.getMonth(), 15));

    await page.getByRole("button", { name: /new task/i }).first().click();
    await page.getByLabel("Title").fill("Audit Neon Indexes");
    await page.getByLabel("Description").fill("Verify composite user_id indexes");
    await page.getByLabel("Status", { exact: true }).selectOption("TODO");
    await page.getByLabel("Priority", { exact: true }).selectOption("HIGH");
    await page.getByLabel("Due date").fill(overdueDate);
    await page.getByRole("button", { name: /create task/i }).click();
    await expect(page.getByText("Audit Neon Indexes").first()).toBeVisible();

    await page.getByRole("button", { name: /new task/i }).first().click();
    await page.getByLabel("Title").fill("Deploy TaskFlow Frontend");
    await page.getByLabel("Description").fill("Configure Vercel runtime proxy URL");
    await page.getByLabel("Status", { exact: true }).selectOption("IN_PROGRESS");
    await page.getByLabel("Priority", { exact: true }).selectOption("MEDIUM");
    await page.getByLabel("Due date").fill(upcomingDate);
    await page.getByRole("button", { name: /create task/i }).click();
    await expect(page.getByText("Deploy TaskFlow Frontend").first()).toBeVisible();

    await page.getByRole("button", { name: /new task/i }).first().click();
    await page.getByLabel("Title").fill("Finalize Release Notes");
    await page.getByLabel("Description").fill("Document REST endpoints and Swagger UI");
    await page.getByLabel("Status", { exact: true }).selectOption("COMPLETED");
    await page.getByLabel("Priority", { exact: true }).selectOption("LOW");
    await page.getByLabel("Due date").fill(midMonthDate);
    await page.getByRole("button", { name: /create task/i }).click();
    await expect(page.getByText("Finalize Release Notes").first()).toBeVisible();

    // 4. Dashboard analytics verification & desktop screenshot
    await expect(page.getByLabel("Task statistics")).toContainText("3");
    await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "33");
    await expect(page.getByLabel("Upcoming deadlines")).toContainText("Deploy TaskFlow Frontend");
    await expect(page.getByLabel("Overdue tasks")).toContainText("Audit Neon Indexes");
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "dashboard-desktop.png"),
      fullPage: true,
    });

    // Grab task ID of Audit Neon Indexes for cross-user isolation check
    const tasksListRes = await page.evaluate(async () => {
      const r = await fetch("/api/tasks?size=10");
      return r.json();
    });
    const ownedTaskId = tasksListRes.content.find(
      (t: { title: string; id: string }) => t.title === "Audit Neon Indexes"
    )?.id as string;
    expect(ownedTaskId).toBeTruthy();

    // Cross-user isolation check using an isolated browser context for User B
    const userBContext = await browser.newContext();
    const userBPage = await userBContext.newPage();
    await userBPage.goto("/register");
    await userBPage.getByLabel("Full name").fill("Other User");
    await userBPage.getByLabel("Email").fill(`other_${unique}@taskflow.local`);
    await userBPage.getByLabel("Password", { exact: true }).fill(initialPassword);
    await userBPage.getByLabel("Confirm password", { exact: true }).fill(initialPassword);
    await userBPage.getByRole("button", { name: /create account/i }).click();
    await expect(userBPage).toHaveURL(/\/dashboard/, { timeout: 25_000 });

    const crossAccessStatus = await userBPage.evaluate(async (id) => {
      const r = await fetch(`/api/tasks/${id}`);
      return r.status;
    }, ownedTaskId);
    expect(crossAccessStatus).toBe(404);
    await userBContext.close();

    // 5. All Tasks: Priority badges, Priority sorting, Status + Priority filters, Search & Edit
    await page.getByRole("link", { name: "All Tasks", exact: true }).first().click();
    await expect(page).toHaveURL(/\/tasks/);
    await expect(page.getByText("3 tasks found")).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "tasks-desktop.png"),
      fullPage: true,
    });

    await page.getByLabel("Sort tasks by").selectOption("priority");
    await expect(page.locator("tbody tr").first()).toContainText("Audit Neon Indexes");
    await page.getByLabel("Filter by priority").selectOption("HIGH");
    await expect(page.getByText("1 task found")).toBeVisible();
    await page.getByRole("button", { name: /clear filters/i }).first().click();
    await expect(page.getByText("3 tasks found")).toBeVisible();

    // Search (matches description + empty search state) & Edit
    await page.getByLabel("Search tasks").fill("NoMatchingTaskXYZ");
    await expect(page.getByText("0 tasks found")).toBeVisible();
    await expect(page.getByText(/no matching tasks/i)).toBeVisible();
    await page.getByRole("button", { name: /clear filters/i }).first().click();

    await page.getByLabel("Search tasks").fill("composite");
    await expect(page.getByText("1 task found")).toBeVisible();
    await page.getByRole("button", { name: "Edit Audit Neon Indexes" }).first().click();
    await page.getByLabel("Title").fill("Audit Neon Composite Indexes");
    await page.getByRole("button", { name: /save changes/i }).click();
    await expect(page.getByText("Audit Neon Composite Indexes").first()).toBeVisible();

    // 6. Kanban Board (/board): real pointer drag-and-drop across all 6 transitions, empty column, edge cases & keyboard
    await page.getByRole("link", { name: "Board", exact: true }).first().click();
    await expect(page).toHaveURL(/\/board/);
    const todoCol = page.getByTestId("kanban-column-TODO");
    const progCol = page.getByTestId("kanban-column-IN_PROGRESS");
    const doneCol = page.getByTestId("kanban-column-COMPLETED");
    await expect(todoCol).toContainText("Audit Neon Composite Indexes");
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "board-desktop.png"),
      fullPage: true,
    });

    // Empty the Completed column temporarily so we also test dropping into an empty column
    await dragCardToColumn(page, "Finalize Release Notes", "IN_PROGRESS");
    await expect(progCol).toContainText("Finalize Release Notes");
    await expect(doneCol).toContainText(/no completed tasks/i);

    let boardPutCount = 0;
    const onBoardReq = (req: import("@playwright/test").Request) => {
      if (req.method() === "PUT" && req.url().includes("/api/tasks/")) {
        boardPutCount++;
      }
    };
    page.on("request", onBoardReq);

    // Exercise all 6 status transitions on Audit Neon Composite Indexes via real pointer drag
    const transitions: Array<["TODO" | "IN_PROGRESS" | "COMPLETED", "TODO" | "IN_PROGRESS" | "COMPLETED"]> = [
      ["TODO", "IN_PROGRESS"],
      ["IN_PROGRESS", "COMPLETED"],
      ["COMPLETED", "IN_PROGRESS"],
      ["IN_PROGRESS", "TODO"],
      ["TODO", "COMPLETED"],
      ["COMPLETED", "TODO"],
    ];
    for (const [, to] of transitions) {
      const putPromise = page.waitForResponse(
        (res) =>
          res.request().method() === "PUT" &&
          res.url().includes("/api/tasks/") &&
          res.status() === 200
      );
      await dragCardToColumn(page, "Audit Neon Composite Indexes", to);
      await putPromise;
      await expect(page.getByTestId(`kanban-column-${to}`)).toContainText(
        "Audit Neon Composite Indexes"
      );
    }

    // Dropping into the same column or outside any column must NOT fire PUT
    const putsAfterTransitions = boardPutCount;
    await dragCardToColumn(page, "Audit Neon Composite Indexes", "TODO");
    await page.waitForTimeout(250);
    expect(boardPutCount).toBe(putsAfterTransitions);

    const cardTitleBox = await page
      .locator('[data-testid^="kanban-card-"]', {
        hasText: "Audit Neon Composite Indexes",
      })
      .first()
      .locator("h3")
      .boundingBox();
    const searchBarBox = await page.getByLabel("Search board tasks").boundingBox();
    if (cardTitleBox && searchBarBox) {
      await page.mouse.move(cardTitleBox.x + 20, cardTitleBox.y + 8);
      await page.mouse.down();
      await page.mouse.move(searchBarBox.x + 40, searchBarBox.y + 10, { steps: 8 });
      await page.mouse.up();
      await page.waitForTimeout(250);
      expect(boardPutCount).toBe(putsAfterTransitions);
    }
    page.off("request", onBoardReq);

    // Keyboard move TODO -> IN_PROGRESS (wait for active drag state & measured rects)
    const dragHandle = todoCol.getByRole("button", {
      name: "Drag task Audit Neon Composite Indexes",
    });
    await dragHandle.focus();
    await page.keyboard.press("Space");
    await expect(dragHandle).toHaveAttribute("aria-pressed", "true");
    await page.waitForTimeout(150);
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(150);
    const kbPut = page.waitForResponse(
      (res) =>
        res.request().method() === "PUT" &&
        res.url().includes("/api/tasks/") &&
        res.status() === 200
    );
    await page.keyboard.press("Space");
    await kbPut;
    await expect(progCol).toContainText("Audit Neon Composite Indexes");

    // Restore Finalize Release Notes back into Completed via pointer drag
    const restorePut = page.waitForResponse(
      (res) =>
        res.request().method() === "PUT" &&
        res.url().includes("/api/tasks/") &&
        res.status() === 200
    );
    await dragCardToColumn(page, "Finalize Release Notes", "COMPLETED");
    await restorePut;
    await expect(doneCol).toContainText("Finalize Release Notes");

    // Reload /board and confirm PostgreSQL persistence
    await page.reload({ waitUntil: "networkidle" });
    await expect(progCol).toContainText("Audit Neon Composite Indexes");
    await expect(doneCol).toContainText("Finalize Release Notes");

    // Verify Dashboard & All Tasks reflect the moved task status cleanly
    await page.getByRole("link", { name: "Dashboard", exact: true }).first().click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByLabel("Task statistics")).toContainText("In Progress2");
    await page.getByRole("link", { name: "All Tasks", exact: true }).first().click();
    await expect(page).toHaveURL(/\/tasks/);
    await expect(
      page
        .locator("tbody tr", { hasText: "Audit Neon Composite Indexes" })
        .first()
        .getByRole("combobox")
    ).toHaveValue("IN_PROGRESS");

    // 7. Calendar View (/calendar): navigation, prefilled date task create, screenshot
    await page.getByRole("link", { name: "Calendar", exact: true }).first().click();
    await expect(page).toHaveURL(/\/calendar/);
    await expect(page.getByText("Finalize Release Notes").first()).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "calendar-desktop.png"),
      fullPage: true,
    });

    await page.getByRole("button", { name: "Next month" }).click();
    await page.getByRole("button", { name: /^today$/i }).click();

    await page.getByRole("button", { name: /^add$/i }).click();
    await page.getByLabel("Title").fill("Calendar Follow-Up");
    await page.getByRole("button", { name: /create task/i }).click();
    await expect(page.getByText("Calendar Follow-Up").first()).toBeVisible();

    // 8. Profile Settings (/settings): screenshot + name update
    await page.getByRole("link", { name: "Settings", exact: true }).first().click();
    await expect(page).toHaveURL(/\/settings/);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "settings-desktop.png"),
      fullPage: true,
    });
    await page.getByLabel("Full name").fill(updatedName);
    await page.getByRole("button", { name: /save changes/i }).click();
    await expect(page.locator("aside")).toContainText(updatedName);

    // 9. Mobile screenshots (390px) and responsive zero-overflow check across 360-1440px
    const mobileCaptureRoutes = [
      { route: "/dashboard", file: "dashboard-mobile-390.png" },
      { route: "/tasks", file: "tasks-mobile-390.png" },
      { route: "/board", file: "board-mobile-390.png" },
      { route: "/calendar", file: "calendar-mobile-390.png" },
      { route: "/settings", file: "settings-mobile-390.png" },
    ];
    for (const item of mobileCaptureRoutes) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(item.route, { waitUntil: "networkidle" });
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, item.file),
        fullPage: true,
      });
      for (const width of [360, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 844 });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        expect(overflow, `Overflow at ${item.route} (${width}px)`).toBe(false);
      }
    }

    // 10. Clean up disposable tasks cleanly
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/tasks", { waitUntil: "networkidle" });
    for (const title of [
      "Audit Neon Composite Indexes",
      "Deploy TaskFlow Frontend",
      "Finalize Release Notes",
      "Calendar Follow-Up",
    ]) {
      await page.getByRole("button", { name: `Delete ${title}` }).first().click();
      await page.getByRole("button", { name: /^delete task$/i }).click();
      await expect(page.getByText(title).first()).not.toBeVisible();
    }

    // 11. Change password -> forces re-login, rejects old password, accepts new password
    await page.goto("/settings", { waitUntil: "networkidle" });
    await page.getByLabel("Current password", { exact: true }).fill(initialPassword);
    await page.getByLabel("New password", { exact: true }).fill(rotatedPassword);
    await page.getByLabel("Confirm new password", { exact: true }).fill(rotatedPassword);
    await page.getByRole("button", { name: /change password/i }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(initialPassword);
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page.getByText("Invalid email or password")).toBeVisible();

    await page.getByLabel("Password", { exact: true }).fill(rotatedPassword);
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 25_000 });
    await expect(
      page.getByRole("heading", { name: `Welcome, ${updatedName}` })
    ).toBeVisible({ timeout: 15_000 });

    // 12. Logout restores unauthenticated state & zero hydration/runtime errors
    await page.getByRole("button", { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login/);
    expect(hydrationWarnings).toEqual([]);
    expect(unexpectedErrors).toEqual([]);
  });
});
