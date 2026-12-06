import { expect, test, type Page } from "@playwright/test";

const baseUrl = process.env.E2E_BASE_URL ?? "http://localhost:5173";
const email = process.env.E2E_SUPERADMIN_EMAIL;
const password = process.env.E2E_SUPERADMIN_PASSWORD;
const hasCredentials = Boolean(email && password);

async function signIn(page: Page): Promise<void> {
  await page.goto(`${baseUrl}/signin`);
  await page.getByTestId("signin-email").fill(email!);
  await page.getByTestId("signin-password").fill(password!);
  await page.getByTestId("signin-submit").click();
  await expect(page).not.toHaveURL(/\/signin(?:\?.*)?$/);
}

test.describe("super admin violations", () => {
  test.skip(
    !hasCredentials,
    "Set E2E_SUPERADMIN_EMAIL and E2E_SUPERADMIN_PASSWORD to run authenticated violations checks.",
  );

  test("uses the global association selector without a duplicate page selector", async ({ page }) => {
    await signIn(page);
    await page.goto(`${baseUrl}/violations`);

    await expect(page.getByRole("heading", { name: "Violations", exact: true })).toBeVisible();
    await expect(page.getByRole("combobox")).toHaveCount(1);
    await expect(page.getByRole("columnheader", { name: "Violation ID" })).toBeVisible();
  });

  test("opens a violation on its dedicated detail route", async ({ page }) => {
    await signIn(page);
    await page.goto(`${baseUrl}/violations`);

    const viewButton = page.getByTitle("View violation details").first();
    await expect(viewButton).toBeVisible();
    await viewButton.click();

    await expect(page).toHaveURL(/\/violations\/[^/]+$/);
    await expect(page.getByTitle("Back to violations")).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});
