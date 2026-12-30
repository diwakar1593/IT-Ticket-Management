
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

async function signIn(
    page: Page,
    email: string,
    password: string
) {
    await page.goto("/login");

    await page.getByPlaceholder("Enter your email").fill(email);
    await page.getByPlaceholder("Enter your password").fill(password);

    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page).toHaveURL(/\/dashboard$/, {
        timeout: 15000,
    });
}

test.describe("Authentication", () => {

    test("TC-004 — validates required login fields", async ({ page }) => {
        await page.goto("/login");

        await page.getByRole("button", { name: "Sign In" }).click();

        await expect(
            page.getByText("Enter a valid email address")
        ).toBeVisible();

        await expect(
            page.getByText("Password is required")
        ).toBeVisible();
    });

    test("TC-002 — rejects invalid credentials", async ({ page }) => {
        const email = env.E2E_INVALID_EMAIL;
        const password = env.E2E_INVALID_PASSWORD;

        test.skip(
            !email || !password,
            "Configure E2E_INVALID_EMAIL and E2E_INVALID_PASSWORD."
        );

        await page.goto("/login");

        await page.getByPlaceholder("Enter your email").fill(email!);
        await page.getByPlaceholder("Enter your password").fill(password!);

        await page.getByRole("button", { name: "Sign In" }).click();

        await expect(
            page.getByRole("alert")
        ).toContainText(/login failed|invalid|credentials/i, {
            timeout: 15000,
        });

        await expect(page).toHaveURL(/\/login$/);
    });

    test("TC-008 — logs out and protects the dashboard", async ({ page }) => {
        const { email, password } = credentials.employee;

        test.skip(
            !email || !password,
            "Configure employee test credentials."
        );

        await signIn(page, email, password);

        await page.getByRole("button", {
            name: "Logout",
        }).click();

        await expect(page).toHaveURL(/\/login$/);

        await page.goto("/tickets");

        await expect(page).toHaveURL(/\/login$/);
    });
});

test.describe("Role-based route access", () => {

    const roleCases = [
        {
            label: "EMPLOYEE",
            env: credentials.employee,
            allowed: [
                "/dashboard",
                "/tickets",
                "/tickets/create",
            ],
            denied: [
                "/support-queue",
                "/users",
                "/departments",
                "/reports",
            ],
        },
        {
            label: "SUPPORT_ENGINEER",
            env: credentials.support,
            allowed: [
                "/dashboard",
                "/tickets",
                "/tickets/create",
                "/support-queue",
            ],
            denied: [
                "/users",
                "/departments",
                "/reports",
            ],
        },
        {
            label: "ADMIN",
            env: credentials.admin,
            allowed: [
                "/dashboard",
                "/tickets",
                "/tickets/create",
                "/support-queue",
                "/users",
                "/departments",
                "/reports",
            ],
            denied: [],
        },
        {
            label: "MANAGER",
            env: credentials.manager,
            allowed: [
                "/dashboard",
                "/tickets",
                "/reports",
            ],
            denied: [
                "/support-queue",
                "/users",
                "/departments",
            ],
        },
    ];

    for (const role of roleCases) {

        test(`${role.label} — allowed routes`, async ({ page }) => {
            test.skip(
                !role.env.email || !role.env.password,
                `Configure ${role.label} test credentials.`
            );

            await signIn(
                page,
                role.env.email,
                role.env.password
            );

            for (const route of role.allowed) {
                await page.goto(route);

                await expect(page).toHaveURL(
                    new RegExp(
                        route.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$"
                    )
                );

                await expect(page.locator("body"))
                    .not.toContainText(
                        /something went wrong|uncaught error/i
                    );
            }
        });

        for (const route of role.denied) {

            test(`${role.label} — denies ${route}`, async ({ page }) => {
                test.skip(
                    !role.env.email || !role.env.password,
                    `Configure ${role.label} test credentials.`
                );

                await signIn(
                    page,
                    role.env.email,
                    role.env.password
                );

                await page.goto(route);

                // RoleProtectedRoute redirects unauthorized users to dashboard.
                await expect(page).toHaveURL(/\/dashboard$/);
            });
        }
    }
});
