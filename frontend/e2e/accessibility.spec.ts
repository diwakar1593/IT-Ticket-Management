
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const env = (
    globalThis as typeof globalThis & {
        process?: {
            env: Record<string, string | undefined>;
        };
    }
).process?.env ?? {};

const credentials = {
    employee: {
        email: env.E2E_EMPLOYEE_EMAIL ?? "",
        password: env.E2E_EMPLOYEE_PASSWORD ?? "",
    },
    support: {
        email: env.E2E_SUPPORT_EMAIL ?? "",
        password: env.E2E_SUPPORT_PASSWORD ?? "",
    },
    admin: {
        email: env.E2E_ADMIN_EMAIL ?? "",
        password: env.E2E_ADMIN_PASSWORD ?? "",
    },
    manager: {
        email: env.E2E_MANAGER_EMAIL ?? "",
        password: env.E2E_MANAGER_PASSWORD ?? "",
    },
};

async function signIn(
    page: Page,
    user: { email: string; password: string }
) {
    await page.goto("/login");

    await page.getByPlaceholder("Enter your email").fill(user.email);
    await page.getByPlaceholder("Enter your password").fill(user.password);

    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page).toHaveURL(/\/dashboard$/, {
        timeout: 15000,
    });
}

async function runAccessibilityScan(
    page: Page,
    pageName: string
) {
    const results = await new AxeBuilder({ page })
        .withTags([
            "wcag2a",
            "wcag2aa",
            "wcag21a",
            "wcag21aa",
        ])
        .analyze();

    const violations = results.violations.map(violation => ({
        id: violation.id,
        impact: violation.impact,
        description: violation.description,
        help: violation.help,
        nodes: violation.nodes.map(node => ({
            target: node.target,
            summary: node.failureSummary,
        })),
    }));

    expect(
        violations,
        `Accessibility violations found on ${pageName}:\n${JSON.stringify(
            violations,
            null,
            2
        )}`
    ).toEqual([]);
}

async function scanRoutes(
    page: Page,
    routes: string[]
) {
    for (const route of routes) {
        await page.goto(route);

        await expect(page.locator("body")).not.toContainText(
            /uncaught error|something went wrong/i
        );

        await runAccessibilityScan(page, route);
    }
}

test.describe("Accessibility — Public Pages", () => {
    test("ACC-001 — Login page WCAG accessibility", async ({ page }) => {
        await page.goto("/login");

        await expect(
            page.getByRole("button", { name: "Sign In" })
        ).toBeVisible();

        await runAccessibilityScan(page, "Login page");
    });
});

test.describe("Accessibility — Employee", () => {
    test.beforeEach(async ({ page }) => {
        test.skip(
            !credentials.employee.email || !credentials.employee.password,
            "Employee credentials are required."
        );

        await signIn(page, credentials.employee);
    });

    test("ACC-002 — Employee pages WCAG accessibility", async ({ page }) => {
        await scanRoutes(page, [
            "/dashboard",
            "/tickets",
            "/tickets/create",
        ]);
    });
});

test.describe("Accessibility — Support Engineer", () => {
    test.beforeEach(async ({ page }) => {
        test.skip(
            !credentials.support.email || !credentials.support.password,
            "Support Engineer credentials are required."
        );

        await signIn(page, credentials.support);
    });

    test("ACC-003 — Support Engineer pages WCAG accessibility", async ({ page }) => {
        await scanRoutes(page, [
            "/dashboard",
            "/tickets",
            "/tickets/create",
            "/support-queue",
        ]);
    });
});

test.describe("Accessibility — Admin", () => {
    test.beforeEach(async ({ page }) => {
        test.skip(
            !credentials.admin.email || !credentials.admin.password,
            "Admin credentials are required."
        );

        await signIn(page, credentials.admin);
    });

    test("ACC-004 — Admin pages WCAG accessibility", async ({ page }) => {
        await scanRoutes(page, [
            "/dashboard",
            "/tickets",
            "/tickets/create",
            "/support-queue",
            "/users",
            "/departments",
            "/reports",
        ]);
    });
});

test.describe("Accessibility — Manager", () => {
    test.beforeEach(async ({ page }) => {
        test.skip(
            !credentials.manager.email || !credentials.manager.password,
            "Manager credentials are required."
        );

        await signIn(page, credentials.manager);
    });

    test("ACC-005 — Manager pages WCAG accessibility", async ({ page }) => {
        await scanRoutes(page, [
            "/dashboard",
            "/tickets",
            "/reports",
        ]);
    });
});
