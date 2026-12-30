
import { expect, test, type Page } from "@playwright/test";

const env = (
    globalThis as typeof globalThis & {
        process?: { env: Record<string, string | undefined> };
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

const unique = () => Date.now().toString();

async function login(
    page: Page,
    credentials: { email: string; password: string }
) {
    await page.goto("/login");
    await page.getByPlaceholder("Enter your email").fill(credentials.email);
    await page.getByPlaceholder("Enter your password").fill(credentials.password);
    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15000 });
}

async function logout(page: Page) {
    await page.getByRole("button", { name: "Logout" }).click();
    await expect(page).toHaveURL(/\/login$/);
}

async function openUserManagement(page: Page) {
    await page.goto("/users");

    // Target the actual page heading, not the header navigation heading.
    await expect(
        page.locator("#main-content").getByRole("heading", {
            name: "User Management",
            level: 1,
        })
    ).toBeVisible();

    await expect(
        page.getByRole("heading", {
            name: "Application Users",
            level: 2,
        })
    ).toBeVisible();
}

async function getDepartmentId(page: Page): Promise<string> {
    const responsePromise = page.waitForResponse(response =>
        response.request().method() === "GET" &&
        new URL(response.url()).pathname.endsWith("/departments")
    );

    await page.goto("/departments");

    const response = await responsePromise;

    expect(response.status()).toBe(200);

    const data = await response.json();
    const departments = data.content ?? [];

    const department = departments.find(
        (item: { active: boolean }) => item.active
    );

    if (!department?.id) {
        throw new Error(
            "No active department found. Create an active department first."
        );
    }

    return department.id;
}

async function createUser(
    page: Page,
    details?: {
        employeeId?: string;
        fullName?: string;
        email?: string;
    }
) {
    const id = unique();

    const user = {
        employeeId: details?.employeeId ?? `E2E-${id}`,
        fullName: details?.fullName ?? `Automation User ${id}`,
        email: details?.email ?? `automation.${id}@itticket.local`,
        password: "AutomationUser@2026",
    };

    await openUserManagement(page);

    await page.getByRole("button", { name: "Add User" }).click();

    await expect(
        page.getByRole("heading", { name: "Create New User" })
    ).toBeVisible();

    await page.getByPlaceholder("Enter employee ID").fill(user.employeeId);
    await page.getByPlaceholder("Enter full name").fill(user.fullName);
    await page.getByPlaceholder("name@company.com").fill(user.email);
    await page.getByPlaceholder("Minimum 8 characters").fill(user.password);

    await page.getByRole("combobox").filter({
        has: page.locator('option[value="EMPLOYEE"]'),
    }).last().selectOption("EMPLOYEE");

    const departmentSelect = page.locator("select").filter({
        has: page.locator('option[value=""]'),
    }).last();

    await expect(departmentSelect).toBeEnabled();

    const departmentOptions = await departmentSelect.locator("option").evaluateAll(
        options => options
            .map(option => (option as HTMLOptionElement).value)
            .filter(Boolean)
    );

    expect(departmentOptions.length).toBeGreaterThan(0);

    await departmentSelect.selectOption(departmentOptions[0]);

    const responsePromise = page.waitForResponse(response =>
        response.request().method() === "POST" &&
        new URL(response.url()).pathname.endsWith("/users")
    );

    await page.getByRole("button", { name: "Create User" }).click();

    const response = await responsePromise;

    expect(response.status()).toBe(201);

    const created = await response.json();

    expect(created.id).toBeTruthy();

    await expect(
        page.getByRole("heading", { name: "Create New User" })
    ).toHaveCount(0);

    return {
        ...user,
        id: created.id as string,
    };
}

async function findUserRow(page: Page, email: string) {
    const row = page.locator("tbody tr").filter({
        hasText: email,
    }).first();

    await expect(row).toBeVisible({ timeout: 10000 });

    return row;
}

