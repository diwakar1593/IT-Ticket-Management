
import { expect, test, type Page } from "@playwright/test";

const env = (
    globalThis as typeof globalThis & {
        process?: {
            env: Record<string, string | undefined>;
        };
    }
).process?.env ?? {};

const admin = {
    email: env.E2E_ADMIN_EMAIL ?? "",
    password: env.E2E_ADMIN_PASSWORD ?? "",
};

const employee = {
    email: env.E2E_EMPLOYEE_EMAIL ?? "",
    password: env.E2E_EMPLOYEE_PASSWORD ?? "",
};

const manager = {
    email: env.E2E_MANAGER_EMAIL ?? "",
    password: env.E2E_MANAGER_PASSWORD ?? "",
};

async function signIn(
    page: Page,
    credentials: { email: string; password: string }
) {
    await page.goto("/login");

    await page.getByPlaceholder("Enter your email").fill(credentials.email);
    await page.getByPlaceholder("Enter your password").fill(credentials.password);

    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page).toHaveURL(/\/dashboard$/, {
        timeout: 15000,
    });
}

async function openReports(
    page: Page,
    credentials: { email: string; password: string }
) {
    await signIn(page, credentials);
    await page.goto("/reports");

    await expect(
        page.locator("#main-content").getByRole("heading", {
            name: "Reports & Analytics",
            exact: true,
        })
    ).toBeVisible();
}

test.describe("Reports & Analytics", () => {

    test.beforeEach(async ({ page }) => {
        test.skip(
            !admin.email || !admin.password,
            "Admin credentials are required."
        );

        await openReports(page, admin);
    });

    test("TC-REPORT-001 — displays Reports & Analytics page", async ({ page }) => {
        await expect(
            page.locator("#main-content").getByRole("heading", {
                name: "Reports & Analytics",
                exact: true,
            })
        ).toBeVisible();

        await expect(
            page.getByText(
                "Monitor ticket trends, workload and operational performance."
            )
        ).toBeVisible();
    });

    test("TC-REPORT-002 — displays all KPI cards", async ({ page }) => {
        const main = page.locator("#main-content");

        await expect(
            main.getByText("Total Tickets", { exact: true })
        ).toBeVisible();

        await expect(
            main.getByText("Open Tickets", { exact: true })
        ).toBeVisible();

        await expect(
            main.locator("p").filter({
                hasText: /^In Progress$/,
            })
        ).toBeVisible();

        await expect(
            main.getByText("Resolved / Closed", { exact: true })
        ).toBeVisible();
    });

    test("TC-REPORT-003 — displays all date range options", async ({ page }) => {
        const dateRange = page.getByLabel("Select report date range");

        await expect(dateRange).toBeVisible();

        await expect(dateRange.locator("option")).toHaveCount(4);

        await expect(dateRange.locator("option")).toHaveText([
            "Last 7 days",
            "Last 30 days",
            "Last 90 days",
            "All available records",
        ]);
    });

    test("TC-REPORT-004 — filters reports by last 7 days", async ({ page }) => {
        const dateRange = page.getByLabel("Select report date range");

        await dateRange.selectOption("7");

        await expect(
            page.locator("#main-content span").filter({
                hasText: /^Last 7 days$/,
            })
        ).toBeVisible();
        await expect(page.getByText("Total Tickets", { exact: true })).toBeVisible();
    });

    test("TC-REPORT-005 — filters reports by last 30 days", async ({ page }) => {
        const dateRange = page.getByLabel("Select report date range");

        await dateRange.selectOption("30");

        await expect(
            page.locator("#main-content span").filter({
                hasText: /^Last 30 days$/,
            })
        ).toBeVisible();
    });

    test("TC-REPORT-006 — filters reports by last 90 days", async ({ page }) => {
        const dateRange = page.getByLabel("Select report date range");

        await dateRange.selectOption("90");

        await expect(
            page.locator("#main-content span").filter({
                hasText: /^Last 90 days$/,
            })
        ).toBeVisible();
    });

    test("TC-REPORT-007 — displays all available records", async ({ page }) => {
        const dateRange = page.getByLabel("Select report date range");

        await dateRange.selectOption("ALL");

        await expect(
            page.locator("#main-content span").filter({
                hasText: /^All available records$/,
            })
        ).toBeVisible();
    });

    test("TC-REPORT-008 — displays ticket analysis sections", async ({ page }) => {
        await page.getByLabel("Select report date range").selectOption("ALL");

        await expect(
            page.getByRole("heading", { name: "Ticket Analysis" })
        ).toBeVisible();

        await expect(
            page.getByRole("heading", { name: "Ticket Status Distribution" })
        ).toBeVisible();

        await expect(
            page.getByRole("heading", { name: "Ticket Priority Distribution" })
        ).toBeVisible();

        await expect(
            page.getByRole("heading", { name: "Tickets by Category" })
        ).toBeVisible();

        await expect(
            page.getByRole("heading", { name: "Support Engineer Workload" })
        ).toBeVisible();
    });

    test("TC-REPORT-009 — displays recent tickets section", async ({ page }) => {
        await page.getByLabel("Select report date range").selectOption("ALL");

        await expect(
            page.getByRole("heading", { name: "Recent Tickets" })
        ).toBeVisible();
    });

    test("TC-REPORT-010 — refreshes report data", async ({ page }) => {
        const responsePromise = page.waitForResponse(response =>
            response.request().method() === "GET" &&
            new URL(response.url()).pathname.endsWith("/tickets")
        );

        await page.getByRole("button", { name: "Refresh" }).click();

        const response = await responsePromise;

        expect(response.status()).toBe(200);

        await expect(
            page.locator("#main-content").getByRole("heading", {
                name: "Reports & Analytics",
                exact: true,
            })
        ).toBeVisible();
    });

    test("TC-REPORT-011 — displays reporting period information", async ({ page }) => {
        await expect(
            page.getByText(/Report period is based on ticket creation date/)
        ).toBeVisible();

        await expect(
            page.locator("#main-content span").filter({
                hasText: /^Last 30 days$/,
            })
        ).toBeVisible();
    });
});

test.describe("Reports role access", () => {

    test("TC-REPORT-012 — Manager can access Reports", async ({ page }) => {
        test.skip(
            !manager.email || !manager.password,
            "Manager credentials are required."
        );

        await openReports(page, manager);

        await expect(
            page.locator("#main-content").getByRole("heading", {
                name: "Reports & Analytics",
                exact: true,
            })
        ).toBeVisible();
    });

    test("TC-REPORT-013 — Employee cannot access Reports", async ({ page }) => {
        test.skip(
            !employee.email || !employee.password,
            "Employee credentials are required."
        );

        await signIn(page, employee);

        await page.goto("/reports");

        await expect(page).toHaveURL(/\/dashboard$/);
    });
});
