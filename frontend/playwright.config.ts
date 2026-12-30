
import { defineConfig, devices } from "@playwright/test";

const env = (
    globalThis as typeof globalThis & {
        process?: {
            env: Record<string, string | undefined>;
        };
    }
).process?.env ?? {};

const baseURL =
    env.PLAYWRIGHT_BASE_URL ?? "http://localhost:5173";

export default defineConfig({
    testDir: "./e2e",

    fullyParallel: false,

    forbidOnly: Boolean(env.CI),

    retries: env.CI ? 1 : 0,

    // Run sequentially to avoid shared backend test-data conflicts.
    workers: 1,

    reporter: [
        ["list"],
        ["html", {
            outputFolder: "playwright-report",
            open: "never",
        }],
        ["junit", {
            outputFile: "test-results/junit.xml",
        }],
    ],

    use: {
        baseURL,
        trace: "retain-on-failure",
        screenshot: "only-on-failure",
        video: "retain-on-failure",
    },

    projects: [
        {
            name: "chromium",
            use: {
                ...devices["Desktop Chrome"],
            },
        },
    ],

    webServer: {
        command:
            "npm run dev -- --host 127.0.0.1 --port 5173 --strictPort",

        url: baseURL,

        reuseExistingServer: true,

        timeout: 120_000,
    },
});
