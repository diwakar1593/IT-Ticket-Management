# Playwright E2E tests

## Setup (Windows PowerShell)

```powershell
npm install
npx playwright install chromium
Copy-Item .env.e2e.example .env.e2e
```

Populate `.env.e2e` with dedicated test account credentials. Do not use production credentials or commit `.env.e2e`.

PowerShell does not automatically load `.env.e2e`; set variables in the current terminal before running tests, or use your preferred local environment loader. Example:

```powershell
$env:E2E_EMPLOYEE_EMAIL="employee-test@example.local"
$env:E2E_EMPLOYEE_PASSWORD="replace-with-test-password"
npm run test:e2e
```

Repeat for the other role variables to enable their tests. Tests without configured credentials are skipped intentionally.

## Reports

```powershell
npm run test:e2e
npm run test:e2e:report
```

The HTML report is written to `playwright-report`; JUnit XML is written to `test-results/junit.xml`.

## Initial scope

The first suite covers login form validation, invalid credentials, logout, protected-route redirection, and role-based route access. It does not yet automate ticket CRUD or API security. Add those suites only after test accounts and deterministic seed data are available.
