# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-products.spec.ts >> TC006: Search functionality on dashboard
- Location: PAutomation\tests\e2e\02-products.spec.ts:11:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.fill: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('[data-testid="search-box"]')

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - paragraph [ref=e7]: This domain is for use in documentation examples without needing permission. This is not a service; avoid relying on it for testing and monitoring purposes.
  - paragraph [ref=e8]: هذا النطاق مُخصص للاستخدام في أمثلة التوثيق دون الحاجة إلى إذن. هذه ليست خدمة، يُرجى تجنب الاعتماد عليها لأغراض الاختبار والمراقبة.
  - paragraph [ref=e9]: 该域名仅用于文档示例，无需获得许可。这并非一项服务，请勿将其用于测试和监控目的。
  - paragraph [ref=e10]: L’usage de ce domaine est réservé à des exemples de documentation, sans autorisation préalable. Il ne s’agit pas d’un service ; son utilisation à des fins de test ou de surveillance est à éviter.
  - paragraph [ref=e11]: Данный домен предназначен для использования в примерах документации без необходимости получения предварительного разрешения. Это не сервис; не рекомендуется его использование для тестирования и мониторинга.
  - paragraph [ref=e12]: Este dominio está destinado al uso en ejemplos de documentación sin necesidad de permiso. Esto no es un servicio; evitar utilizarlo para realizar pruebas o monitoreos.
  - link "Learn more" [ref=e13] [cursor=pointer]:
    - /url: https://iana.org/help/example-domains
```

# Test source

```ts
  1   | import { Page, expect } from '@playwright/test';
  2   | 
  3   | /**
  4   |  * Base Page - Common functionality for all pages
  5   |  */
  6   | export class BasePage {
  7   |   constructor(protected page: Page) {}
  8   | 
  9   |   async goto(path: string = '/') {
  10  |     await this.page.goto(path);
  11  |   }
  12  | 
  13  |   async fillInput(selector: string, text: string) {
> 14  |     await this.page.locator(selector).fill(text);
      |                                       ^ Error: locator.fill: Test timeout of 30000ms exceeded.
  15  |   }
  16  | 
  17  |   async click(selector: string) {
  18  |     await this.page.locator(selector).click();
  19  |   }
  20  | 
  21  |   async clickByText(text: string) {
  22  |     await this.page.locator(`button:has-text("${text}")`).click();
  23  |   }
  24  | 
  25  |   async getText(selector: string): Promise<string | null> {
  26  |     return await this.page.locator(selector).textContent();
  27  |   }
  28  | 
  29  |   async isVisible(selector: string): Promise<boolean> {
  30  |     return await this.page.locator(selector).isVisible();
  31  |   }
  32  | 
  33  |   async isHidden(selector: string): Promise<boolean> {
  34  |     return await this.page.locator(selector).isHidden();
  35  |   }
  36  | 
  37  |   async waitForElement(selector: string, timeout: number = 5000) {
  38  |     await this.page.locator(selector).waitFor({ timeout });
  39  |   }
  40  | 
  41  |   async selectDropdown(selector: string, value: string) {
  42  |     await this.page.locator(selector).selectOption(value);
  43  |   }
  44  | 
  45  |   async getElementCount(selector: string): Promise<number> {
  46  |     return await this.page.locator(selector).count();
  47  |   }
  48  | 
  49  |   async hasText(selector: string, text: string): Promise<boolean> {
  50  |     return await this.page.locator(selector).locator(`text=${text}`).isVisible();
  51  |   }
  52  | 
  53  |   async getAttribute(selector: string, attribute: string): Promise<string | null> {
  54  |     return await this.page.locator(selector).getAttribute(attribute);
  55  |   }
  56  | 
  57  |   async reload() {
  58  |     await this.page.reload();
  59  |   }
  60  | 
  61  |   async goBack() {
  62  |     await this.page.goBack();
  63  |   }
  64  | 
  65  |   async getCurrentUrl(): Promise<string> {
  66  |     return this.page.url();
  67  |   }
  68  | 
  69  |   async getPageTitle(): Promise<string> {
  70  |     return await this.page.title();
  71  |   }
  72  | 
  73  |   async closePopup(closeButtonSelector: string = 'button[aria-label="Close"]') {
  74  |     const isVisible = await this.isVisible(closeButtonSelector);
  75  |     if (isVisible) {
  76  |       await this.click(closeButtonSelector);
  77  |     }
  78  |   }
  79  | 
  80  |   async switchToFrame(frameSelector: string) {
  81  |     const frameLocator = this.page.frameLocator(frameSelector);
  82  |     return frameLocator;
  83  |   }
  84  | 
  85  |   async switchToTab(title: string) {
  86  |     const page = await this.page.context().waitForEvent('page');
  87  |     if (await page.title() === title) {
  88  |       return page;
  89  |     }
  90  |     throw new Error(`Tab with title "${title}" not found`);
  91  |   }
  92  | 
  93  |   async fillMultipleInputs(data: { [key: string]: string }) {
  94  |     for (const [selector, value] of Object.entries(data)) {
  95  |       await this.fillInput(selector, value);
  96  |     }
  97  |   }
  98  | 
  99  |   async clickMultiple(selectors: string[]) {
  100 |     for (const selector of selectors) {
  101 |       await this.click(selector);
  102 |     }
  103 |   }
  104 | }
  105 | 
```