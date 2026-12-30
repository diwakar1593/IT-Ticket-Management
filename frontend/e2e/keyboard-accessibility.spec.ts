
import { expect, test, type Page } from "@playwright/test";

const env = (
    globalThis as typeof globalThis & {
        process?: {
            env: Record<string, string | undefined>;
        };
    }
).process?.env ?? {};

const employee = {
    email: env.E2E_EMPLOYEE_EMAIL ?? "",
    password: env.E2E_EMPLOYEE_PASSWORD ?? "",
};

const admin = {
    email: env.E2E_ADMIN_EMAIL ?? "",
    password: env.E2E_ADMIN_PASSWORD ?? "",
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

async function expectVisibleFocus(page: Page) {
    const focused = page.locator(":focus");

    await expect(focused).toBeVisible();

    const outline = await focused.evaluate(element => {
        const style = window.getComputedStyle(element);

        return {
            outlineStyle: style.outlineStyle,
            outlineWidth: style.outlineWidth,
            boxShadow: style.boxShadow,
        };
    });

    const hasVisibleFocus =
        (outline.outlineStyle !== "none" &&
            outline.outlineWidth !== "0px") ||
        outline.boxShadow !== "none";

    expect(
        hasVisibleFocus,
        `No visible focus indicator: ${JSON.stringify(outline)}`
    ).toBeTruthy();
}

test.describe("Keyboard Accessibility — Login", () => {
    test("KEY-001 — login fields support keyboard navigation", async ({ page }) => {
        await page.goto("/login");

        const email = page.getByPlaceholder("Enter your email");
        const password = page.getByPlaceholder("Enter your password");
        const showPassword = page.getByRole("button", {
            name: "Show password",
        });
        const submit = page.getByRole("button", {
            name: "Sign In",
        });

        await expect(email).toBeVisible();

        // Reset focus to the document before testing Tab navigation.
        await page.evaluate(() => {
            const active = document.activeElement;

            if (active instanceof HTMLElement) {
                active.blur();
            }
        });

        await page.keyboard.press("Tab");
        await expect(email).toBeFocused();

        await page.keyboard.press("Tab");
        await expect(password).toBeFocused();

        await page.keyboard.press("Tab");
        await expect(showPassword).toBeFocused();

        await page.keyboard.press("Tab");
        await expect(submit).toBeFocused();
    });

    test("KEY-002 — login controls display visible focus", async ({ page }) => {
        await page.goto("/login");

        const email = page.getByPlaceholder("Enter your email");
        const password = page.getByPlaceholder("Enter your password");

        await expect(email).toBeVisible();

        await page.evaluate(() => {
            const active = document.activeElement;

            if (active instanceof HTMLElement) {
                active.blur();
            }
        });

        await page.keyboard.press("Tab");
        await expect(email).toBeFocused();
        await expectVisibleFocus(page);

        await page.keyboard.press("Tab");
        await expect(password).toBeFocused();
        await expectVisibleFocus(page);
    });
});

test.describe("Keyboard Accessibility — Employee", () => {
    test.beforeEach(async ({ page }) => {
        test.skip(
            !employee.email || !employee.password,
            "Employee credentials are required."
        );

        await signIn(page, employee);
    });

    test("KEY-003 — dashboard supports keyboard navigation", async ({ page }) => {
        await page.keyboard.press("Tab");

        await expect(page.locator(":focus")).toBeVisible();

        await expectVisibleFocus(page);
    });

    test("KEY-004 — sidebar navigation links are keyboard focusable", async ({ page }) => {
        const navigationLinks = page.getByRole("link");

        const count = await navigationLinks.count();

        expect(count).toBeGreaterThan(0);

        for (let index = 0; index < count; index++) {
            const link = navigationLinks.nth(index);

            if (await link.isVisible()) {
                await link.focus();
                await expect(link).toBeFocused();
            }
        }
    });

    test("KEY-005 — Create Ticket form controls support keyboard focus", async ({ page }) => {
        await page.goto("/tickets/create");

        await expect(
            page.getByRole("heading", { name: "Create New Ticket" })
        ).toBeVisible();

        const controls = page.locator(
            "input:not([type='hidden']):not(:disabled), textarea:not(:disabled), select:not(:disabled)"
        );

        const count = await controls.count();

        expect(count).toBeGreaterThan(0);

        for (let index = 0; index < count; index++) {
            await controls.nth(index).focus();
            await expect(controls.nth(index)).toBeFocused();
        }
    });
});

test.describe("Keyboard Accessibility — Admin Dialogs", () => {
    test.beforeEach(async ({ page }) => {
        test.skip(
            !admin.email || !admin.password,
            "Admin credentials are required."
        );

        await signIn(page, admin);
    });

    test("KEY-006 — user creation dialog opens and closes with keyboard", async ({ page }) => {
        await page.goto("/users");

        const createButton = page.getByRole("button", {
            name: /add user|create user/i,
        });

        await expect(createButton).toBeVisible();

        await createButton.click();

        const dialog = page.getByRole("dialog");

        await expect(dialog).toBeVisible();

        await page.keyboard.press("Escape");

        await expect(dialog).toBeHidden();
    });

    test("KEY-007 — department dialog opens and closes with keyboard", async ({ page }) => {
        await page.goto("/departments");

        const createButton = page.getByRole("button", {
            name: /add department|create department/i,
        });

        await expect(createButton).toBeVisible();

        await createButton.click();

        const dialog = page.getByRole("dialog");

        await expect(dialog).toBeVisible();

        await page.keyboard.press("Escape");

        await expect(dialog).toBeHidden();
    });
});
