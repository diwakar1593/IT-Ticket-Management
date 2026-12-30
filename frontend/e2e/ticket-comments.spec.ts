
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

    const title = `Comment Automation ${Date.now()}`;

    await page.getByLabel("Ticket Title").fill(title);

    await page.getByLabel("Description").fill(
        "Automated ticket created for testing public comments and internal notes."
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

async function postComment(
    page: Page,
    ticketId: string,
    comment: string,
    internal = false
) {
    await page.getByPlaceholder(
        "Write your comment here..."
    ).fill(comment);

    if (internal) {
        await page.getByRole("checkbox", {
            name: "Mark as internal comment",
        }).check();
    }

    const responsePromise = page.waitForResponse(response =>
        response.request().method() === "POST" &&
        new URL(response.url()).pathname.endsWith(
            `/tickets/${ticketId}/comments`
        )
    );

    await page.getByRole("button", {
        name: "Post Comment",
    }).click();

    return await responsePromise;
}

test.describe("Ticket Comments and Internal Notes", () => {

    test.beforeEach(async ({ page }) => {
        test.skip(
            !employee.email || !employee.password,
            "Employee credentials are required."
        );

        await login(page, employee);
    });

    test("TC-COMMENT-001 — Employee adds a public comment", async ({ page }) => {
        const ticketId = await createTicket(page);

        const comment = `Public comment ${Date.now()}`;

        const response = await postComment(
            page,
            ticketId,
            comment
        );

        expect(response.status()).toBe(201);

        await expect(
            page.getByText(comment, { exact: true })
        ).toBeVisible();

        // Verify persistence after refresh.
        await page.reload();

        await expect(
            page.getByText(comment, { exact: true })
        ).toBeVisible();
    });

    test("TC-COMMENT-002 — Empty comment cannot be submitted", async ({ page }) => {
        await createTicket(page);

        const commentInput = page.getByPlaceholder(
            "Write your comment here..."
        );

        await expect(commentInput).toBeVisible();

        const postButton = page.getByRole("button", {
            name: "Post Comment",
        });

        // The application disables submission when the field is empty.
        await expect(postButton).toBeDisabled();

        await commentInput.fill("   ");

        await expect(postButton).toBeDisabled();
    });

    test("TC-COMMENT-003 — Comment character limit is enforced", async ({ page }) => {
        await createTicket(page);

        const commentInput = page.getByPlaceholder(
            "Write your comment here..."
        );

        const maximumComment = "A".repeat(5000);

        await commentInput.fill(maximumComment);

        await expect(commentInput).toHaveValue(maximumComment);

        await expect(
            page.getByText("5000/5000", { exact: true })
        ).toBeVisible();

        // The textarea must not accept more than 5000 characters.
        await commentInput.pressSequentially("B");

        await expect(commentInput).toHaveValue(maximumComment);

        const currentUrl = page.url();
        const ticketId = currentUrl.match(/\/tickets\/([^/?#]+)$/)?.[1];

        if (!ticketId) {
            throw new Error("Ticket ID not found in URL.");
        }

        const response = await postComment(
            page,
            ticketId,
            maximumComment
        );

        expect(response.status()).toBe(201);

        await expect(
            page.getByText(maximumComment, { exact: true })
        ).toBeVisible();
    });

    test("TC-COMMENT-004 — Admin adds an internal comment", async ({ page }) => {
        test.skip(
            !admin.email || !admin.password,
            "Admin credentials are required."
        );

        const ticketId = await createTicket(page);

        await logout(page);
        await login(page, admin);

        await page.goto(`/tickets/${ticketId}`);

        await expect(
            page.getByRole("heading", { name: "Comments" })
        ).toBeVisible();

        const comment = `Internal note ${Date.now()}`;

        const response = await postComment(
            page,
            ticketId,
            comment,
            true
        );

        expect(response.status()).toBe(201);

        await expect(
            page.getByText(comment, { exact: true })
        ).toBeVisible();

        await expect(
            page.getByText("Internal", { exact: true })
        ).toBeVisible();

        // Verify internal comment persists.
        await page.reload();

        await expect(
            page.getByText(comment, { exact: true })
        ).toBeVisible();

        await expect(
            page.getByText("Internal", { exact: true })
        ).toBeVisible();
    });

    test("TC-COMMENT-005 — Employee cannot create an internal comment", async ({ page }) => {
        const ticketId = await createTicket(page);

        const comment = `Unauthorized internal note ${Date.now()}`;

        const response = await postComment(
            page,
            ticketId,
            comment,
            true
        );

        // Backend must reject employee internal comments.

        expect(response.status()).toBe(400);

        const responseBody = await response.json();

        expect(responseBody.message).toBe(
            "You are not allowed to create internal comments."
        );

        await expect(
            page.getByText(
                "Unable to add comment. Please try again."
            )
        ).toBeVisible();

        // Confirm the rejected comment was not persisted.
        await page.reload();

        await expect(
            page.getByRole("heading", { name: "Comments" })
        ).toBeVisible();

        await expect(
            page.getByText(comment, { exact: true })
        ).toHaveCount(0);
    });

    test("TC-COMMENT-006 — Employee cannot view internal comments", async ({ page }) => {
        test.skip(
            !admin.email || !admin.password,
            "Admin credentials are required."
        );

        const ticketId = await createTicket(page);

        const publicComment = `Visible public comment ${Date.now()}`;
        const internalComment = `Restricted internal note ${Date.now()}`;

        // Employee adds a public comment.
        const publicResponse = await postComment(
            page,
            ticketId,
            publicComment
        );

        expect(publicResponse.status()).toBe(201);

        // Admin adds an internal comment to the same ticket.
        await logout(page);
        await login(page, admin);

        await page.goto(`/tickets/${ticketId}`);

        const internalResponse = await postComment(
            page,
            ticketId,
            internalComment,
            true
        );

        expect(internalResponse.status()).toBe(201);

        // Employee must only see the public comment.
        await logout(page);
        await login(page, employee);

        await page.goto(`/tickets/${ticketId}`);

        await expect(
            page.getByRole("heading", { name: "Comments" })
        ).toBeVisible();

        await expect(
            page.getByText(publicComment, { exact: true })
        ).toBeVisible();

        await expect(
            page.getByText(internalComment, { exact: true })
        ).toHaveCount(0);

        await expect(
            page.getByText("Internal", { exact: true })
        ).toHaveCount(0);
    });

});
