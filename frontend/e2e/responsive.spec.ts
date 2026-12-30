
import { expect, test, type Page } from "@playwright/test";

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

const viewports = [
    { name: "Mobile", width: 375, height: 812 },
    { name: "Tablet", width: 768, height: 1024 },
    { name: "Desktop", width: 1366, height: 768 },
];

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

async function expectNoHorizontalOverflow(page: Page) {
    const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
    }));

    expect(
        dimensions.document,
        `Document has horizontal overflow: ${JSON.stringify(dimensions)}`
    ).toBeLessThanOrEqual(dimensions.viewport + 1);

    expect(
        dimensions.body,
        `Body has horizontal overflow: ${JSON.stringify(dimensions)}`
    ).toBeLessThanOrEqual(dimensions.viewport + 1);
}

async function checkResponsivePage(
    page: Page,
    route: string
) {
    await page.goto(route);

    await expect(page.locator("body")).not.toContainText(
        /uncaught error|something went wrong/i
    );

    await expectNoHorizontalOverflow(page);
}

test.describe("Responsive UI — Login", () => {
    for (const viewport of viewports) {
        test(`${viewport.name} — login page fits screen`, async ({ page }) => {
            await page.setViewportSize({
                width: viewport.width,
                height: viewport.height,
            });

            await page.goto("/login");

            await expect(
                page.getByRole("button", { name: "Sign In" })
            ).toBeVisible();

            await expectNoHorizontalOverflow(page);
        });
    }
});

test.describe("Responsive UI — Employee", () => {
    test.beforeEach(async ({ page }) => {
        test.skip(
            !credentials.employee.email || !credentials.employee.password,
            "Employee credentials are required."
        );

        await signIn(page, credentials.employee);
    });

    for (const viewport of viewports) {
        test(`${viewport.name} — Employee pages fit screen`, async ({ page }) => {
            await page.setViewportSize({
                width: viewport.width,
                height: viewport.height,
            });

            for (const route of [
                "/dashboard",
                "/tickets",
                "/tickets/create",
            ]) {
                await checkResponsivePage(page, route);
            }
        });
    }
});

test.describe("Responsive UI — Support Engineer", () => {
    test.beforeEach(async ({ page }) => {
        test.skip(
            !credentials.support.email || !credentials.support.password,
            "Support Engineer credentials are required."
        );

        await signIn(page, credentials.support);
    });

    for (const viewport of viewports) {
        test(`${viewport.name} — Support pages fit screen`, async ({ page }) => {
            await page.setViewportSize({
                width: viewport.width,
                height: viewport.height,
            });

            for (const route of [
                "/dashboard",
                "/tickets",
                "/tickets/create",
                "/support-queue",
            ]) {
                await checkResponsivePage(page, route);
            }
        });
    }
});

test.describe("Responsive UI — Admin", () => {
    test.beforeEach(async ({ page }) => {
        test.skip(
            !credentials.admin.email || !credentials.admin.password,
            "Admin credentials are required."
        );

        await signIn(page, credentials.admin);
    });

    for (const viewport of viewports) {
        test(`${viewport.name} — Admin pages fit screen`, async ({ page }) => {
            await page.setViewportSize({
                width: viewport.width,
                height: viewport.height,
            });

            for (const route of [
                "/dashboard",
                "/tickets",
                "/tickets/create",
                "/support-queue",
                "/users",
                "/departments",
                "/reports",
            ]) {
                await checkResponsivePage(page, route);
            }
        });
    }
});

test.describe("Responsive UI — Manager", () => {
    test.beforeEach(async ({ page }) => {
        test.skip(
            !credentials.manager.email || !credentials.manager.password,
            "Manager credentials are required."
        );

        await signIn(page, credentials.manager);
    });

    for (const viewport of viewports) {
        test(`${viewport.name} — Manager pages fit screen`, async ({ page }) => {
            await page.setViewportSize({
                width: viewport.width,
                height: viewport.height,
            });

            for (const route of [
                "/dashboard",
                "/tickets",
                "/reports",
            ]) {
                await checkResponsivePage(page, route);
            }
        });
    }
});
