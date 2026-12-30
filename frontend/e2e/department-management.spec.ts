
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

const support = {
    email: env.E2E_SUPPORT_EMAIL ?? "",
    password: env.E2E_SUPPORT_PASSWORD ?? "",
};

const manager = {
    email: env.E2E_MANAGER_EMAIL ?? "",
    password: env.E2E_MANAGER_PASSWORD ?? "",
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

    await expect(page).toHaveURL(/\/dashboard$/, {
        timeout: 15000,
    });
}

async function openDepartmentManagement(page: Page) {
    await page.goto("/departments");

    await expect(
        page.locator("#main-content").getByRole("heading", {
            name: "Department Management",
            level: 1,
        })
    ).toBeVisible({ timeout: 15000 });

    await expect(
        page.getByRole("heading", {
            name: "Departments",
            level: 2,
        })
    ).toBeVisible();
}

/**
 * Returns the department search field.
 * The selector is scoped to the main page content.
 */
async function getDepartmentSearch(page: Page) {
    const search = page.locator(
        '#main-content input[type="search"], #main-content input[placeholder*="department" i]'
    ).first();

    await expect(search).toBeVisible({ timeout: 10000 });

    return search;
}

async function findDepartmentRow(page: Page, name: string) {
    const row = page.locator("tbody tr").filter({
        hasText: name,
    }).first();

    await expect(row).toBeVisible({ timeout: 10000 });

    return row;
}

async function createDepartment(
    page: Page,
    details?: {
        name?: string;
        description?: string;
    }
) {
    const id = unique();

    const department = {
        name: details?.name ?? `E2E Department ${id}`,
        description:
            details?.description ?? `Automation department ${id}`,
    };

    await openDepartmentManagement(page);

    await page.getByRole("button", {
        name: "Add Department",
    }).click();

    await expect(
        page.getByRole("heading", {
            name: "Create Department",
        })
    ).toBeVisible();

    await page.getByPlaceholder(
        "Enter department name"
    ).fill(department.name);

    await page.getByPlaceholder(
        "Enter department description (optional)"
    ).fill(department.description);

    const responsePromise = page.waitForResponse(response =>
        response.request().method() === "POST" &&
        new URL(response.url()).pathname.endsWith("/departments")
    );

    await page.getByRole("button", {
        name: "Create Department",
    }).click();

    const response = await responsePromise;

    expect(response.status()).toBe(201);

    const created = await response.json();

    expect(created.id).toBeTruthy();

    await expect(
        page.getByRole("heading", {
            name: "Create Department",
        })
    ).toHaveCount(0);

    // Search for the newly created department because it
    // may not be present on the currently displayed page.
    const search = await getDepartmentSearch(page);

    await search.fill(department.name);

    const createdRow = await findDepartmentRow(
        page,
        department.name
    );

    await expect(createdRow).toContainText(department.name);

    return {
        ...department,
        id: created.id as string,
    };
}

