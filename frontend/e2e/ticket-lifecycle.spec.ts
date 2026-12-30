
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

const support = {
    email: env.E2E_SUPPORT_EMAIL ?? "",
    password: env.E2E_SUPPORT_PASSWORD ?? "",
};

const admin = {
    email: env.E2E_ADMIN_EMAIL ?? "",
    password: env.E2E_ADMIN_PASSWORD ?? "",
};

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


async function createTestTicket(page: Page): Promise<string> {
    await page.goto("/tickets/create");

    await expect(
        page.getByRole("heading", { name: "Create New Ticket" })
    ).toBeVisible();

    const category = page.getByLabel("Category");
    const priority = page.getByLabel("Priority");

    // Wait until category and priority options are loaded.
    await expect.poll(async () => {
        return category.locator("option").count();
    }, {
        timeout: 15000,
        message: "Ticket categories did not load.",
    }).toBeGreaterThan(1);

    await expect.poll(async () => {
        return priority.locator("option").count();
    }, {
        timeout: 15000,
        message: "Ticket priorities did not load.",
    }).toBeGreaterThan(1);

    // Read actual available values.
    const categoryValues = await category.locator("option").evaluateAll(
        options => options
            .map(option => (option as HTMLOptionElement).value)
            .filter(value => value.trim() !== "")
    );

    const priorityValues = await priority.locator("option").evaluateAll(
        options => options
            .map(option => (option as HTMLOptionElement).value)
            .filter(value => value.trim() !== "")
    );

    expect(categoryValues.length).toBeGreaterThan(0);
    expect(priorityValues.length).toBeGreaterThan(0);

    const title = `Lifecycle Automation ${Date.now()}`;

    await page.getByLabel("Ticket Title").fill(title);

    await page.getByLabel("Description").fill(
        "Automated ticket created for testing ticket details, comments and lifecycle transitions."
    );

    await category.selectOption(categoryValues[0]);
    await priority.selectOption(priorityValues[0]);

    const responsePromise = page.waitForResponse(response =>
        response.request().method() === "POST" &&
        new URL(response.url()).pathname.endsWith("/tickets")
    );

    await page.getByRole("button", {
        name: "Submit Ticket",
    }).click();

    const response = await responsePromise;

    expect(response.status()).toBeGreaterThanOrEqual(200);
    expect(response.status()).toBeLessThan(300);

    const ticket = await response.json();

    expect(ticket.id).toBeTruthy();

    await expect(page).toHaveURL(
        new RegExp(`/tickets/${ticket.id}$`),
        { timeout: 15000 }
    );

    return ticket.id as string;
}



async function updateTicketStatus(
    page: Page,
    nextStatus: string
) {
    const statusSelect = page.locator("select").filter({
        has: page.locator(`option[value="${nextStatus}"]`),
    }).first();

    await expect(statusSelect).toBeVisible();

    await statusSelect.selectOption(nextStatus);

    const responsePromise = page.waitForResponse(response =>
        response.request().method() === "PATCH" &&
        new URL(response.url()).pathname.endsWith("/status")
    );

    await page.getByRole("button", {
        name: "Update Status",
    }).click();

    const response = await responsePromise;

    expect(
        response.status(),
        `Status update to ${nextStatus} failed`
    ).toBeGreaterThanOrEqual(200);

    expect(response.status()).toBeLessThan(300);

    // Verify that the selected status is reflected in the UI.
    const expectedStatus = nextStatus.replaceAll("_", " ");

    await expect(
        page.getByText(
            new RegExp(`^${expectedStatus}$`, "i")
        ).first()
    ).toBeVisible({ timeout: 10000 });

    console.log(`Successfully updated ticket to ${nextStatus}`);
}




