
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

const support = {
    email: env.E2E_SUPPORT_EMAIL ?? "",
    password: env.E2E_SUPPORT_PASSWORD ?? "",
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

async function logout(page: Page) {
    await page.getByRole("button", { name: "Logout" }).click();
    await expect(page).toHaveURL(/\/login$/);
}

async function createTicket(page: Page): Promise<string> {
    await page.goto("/tickets/create");

    await expect(
        page.getByRole("heading", { name: "Create New Ticket" })
    ).toBeVisible();

    const category = page.getByLabel("Category");
    const priority = page.getByLabel("Priority");

    await expect.poll(
        () => category.locator("option").count(),
        { timeout: 15000 }
    ).toBeGreaterThan(1);

    await expect.poll(
        () => priority.locator("option").count(),
        { timeout: 15000 }
    ).toBeGreaterThan(1);

    const categoryValues = await category.locator("option").evaluateAll(
        options => options
            .map(option => (option as HTMLOptionElement).value)
            .filter(Boolean)
    );

    const priorityValues = await priority.locator("option").evaluateAll(
        options => options
            .map(option => (option as HTMLOptionElement).value)
            .filter(Boolean)
    );

    const title = `Assignment Automation ${Date.now()}`;

    await page.getByLabel("Ticket Title").fill(title);

    await page.getByLabel("Description").fill(
        "Automated ticket for testing assignment, reassignment and unassignment."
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
        new RegExp(`/tickets/${ticket.id}$`)
    );

    return ticket.id as string;
}

async function openTicketAsAdmin(
    page: Page,
    ticketId: string
) {
    await logout(page);
    await login(page, admin);

    await page.goto(`/tickets/${ticketId}`);

    await expect(
        page.getByRole("heading", { name: "Ticket Assignment" })
    ).toBeVisible();
}

async function selectEngineer(
    page: Page,
    engineerName: RegExp
): Promise<string> {
    const assignmentSelect = page.locator("select").filter({
        has: page.locator("option").filter({
            hasText: engineerName,
        }),
    }).first();

    await expect(assignmentSelect).toBeVisible({
        timeout: 15000,
    });

    const engineerOption = assignmentSelect.locator("option").filter({
        hasText: engineerName,
    }).first();

    const userId = await engineerOption.getAttribute("value");

    expect(userId).toBeTruthy();

    await assignmentSelect.selectOption(userId!);

    return userId!;
}

async function assignTicket(
    page: Page,
    ticketId: string,
    engineerName: RegExp,
    note = "Automated assignment test"
) {
    await selectEngineer(page, engineerName);

    await page.getByPlaceholder(
        "Enter assignment details..."
    ).fill(note);

    const responsePromise = page.waitForResponse(response =>
        response.request().method() === "POST" &&
        new URL(response.url()).pathname.endsWith(
            `/tickets/${ticketId}/assignments`
        )
    );

    await page.getByRole("button", {
        name: "Assign / Reassign",
    }).click();

    const response = await responsePromise;

    expect(response.status()).toBe(201);

    await expect(
        page.getByText("Ticket assigned successfully.")
    ).toBeVisible();

    return response;
}

test.describe("Ticket Assignment Management", () => {

    test.beforeEach(async ({ page }) => {
        test.skip(
            !employee.email || !employee.password,
            "Employee credentials are required."
        );

        await login(page, employee);
    });

    test("TC-ASSIGN-001 — Admin assigns a ticket to a Support Engineer", async ({ page }) => {
        test.skip(
            !admin.email || !admin.password || !support.email,
            "Admin and Support Engineer credentials are required."
        );

        const ticketId = await createTicket(page);

        await openTicketAsAdmin(page, ticketId);

        await assignTicket(
            page,
            ticketId,
            /Test Support Engineer 1|SUP-001/i
        );

        // Verify assignment is reflected in ticket details.
        await expect(
            page.locator("p.mt-1.break-words.text-sm.font-semibold")
                .filter({ hasText: /^Test Support Engineer 1$/ })
        ).toBeVisible();
    });

    test("TC-ASSIGN-002 — Admin reassigns a ticket to another Support Engineer", async ({ page }) => {
        test.skip(
            !admin.email || !support.email,
            "Admin and Support Engineer credentials are required."
        );

        const ticketId = await createTicket(page);

        await openTicketAsAdmin(page, ticketId);

        // Initial assignment to engineer 1.
        await assignTicket(
            page,
            ticketId,
            /Test Support Engineer 1|SUP-001/i
        );

        // Reassign to engineer 2.
        await assignTicket(
            page,
            ticketId,
            /Test Support Engineer 2|SUP-002/i,
            "Reassigned by automated test"
        );

        // Reload to verify persisted assignment.
        await page.reload();

        await expect(
            page.getByRole("heading", { name: "Ticket Assignment" })
        ).toBeVisible();

        await expect(
            page.locator("p.mt-1.break-words.text-sm.font-semibold")
                .filter({ hasText: /^Test Support Engineer 2$/ })
        ).toBeVisible();

        await expect(
            page.locator("p.mt-1.break-words.text-sm.font-semibold")
                .filter({ hasText: /^Test Support Engineer 1$/ })
        ).toHaveCount(0);
    });

    test("TC-ASSIGN-003 — assignment history records assignment and reassignment", async ({ page }) => {
        test.skip(
            !admin.email,
            "Admin credentials are required."
        );

        const ticketId = await createTicket(page);

        await openTicketAsAdmin(page, ticketId);

        await assignTicket(
            page,
            ticketId,
            /Test Support Engineer 1|SUP-001/i,
            "Initial assignment"
        );

        await assignTicket(
            page,
            ticketId,
            /Test Support Engineer 2|SUP-002/i,
            "Second assignment"
        );

        // Reload so assignment history fetches persisted records.
        await page.reload();

        const history = page.locator("div.rounded-xl").filter({
            has: page.getByRole("heading", {
                name: "Assignment History",
            }),
        });

        await expect(
            history.getByRole("heading", {
                name: "Assignment History",
            })
        ).toBeVisible();

        await expect(
            history.getByText("Test Support Engineer 1")
        ).toBeVisible();

        await expect(
            history.getByText("Test Support Engineer 2")
        ).toBeVisible();

        await expect(
            history.getByText("Initial assignment")
        ).toBeVisible();

        await expect(
            history.getByText("Second assignment")
        ).toBeVisible();
    });

    test("TC-ASSIGN-004 — Admin unassigns an assigned ticket", async ({ page }) => {
        test.skip(
            !admin.email,
            "Admin credentials are required."
        );

        const ticketId = await createTicket(page);

        await openTicketAsAdmin(page, ticketId);

        await assignTicket(
            page,
            ticketId,
            /Test Support Engineer 1|SUP-001/i
        );

        const unassignButton = page.getByRole("button", {
            name: "Unassign",
        });

        await expect(unassignButton).toBeVisible();

        const responsePromise = page.waitForResponse(response =>
            response.request().method() === "DELETE" &&
            new URL(response.url()).pathname.endsWith(
                `/tickets/${ticketId}/assignments`
            )
        );

        await unassignButton.click();

        const response = await responsePromise;

        expect(response.status()).toBe(204);

        await expect(
            page.getByText("Ticket unassigned successfully.")
        ).toBeVisible();

        await page.reload();

        await expect(
            page.getByRole("button", { name: "Unassign" })
        ).toHaveCount(0);
    });

    test("TC-ASSIGN-005 — Support Engineer cannot access an unassigned ticket", async ({ page }) => {
        test.skip(
            !support.email || !support.password,
            "Support Engineer credentials are required."
        );

        const ticketId = await createTicket(page);

        await logout(page);
        await login(page, support);

        const responsePromise = page.waitForResponse(response =>
            response.request().method() === "GET" &&
            ["xhr", "fetch"].includes(response.request().resourceType()) &&
            new URL(response.url()).pathname.endsWith(
                `/tickets/${ticketId}`
            )
        );

        await page.goto(`/tickets/${ticketId}`);

        const response = await responsePromise;

        expect(response.status()).toBe(403);

        await expect(
            page.getByText(
                "Unable to load ticket details. Please try again."
            )
        ).toBeVisible();
    });

    test("TC-ASSIGN-006 — Employee cannot see assignment controls", async ({ page }) => {
        const ticketId = await createTicket(page);

        await expect(
            page.getByRole("heading", {
                name: "Ticket Assignment",
            })
        ).toHaveCount(0);

        await expect(
            page.getByRole("button", {
                name: "Assign / Reassign",
            })
        ).toHaveCount(0);

        await expect(
            page.getByRole("button", {
                name: "Unassign",
            })
        ).toHaveCount(0);

        await expect(page).toHaveURL(
            new RegExp(`/tickets/${ticketId}$`)
        );
    });
});