test.describe("User Management", () => {

    test.beforeEach(async ({ page }) => {
        test.skip(
            !admin.email || !admin.password,
            "Admin credentials are required."
        );

        await login(page, admin);
        await openUserManagement(page);
    });

    test("TC-USER-001 — Admin can open User Management", async ({ page }) => {
        await expect(
            page.locator("#main-content").getByRole("heading", {
                name: "User Management",
                level: 1,
            })
        ).toBeVisible();

        await expect(
            page.getByRole("heading", { name: "Application Users" })
        ).toBeVisible();
    });

    test("TC-USER-002 — User list loads successfully", async ({ page }) => {
        await expect(
            page.locator("tbody tr").first()
        ).toBeVisible();

        await expect(
            page.getByText(/\d+ matching users/)
        ).toBeVisible();

        await expect(
            page.getByRole("columnheader", { name: "Employee ID" })
        ).toBeVisible();

        await expect(
            page.getByRole("columnheader", { name: "Role" })
        ).toBeVisible();

        await expect(
            page.getByRole("columnheader", { name: "Status" })
        ).toBeVisible();
    });

    test("TC-USER-003 — Search users by name", async ({ page }) => {
        const search = page.locator("#main-content").getByRole("textbox").first();

        await search.fill("Test Support Engineer 1");

        await expect(
            page.getByText("Test Support Engineer 1", { exact: true })
        ).toBeVisible();

        await expect(
            page.getByText(/\d+ matching users/)
        ).toContainText("1 matching users");
    });

    test("TC-USER-004 — Search users by email", async ({ page }) => {
        const search = page.locator("#main-content").getByRole("textbox").first();

        await search.fill("support.engineer@itticket.com");

        await expect(
            page.getByText("support.engineer@itticket.com", { exact: true })
        ).toBeVisible();
    });

    test("TC-USER-005 — Search users by employee ID", async ({ page }) => {
        const search = page.locator("#main-content").getByRole("textbox").first();

        await search.fill("SUP-001");

        await expect(
            page.getByText("SUP-001", { exact: true })
        ).toBeVisible();
    });

    test("TC-USER-006 — Filter users by role", async ({ page }) => {
        const roleSelect = page.locator("select").filter({
            has: page.locator('option[value="SUPPORT_ENGINEER"]'),
        }).first();

        await roleSelect.selectOption("SUPPORT_ENGINEER");

        await expect(
            page.locator("tbody tr").first()
        ).toBeVisible();

        const roleCells = await page.locator("tbody tr td:nth-child(4)").allTextContents();

        expect(roleCells.length).toBeGreaterThan(0);

        for (const value of roleCells) {
            expect(value.trim()).toContain("Support Engineer");
        }
    });

    test("TC-USER-007 — Filter users by active status", async ({ page }) => {
        const statusSelect = page.locator("select").filter({
            has: page.locator('option[value="ACTIVE"]'),
        }).first();

        await statusSelect.selectOption("ACTIVE");

        await expect(page.locator("tbody tr").first()).toBeVisible();

        const statusCells = await page.locator("tbody tr td:nth-child(5)").allTextContents();

        expect(statusCells.length).toBeGreaterThan(0);

        for (const value of statusCells) {
            expect(value.trim().toUpperCase()).toContain("ACTIVE");
        }
    });

    test("TC-USER-008 — Clear filters restores the user list", async ({ page }) => {
        await page.locator("#main-content").getByRole("textbox").first().fill("NoSuchUserForAutomation");

        await expect(
            page.getByText("No users found")
        ).toBeVisible();

        await page.getByRole("button", {
            name: "Clear filters",
        }).click();

        await expect(
            page.locator("tbody tr").first()
        ).toBeVisible();
    });

    test("TC-USER-009 — Create a new user successfully", async ({ page }) => {
        const id = unique();

        const user = await createUser(page, {
            employeeId: `E2E-CREATE-${id}`,
            fullName: `Created Automation ${id}`,
            email: `created.${id}@itticket.local`,
        });

        await page.locator("#main-content").getByRole("textbox").first().fill(user.email);

        await expect(
            page.getByText(user.fullName, { exact: true })
        ).toBeVisible();

        await expect(
            page.getByText(user.employeeId, { exact: true })
        ).toBeVisible();
    });

    test("TC-USER-010 — Required user fields are validated", async ({ page }) => {
        await page.getByRole("button", { name: "Add User" }).click();

        await expect(
            page.getByRole("heading", { name: "Create New User" })
        ).toBeVisible();

        await page.getByRole("button", { name: "Create User" }).click();

        await expect(
            page.getByText("Employee ID is required.")
        ).toBeVisible();

        await expect(
            page.getByText("Full name is required.")
        ).toBeVisible();

        await expect(
            page.getByText("Email address is required.")
        ).toBeVisible();

        await expect(
            page.getByText("Password is required.")
        ).toBeVisible();

        await expect(
            page.getByText("Please select a department.")
        ).toBeVisible();
    });

    test("TC-USER-011 — Edit existing user details", async ({ page }) => {
        const user = await createUser(page);

        await page.locator("#main-content").getByRole("textbox").first().fill(user.email);

        const row = await findUserRow(page, user.email);

        await row.getByTitle("Edit user").click();

        await expect(
            page.getByRole("heading", { name: "Edit User" })
        ).toBeVisible();

        const updatedName = `${user.fullName} Updated`;

        await page.getByPlaceholder("Enter full name").fill(updatedName);

        const responsePromise = page.waitForResponse(response =>
            response.request().method() === "PUT" &&
            new URL(response.url()).pathname.endsWith(`/users/${user.id}`)
        );

        await page.getByRole("button", {
            name: "Save Changes",
        }).click();

        const response = await responsePromise;

        expect(response.status()).toBe(200);

        await page.locator("#main-content").getByRole("textbox").first().fill(user.email);

        await expect(
            page.getByText(updatedName, { exact: true })
        ).toBeVisible();
    });

    test("TC-USER-012 — Deactivate and reactivate a user", async ({ page }) => {
        const user = await createUser(page);

        await page
            .locator("#main-content")
            .getByRole("textbox")
            .first()
            .fill(user.email);

        let row = await findUserRow(page, user.email);

        await row.getByTitle("Deactivate user").click();

        const dialog = page.getByRole("alertdialog");

        await expect(dialog).toBeVisible();

        const deactivateResponsePromise = page.waitForResponse(response =>
            response.request().method() === "PATCH" &&
            new URL(response.url()).pathname.endsWith(
                `/users/${user.id}/status`
            )
        );

        await dialog.getByRole("button", {
            name: /deactivate/i,
        }).click();

        const deactivateResponse = await deactivateResponsePromise;

        expect(deactivateResponse.status()).toBe(200);

        // Verify the user row displays the updated inactive status.
        row = await findUserRow(page, user.email);

        await expect(row).toBeVisible();

        await expect(row).toContainText(/inactive/i);

        row = await findUserRow(page, user.email);

        await row.getByTitle("Activate user").click();

        const activateDialog = page.getByRole("alertdialog");

        await expect(activateDialog).toBeVisible();

        const activateResponsePromise = page.waitForResponse(response =>
            response.request().method() === "PATCH" &&
            new URL(response.url()).pathname.endsWith(
                `/users/${user.id}/status`
            )
        );

        await activateDialog.getByRole("button", {
            name: /activate/i,
        }).click();

        const activateResponse = await activateResponsePromise;

        expect(activateResponse.status()).toBe(200);

        // Verify the user row displays the updated active status.
        row = await findUserRow(page, user.email);

        await expect(row).toBeVisible();

        await expect(row).toContainText(/active/i);
    });

    test("TC-USER-013 — Non-admin cannot access User Management", async ({ page }) => {
        test.skip(
            !employee.email || !employee.password,
            "Employee credentials are required."
        );

        await logout(page);
        await login(page, employee);

        await page.goto("/users");

        await expect(page).toHaveURL(/\/dashboard$/);

        await expect(
            page.getByRole("heading", { name: "User Management" })
        ).toHaveCount(0);
    });

});