test.describe("Ticket Details and Lifecycle", () => {

    test.beforeEach(async ({ page }) => {
        test.skip(
            !employee.email || !employee.password,
            "Employee credentials are required."
        );

        await login(page, employee);
    });

    test("TC-LIFE-001 — opens newly created ticket details", async ({ page }) => {
        const ticketId = await createTestTicket(page);

        await expect(
            page.getByRole("heading", { name: "Ticket Information" })
        ).toBeVisible();

        await expect(
            page.getByRole("heading", { name: "Ticket Description" })
        ).toBeVisible();

        await expect(
            page.getByRole("heading", { name: "Resolution Information" })
        ).toBeVisible();

        await expect(page.getByText(ticketId)).toBeVisible();
    });

    test("TC-LIFE-002 — displays ticket information", async ({ page }) => {
        await createTestTicket(page);

        await expect(page.getByText("Requester", { exact: true })).toBeVisible();
        await expect(page.getByText("Category", { exact: true })).toBeVisible();
        await expect(page.getByText("Priority", { exact: true })).toBeVisible();
        await expect(page.getByText("Created At", { exact: true })).toBeVisible();

        await expect(
            page.getByText("Last Updated", { exact: true }).first()
        ).toBeVisible();
    });

    test("TC-LIFE-003 — adds a public comment", async ({ page }) => {
        await createTestTicket(page);

        const comment = `Automated comment ${Date.now()}`;

        await page.getByPlaceholder("Write your comment here...").fill(comment);

        const responsePromise = page.waitForResponse(response =>
            response.request().method() === "POST" &&
            /\/tickets\/[^/]+\/comments$/.test(
                new URL(response.url()).pathname
            )
        );

        await page.getByRole("button", {
            name: "Post Comment",
        }).click();

        const response = await responsePromise;

        expect(response.status()).toBeGreaterThanOrEqual(200);
        expect(response.status()).toBeLessThan(300);

        await expect(page.getByText(comment)).toBeVisible();
    });

    test("TC-LIFE-004 — displays activity history", async ({ page }) => {
        await createTestTicket(page);

        await expect(
            page.getByRole("heading", { name: "Activity History" })
        ).toBeVisible();

        await expect(
            page.getByText(/No activity recorded yet|updated/)
        ).toBeVisible();
    });


    test("TC-LIFE-005 — admin assigns ticket and support engineer changes NEW to OPEN", async ({ page }) => {
        test.skip(
            !support.email || !support.password ||
            !admin.email || !admin.password,
            "Admin and Support Engineer credentials are required."
        );

        // Step 1: Employee creates a new ticket.
        const ticketId = await createTestTicket(page);

        // Step 2: Employee logs out.
        await page.getByRole("button", { name: "Logout" }).click();
        await expect(page).toHaveURL(/\/login$/);

        // Step 3: Admin logs in.
        await login(page, admin);
        await page.goto(`/tickets/${ticketId}`);

        // Verify that Admin can access ticket details.
        await expect(
            page.getByRole("heading", { name: "Ticket Information" })
        ).toBeVisible();

        // Step 4: Find the support engineer in assignment dropdown.
        // Locate the assignment dropdown.
        const assignmentSelect = page.locator("select").filter({
            has: page.locator("option").filter({
                hasText: /Test Support Engineer 1|SUP-001/i,
            }),
        }).first();

        // Wait for the assignment dropdown.
        await expect(assignmentSelect).toBeVisible({
            timeout: 15000,
        });

        // Print available engineers for debugging.
        const availableEngineers = await assignmentSelect.locator("option").allTextContents();

        // Select the first Support Engineer.
        const engineerOption = assignmentSelect.locator("option").filter({
            hasText: /Test Support Engineer 1|SUP-001/i,
        }).first();

        const supportUserId = await engineerOption.getAttribute("value");

        expect(supportUserId).toBeTruthy();

        // Step 5: Assign the ticket to Support Engineer.
        await assignmentSelect.selectOption(supportUserId!);

        const assignmentResponsePromise = page.waitForResponse(response =>
            response.request().method() === "POST" &&
            new URL(response.url()).pathname.endsWith(
                `/tickets/${ticketId}/assignments`
            )
        );

        await page.getByRole("button", {
            name: "Assign / Reassign",
        }).click();

        const assignmentResponse = await assignmentResponsePromise;

        expect(assignmentResponse.status()).toBe(201);

        await expect(
            page.getByText("Ticket assigned successfully.")
        ).toBeVisible();

        // Step 6: Admin logs out.
        await page.getByRole("button", {
            name: "Logout",
        }).click();

        await expect(page).toHaveURL(/\/login$/);

        // Step 7: Support Engineer logs in.
        await login(page, support);

        // Step 8: Support Engineer opens the assigned ticket.
        await page.goto(`/tickets/${ticketId}`);

        await expect(
            page.getByRole("heading", {
                name: "Ticket Information",
            })
        ).toBeVisible();

        // Verify status update component is available.
        await expect(
            page.getByRole("heading", {
                name: "Update Ticket Status",
            })
        ).toBeVisible();

        // Step 9: Select OPEN as the next status.
        const statusSelect = page.locator("select").filter({
            has: page.locator('option[value="OPEN"]'),
        }).first();

        await expect(statusSelect).toBeVisible();

        await statusSelect.selectOption("OPEN");

        // Step 10: Update status.
        const statusResponsePromise = page.waitForResponse(response =>
            response.request().method() === "PATCH" &&
            new URL(response.url()).pathname.endsWith(
                `/tickets/${ticketId}/status`
            )
        );

        await page.getByRole("button", {
            name: "Update Status",
        }).click();

        const statusResponse = await statusResponsePromise;

        expect(statusResponse.status()).toBeGreaterThanOrEqual(200);
        expect(statusResponse.status()).toBeLessThan(300);

        await expect(
            page.getByText("Ticket status updated successfully.")
        ).toBeVisible();

        // Verify the updated status in the UI (case-insensitive).
        await expect(
            page.getByText(/^OPEN$/i).first()
        ).toBeVisible({ timeout: 10000 });
    });


    test("TC-LIFE-006 — completes the ticket status lifecycle", async ({ page }) => {
        test.skip(
            !support.email || !support.password ||
            !admin.email || !admin.password,
            "Admin and Support Engineer credentials are required."
        );

        // Employee creates ticket.
        const ticketId = await createTestTicket(page);

        // Employee logout.
        await page.getByRole("button", { name: "Logout" }).click();

        // Admin login.
        await login(page, admin);
        await page.goto(`/tickets/${ticketId}`);

        await expect(
            page.getByRole("heading", { name: "Ticket Information" })
        ).toBeVisible();

        // Assign to Support Engineer 1.
        const assignmentSelect = page.locator("select").filter({
            has: page.locator("option").filter({
                hasText: /Test Support Engineer 1|SUP-001/i,
            }),
        }).first();

        await expect(assignmentSelect).toBeVisible();

        const engineerOption = assignmentSelect.locator("option").filter({
            hasText: /Test Support Engineer 1|SUP-001/i,
        }).first();

        const engineerId = await engineerOption.getAttribute("value");

        expect(engineerId).toBeTruthy();

        await assignmentSelect.selectOption(engineerId!);

        const assignmentResponsePromise = page.waitForResponse(response =>
            response.request().method() === "POST" &&
            new URL(response.url()).pathname.endsWith(
                `/tickets/${ticketId}/assignments`
            )
        );

        await page.getByRole("button", {
            name: "Assign / Reassign",
        }).click();

        const assignmentResponse = await assignmentResponsePromise;

        expect(assignmentResponse.status()).toBeGreaterThanOrEqual(200);
        expect(assignmentResponse.status()).toBeLessThan(300);

        // Admin logout.
        await page.getByRole("button", { name: "Logout" }).click();

        // Support Engineer login.
        await login(page, support);
        await page.goto(`/tickets/${ticketId}`);

        await expect(
            page.getByRole("heading", { name: "Ticket Information" })
        ).toBeVisible();

        // Verify ticket starts as NEW.
        await expect(
            page.getByText(/^NEW$/i).first()
        ).toBeVisible();

        // NEW -> OPEN -> IN_PROGRESS -> PENDING
        // -> IN_PROGRESS -> RESOLVED -> CLOSED
        const transitions = [
            "OPEN",
            "IN_PROGRESS",
            "PENDING",
            "IN_PROGRESS",
            "RESOLVED",
            "CLOSED",
        ];

        for (const nextStatus of transitions) {
            await updateTicketStatus(page, nextStatus);

            console.log(`Verified transition to ${nextStatus}`);
        }

        // CLOSED must not allow another status transition.
        const closedStatusSelect = page.locator("select").filter({
            has: page.locator('option[value="OPEN"]'),
        });

        await expect(closedStatusSelect).toHaveCount(0);
    });

});
