import { test } from "@playwright/test";

// Drafts are skipped until application details and assertions are supplied.
test.skip("US-1001 - 1. Successful login with valid credentials", async ({ page }) => {
  await page.goto(process.env.LOGIN_URL || "https://example.com/login");
  // 1. Open https://example.com/login (sample URL).
  // 2. Enter a valid username and password from the test environment.
  // 3. Select Login.
  // Expected: The user is authenticated and redirected to the dashboard.
  // TODO: Add real selectors, actions, test data, and assertions before enabling.

   page.locator('.product').filter({ hasText: 'Laptop' });
   page.locator('').filter({hasText:'Laptop'});
   page.locator(".product").filter({hasText:'Laptop'});
// page.locator('.product').waitFor()
   page.locator('.product').waitFor({state:'visible',timeout:5000});
   page.locator('.product').waitFor();
   page.waitForURL('/product');

   
});

test.skip("US-1001 - 2. Login with an invalid password", async ({ page }) => {
  await page.goto(process.env.LOGIN_URL || "https://example.com/login");
  // 1. Open https://example.com/login (sample URL).
  // 2. Enter a valid username and an invalid password.
  // 3. Select Login.
  // Expected: The message "Invalid username or password" is displayed.
  // TODO: Add real selectors, actions, test data, and assertions before enabling.
  page.screenshot({path:'screenshot.png',fullPage:true});
  const start=await startLocator.boundingBox();
  const  end = await endLocator.boundingBox();

  await page.screenshot({
    path:'ss.png',
    quality: 80,
    clip:{
      x:start!.x,
      y:start!.y,
      width:Math.max(start.width,end.width),
      height:(end.y+end.height)-start.y
    }
  })

  x:start.x
  y:start.y,
  width:Math.max(start.width,end.width),
  height:(end.y+end.height)-start.y
  width:page.viewportSize()?.width,
  page.viewportSize()?.height,
  height:1000
  
});

test.skip("US-1001 - 3. Required username and password validation", async ({ page }) => {
  await page.goto(process.env.LOGIN_URL || "https://example.com/login");
  // 1. Open https://example.com/login (sample URL).
  // 2. Leave the username and password empty.
  // 3. Select Login.
  // Expected: Validation messages appear for both mandatory fields.
  // TODO: Add real selectors, actions, test data, and assertions before enabling.
});

test.skip("US-1001 - 4. Remember username after reopening the application", async ({ page }) => {
  await page.goto(process.env.LOGIN_URL || "https://example.com/login");
  // 1. Open https://example.com/login (sample URL).
  // 2. Enter valid credentials and select Remember Me.
  // 3. Log in successfully, close the application, and reopen its login page.
  // Expected: The username is pre-populated on the login page.
  // TODO: Add real selectors, actions, test data, and assertions before enabling.
});

test.skip("US-1001 - 5. Lock an account after five failed login attempts", async ({ page }) => {
  await page.goto(process.env.LOGIN_URL || "https://example.com/login");
  // 1. Use a dedicated active test account that is safe to lock.
  // 2. Open https://example.com/login (sample URL).
  // 3. Enter its username and an incorrect password five consecutive times.
  // 4. Check the lock message and the 15-minute lock duration.
  // Expected: The account is locked for 15 minutes and an appropriate message is displayed.
  // TODO: Add real selectors, actions, test data, and assertions before enabling.
});