test.describe("Department Management", () => {

    test.beforeEach(async ({ page }) => {
        test.skip(
            !admin.email || !admin.password,
            "Admin credentials are required."
        );

        await login(page, admin);
        await openDepartmentManagement(page);
    });

    test("TC-DEPT-001 — Admin can open Department Management", async ({ page }) => {
        await expect(
            page.locator("#main-content").getByRole("heading", {
                name: "Department Management",
                level: 1,
            })
        ).toBeVisible();

        await expect(
            page.getByRole("button", {
                name: "Add Department",
            })
        ).toBeVisible();

        await expect(
            page.getByRole("button", {
                name: "Refresh",
            })
        ).toBeVisible();
    });

    test("TC-DEPT-002 — Department list loads successfully", async ({ page }) => {
        const responsePromise = page.waitForResponse(response =>
            response.request().method() === "GET" &&
            new URL(response.url()).pathname.endsWith("/departments")
        );

        await page.reload();

        const response = await responsePromise;

        expect(response.status()).toBe(200);

        await expect(
            page.getByText(/\d+ matching departments/)
        ).toBeVisible();

        await expect(
            page.getByRole("columnheader", {
                name: "Department",
            })
        ).toBeVisible();

        await expect(
            page.getByRole("columnheader", {
                name: "Description",
            })
        ).toBeVisible();

        await expect(
            page.getByRole("columnheader", {
                name: "Status",
            })
        ).toBeVisible();
    });

    test("TC-DEPT-003 — Department summary cards are displayed", async ({ page }) => {
        await expect(
            page.getByText("Total Departments", { exact: true })
        ).toBeVisible();

        await expect(
            page.getByText("Active Departments", { exact: true })
        ).toBeVisible();

        await expect(
            page.getByText("Inactive Departments", { exact: true })
        ).toBeVisible();
    });

    test("TC-DEPT-004 — Search departments by name", async ({ page }) => {
        const department = await createDepartment(page);

        const search = await getDepartmentSearch(page);
        await search.fill(department.name);

        await expect(
            page.getByText(department.name, { exact: true })
        ).toBeVisible();

        await expect(
            page.getByText("1 matching departments")
        ).toBeVisible();
    });

    test("TC-DEPT-005 — Search departments by description", async ({ page }) => {
        const department = await createDepartment(page);

        const search = await getDepartmentSearch(page);
        await search.fill(department.description);

        await expect(
            page.getByText(department.name, { exact: true })
        ).toBeVisible();
    });

    test("TC-DEPT-006 — Displays empty state for unmatched search", async ({ page }) => {
        const search = await getDepartmentSearch(page);
        await search.fill(`NoDepartment-${unique()}`);

        await expect(
            page.getByRole("heading", {
                name: "No departments found",
            })
        ).toBeVisible();

        await expect(
            page.getByText("0 matching departments")
        ).toBeVisible();
    });

    test("TC-DEPT-007 — Filter departments by active status", async ({ page }) => {
        const status = page.locator("select").filter({
            has: page.locator('option[value="ACTIVE"]'),
        }).first();

        await status.selectOption("ACTIVE");

        const rows = page.locator("tbody tr");
        const count = await rows.count();

        expect(count).toBeGreaterThan(0);

        for (let i = 0; i < count; i++) {
            await expect(rows.nth(i)).toContainText("Active");
        }
    });

    test("TC-DEPT-008 — Filter departments by inactive status", async ({ page }) => {
        const status = page.locator("select").filter({
            has: page.locator('option[value="INACTIVE"]'),
        }).first();

        await status.selectOption("INACTIVE");

        const rows = page.locator("tbody tr");
        const count = await rows.count();

        if (count === 0) {
            await expect(
                page.getByRole("heading", {
                    name: "No departments found",
                })
            ).toBeVisible();
        } else {
            for (let i = 0; i < count; i++) {
                await expect(rows.nth(i)).toContainText("Inactive");
            }
        }
    });

    test("TC-DEPT-009 — Clear filters restores department list", async ({ page }) => {
        const search = await getDepartmentSearch(page);
        await search.fill(`NoDepartment-${unique()}`);

        await expect(
            page.getByRole("heading", {
                name: "No departments found",
            })
        ).toBeVisible();

        await page.getByRole("button", {
            name: "Clear filters",
        }).click();

        await expect(
            page.getByText(/\d+ matching departments/)
        ).toHaveText(/^[1-9]\d* matching departments(?: out of \d+)?$/);
    });

    test("TC-DEPT-010 — Admin creates a department successfully", async ({ page }) => {
        const department = await createDepartment(page);

        await expect(
            page.getByText(department.name, { exact: true })
        ).toBeVisible();

        await expect(
            page.getByText(department.description)
        ).toBeVisible();
    });

    test("TC-DEPT-011 — Department name is mandatory", async ({ page }) => {
        await page.getByRole("button", {
            name: "Add Department",
        }).click();

        await page.getByRole("button", {
            name: "Create Department",
        }).click();

        await expect(
            page.getByText("Department name is required.")
        ).toBeVisible();

        await expect(
            page.getByRole("heading", {
                name: "Create Department",
            })
        ).toBeVisible();
    });

    test("TC-DEPT-012 — Department name maximum length is enforced", async ({ page }) => {
        await page.getByRole("button", {
            name: "Add Department",
        }).click();

        const nameInput = page.getByPlaceholder(
            "Enter department name"
        );

        await expect(nameInput).toHaveAttribute("maxlength", "100");

        await nameInput.fill("A".repeat(101));

        await expect(nameInput).toHaveValue("A".repeat(100));
    });

    test("TC-DEPT-013 — Department description maximum length is enforced", async ({ page }) => {
        await page.getByRole("button", {
            name: "Add Department",
        }).click();

        const description = page.getByPlaceholder(
            "Enter department description (optional)"
        );

        await expect(description).toHaveAttribute("maxlength", "500");

        await description.fill("D".repeat(501));

        await expect(description).toHaveValue("D".repeat(500));
    });

    test("TC-DEPT-014 — Duplicate department name is rejected", async ({ page }) => {
        const existing = await createDepartment(page);

        await page.getByRole("button", {
            name: "Add Department",
        }).click();

        await page.getByPlaceholder(
            "Enter department name"
        ).fill(existing.name);

        await page.getByPlaceholder(
            "Enter department description (optional)"
        ).fill("Duplicate department validation");

        await page.getByRole("button", {
            name: "Create Department",
        }).click();

        await expect(
            page.getByText(/department with this name already exists/i)
        ).toBeVisible({ timeout: 10000 });

        await expect(
            page.getByRole("heading", {
                name: "Create Department",
            })
        ).toBeVisible();
    });

    test("TC-DEPT-015 — Admin edits department details", async ({ page }) => {
        const department = await createDepartment(page);

        const row = await findDepartmentRow(page, department.name);

        await row.getByTitle("Edit department").click();

        await expect(
            page.getByRole("heading", {
                name: "Edit Department",
            })
        ).toBeVisible();

        const updatedName = `${department.name} Updated`;

        await page.getByPlaceholder(
            "Enter department name"
        ).fill(updatedName);

        const responsePromise = page.waitForResponse(response =>
            response.request().method() === "PUT" &&
            new URL(response.url()).pathname.endsWith(
                `/departments/${department.id}`
            )
        );

        await page.getByRole("button", {
            name: "Save Changes",
        }).click();

        const response = await responsePromise;

        expect(response.status()).toBe(200);

        await expect(
            page.getByText(updatedName, { exact: true })
        ).toBeVisible({ timeout: 10000 });
    });

    test("TC-DEPT-016 — Editing department to an existing name is rejected", async ({ page }) => {
        const first = await createDepartment(page);
        const second = await createDepartment(page);

        const row = await findDepartmentRow(page, second.name);

        await row.getByTitle("Edit department").click();

        await page.getByPlaceholder(
            "Enter department name"
        ).fill(first.name);

        await page.getByRole("button", {
            name: "Save Changes",
        }).click();

        await expect(
            page.getByText(/another department with this name already exists/i)
        ).toBeVisible({ timeout: 10000 });
    });

    test("TC-DEPT-017 — Admin deactivates and reactivates a department", async ({ page }) => {
        const department = await createDepartment(page);

        let row = await findDepartmentRow(page, department.name);

        await row.getByTitle("Deactivate department").click();

        await expect(
            page.getByRole("heading", {
                name: "Confirm Department Status",
            })
        ).toBeVisible();

        const deactivateResponsePromise = page.waitForResponse(response =>
            response.request().method() === "PATCH" &&
            new URL(response.url()).pathname.endsWith(
                `/departments/${department.id}/status`
            )
        );

        await page.getByRole("button", {
            name: "Deactivate Department",
        }).click();

        const deactivateResponse = await deactivateResponsePromise;

        expect(deactivateResponse.status()).toBe(200);

        const search = await getDepartmentSearch(page);
        await search.fill(department.name);

        row = await findDepartmentRow(page, department.name);

        await expect(row).toContainText("Inactive");

        await row.getByTitle("Activate department").click();

        await expect(
            page.getByRole("heading", {
                name: "Confirm Department Status",
            })
        ).toBeVisible();

        const activateResponsePromise = page.waitForResponse(response =>
            response.request().method() === "PATCH" &&
            new URL(response.url()).pathname.endsWith(
                `/departments/${department.id}/status`
            )
        );

        await page.getByRole("button", {
            name: "Activate Department",
        }).click();

        const activateResponse = await activateResponsePromise;

        expect(activateResponse.status()).toBe(200);

        row = await findDepartmentRow(page, department.name);

        await expect(row).toContainText("Active");
    });

    test("TC-DEPT-018 — Employee cannot access Department Management", async ({ page }) => {
        test.skip(
            !employee.email || !employee.password,
            "Employee credentials are required."
        );

        await page.getByRole("button", {
            name: "Logout",
        }).click();

        await expect(page).toHaveURL(/\/login$/);

        await login(page, employee);

        await page.goto("/departments");

        await expect(page).toHaveURL(/\/dashboard$/);

        await expect(
            page.getByRole("heading", {
                name: "Department Management",
            })
        ).toHaveCount(0);
    });

    test("TC-DEPT-019 — Support Engineer cannot access Department Management", async ({ page }) => {
        test.skip(
            !support.email || !support.password,
            "Support Engineer credentials are required."
        );

        await page.getByRole("button", {
            name: "Logout",
        }).click();

        await expect(page).toHaveURL(/\/login$/);

        await login(page, support);

        await page.goto("/departments");

        await expect(page).toHaveURL(/\/dashboard$/);
    });

    test("TC-DEPT-020 — Manager cannot access Department Management", async ({ page }) => {
        test.skip(
            !manager.email || !manager.password,
            "Manager credentials are required."
        );

        await page.getByRole("button", {
            name: "Logout",
        }).click();

        await expect(page).toHaveURL(/\/login$/);

        await login(page, manager);

        await page.goto("/departments");

        await expect(page).toHaveURL(/\/dashboard$/);
    });
});
