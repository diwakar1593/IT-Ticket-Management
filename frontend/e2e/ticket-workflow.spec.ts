
import { expect, test, type Page } from "@playwright/test";

const env = (
    globalThis as typeof globalThis & {
        process?: {
            env: Record<string, string | undefined>;
        };
    }
).process?.env ?? {};

const employeeEmail = env.E2E_EMPLOYEE_EMAIL ?? "";
const employeePassword = env.E2E_EMPLOYEE_PASSWORD ?? "";

async function loginAsEmployee(page: Page) {
    test.skip(
        !employeeEmail || !employeePassword,
        "Employee test credentials are required."
    );

    await page.goto("/login");

    await page.getByPlaceholder("Enter your email").fill(employeeEmail);
    await page.getByPlaceholder("Enter your password").fill(employeePassword);

    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page).toHaveURL(/\/dashboard$/, {
        timeout: 15000,
    });
}

async function openCreateTicketPage(page: Page) {
    await page.goto("/tickets/create");

    await expect(
        page.getByRole("heading", { name: "Create New Ticket" })
    ).toBeVisible();

    await expect(
        page.getByLabel("Ticket Title")
    ).toBeVisible();

    await expect(
        page.getByLabel("Description")
    ).toBeVisible();

    await expect(
        page.getByLabel("Category")
    ).toBeVisible();

    await expect(
        page.getByLabel("Priority")
    ).toBeVisible();
}

test.describe("Ticket Creation Workflow", () => {

    test.beforeEach(async ({ page }) => {
        await loginAsEmployee(page);
        await openCreateTicketPage(page);
    });

    test("TC-TICKET-001 — displays ticket creation form", async ({ page }) => {
        await expect(
            page.getByRole("heading", {
                name: "Ticket Information",
            })
        ).toBeVisible();

        await expect(
            page.getByLabel("Ticket Title")
        ).toBeVisible();

        await expect(
            page.getByLabel("Description")
        ).toBeVisible();

        await expect(
            page.getByLabel("Category")
        ).toBeVisible();

        await expect(
            page.getByLabel("Priority")
        ).toBeVisible();

        await expect(
            page.getByRole("button", {
                name: "Submit Ticket",
            })
        ).toBeEnabled();
    });

    test("TC-TICKET-002 — loads categories and priorities", async ({ page }) => {
        const categoryOptions = page
            .getByLabel("Category")
            .locator("option");

        const priorityOptions = page
            .getByLabel("Priority")
            .locator("option");

        expect(await categoryOptions.count()).toBeGreaterThan(1);
        expect(await priorityOptions.count()).toBeGreaterThan(1);

        await expect(
            page.getByLabel("Category")
        ).toHaveValue("");

        await expect(
            page.getByLabel("Priority")
        ).toHaveValue("");
    });

    test("TC-TICKET-003 — validates mandatory fields", async ({ page }) => {
        await page.getByRole("button", {
            name: "Submit Ticket",
        }).click();

        await expect(
            page.getByText(
                "Title must contain at least 5 characters."
            )
        ).toBeVisible();

        await expect(
            page.getByText(
                "Description must contain at least 10 characters."
            )
        ).toBeVisible();

        await expect(
            page.getByText("Please select a category.")
        ).toBeVisible();

        await expect(
            page.getByText("Please select a priority.")
        ).toBeVisible();

        await expect(page).toHaveURL(/\/tickets\/create$/);
    });

    test("TC-TICKET-004 — validates minimum title length", async ({ page }) => {
        await page.getByLabel("Ticket Title").fill("Test");

        await page.getByLabel("Description").fill(
            "This is a valid test description."
        );

        await page.getByRole("button", {
            name: "Submit Ticket",
        }).click();

        await expect(
            page.getByText(
                "Title must contain at least 5 characters."
            )
        ).toBeVisible();
    });

    test("TC-TICKET-005 — validates minimum description length", async ({ page }) => {
        await page.getByLabel("Ticket Title").fill("Test ticket");

        await page.getByLabel("Description").fill("Short");

        await page.getByRole("button", {
            name: "Submit Ticket",
        }).click();

        await expect(
            page.getByText(
                "Description must contain at least 10 characters."
            )
        ).toBeVisible();
    });

    test("TC-TICKET-006 — creates a ticket successfully", async ({ page }) => {
        const category = page.getByLabel("Category");
        const priority = page.getByLabel("Priority");

        const categoryValues = await category
            .locator("option")
            .evaluateAll((options) =>
                options
                    .map((option) => (option as HTMLOptionElement).value)
                    .filter(Boolean)
            );

        const priorityValues = await priority
            .locator("option")
            .evaluateAll((options) =>
                options
                    .map((option) => (option as HTMLOptionElement).value)
                    .filter(Boolean)
            );

        expect(categoryValues.length).toBeGreaterThan(0);
        expect(priorityValues.length).toBeGreaterThan(0);

        const uniqueTitle = `Automated ITSM Ticket ${Date.now()}`;

        await page.getByLabel("Ticket Title").fill(uniqueTitle);

        await page.getByLabel("Description").fill(
            "This ticket was created automatically by the Playwright end-to-end test suite."
        );

        await category.selectOption(categoryValues[0]);
        await priority.selectOption(priorityValues[0]);

        const createResponsePromise = page.waitForResponse(
            (response) =>
                response.request().method() === "POST" &&
                new URL(response.url()).pathname.endsWith("/tickets"),
            { timeout: 20000 }
        );

        await page.getByRole("button", {
            name: "Submit Ticket",
        }).click();

        const response = await createResponsePromise;

        expect(
            response.status(),
            "Ticket creation API should return a successful status."
        ).toBeGreaterThanOrEqual(200);

        expect(response.status()).toBeLessThan(300);

        const createdTicket = await response.json();

        expect(createdTicket.id).toBeTruthy();

        await expect(page).toHaveURL(
            new RegExp(`/tickets/${createdTicket.id}$`),
            { timeout: 15000 }
        );

        await expect(
            page.getByText(uniqueTitle)
        ).toBeVisible();
    });

    test("TC-TICKET-007 — cancel returns to My Tickets", async ({ page }) => {
        await page.getByRole("button", {
            name: "Cancel",
        }).click();

        await expect(page).toHaveURL(/\/tickets$/);
    });

    test("TC-TICKET-008 — back navigation returns to My Tickets", async ({ page }) => {
        await page.getByRole("button", {
            name: "Back to My Tickets",
        }).click();

        await expect(page).toHaveURL(/\/tickets$/);
    });
});
