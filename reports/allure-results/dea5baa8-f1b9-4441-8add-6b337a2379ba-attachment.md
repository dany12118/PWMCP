# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-products.spec.ts >> TC008: Sort products by price
- Location: PAutomation\tests\e2e\02-products.spec.ts:62:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.textContent: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('[data-testid="product-item"]:first-child [data-testid="product-name"]')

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
  1  | import { Page } from '@playwright/test';
  2  | import { BasePage } from './BasePage';
  3  | 
  4  | /**
  5  |  * Product Page - Product listing and details
  6  |  */
  7  | export class ProductPage extends BasePage {
  8  |   private readonly PRODUCT_LIST = '[data-testid="product-list"]';
  9  |   private readonly PRODUCT_ITEM = '[data-testid="product-item"]';
  10 |   private readonly PRODUCT_NAME = '[data-testid="product-name"]';
  11 |   private readonly PRODUCT_PRICE = '[data-testid="product-price"]';
  12 |   private readonly ADD_TO_CART_BUTTON = '[data-testid="add-to-cart"]';
  13 |   private readonly QUANTITY_INPUT = '[data-testid="quantity"]';
  14 |   private readonly SORT_DROPDOWN = '[data-testid="sort"]';
  15 |   private readonly CATEGORY_FILTER = '[data-testid="category-filter"]';
  16 |   private readonly PRICE_RANGE_SLIDER = '[data-testid="price-slider"]';
  17 | 
  18 |   constructor(page: Page) {
  19 |     super(page);
  20 |   }
  21 | 
  22 |   async navigateToProducts() {
  23 |     await this.goto('/products');
  24 |   }
  25 | 
  26 |   async getProductCount(): Promise<number> {
  27 |     return await this.getElementCount(this.PRODUCT_ITEM);
  28 |   }
  29 | 
  30 |   async getProductByName(productName: string) {
  31 |     return this.page.locator(`${this.PRODUCT_ITEM}:has-text("${productName}")`);
  32 |   }
  33 | 
  34 |   async clickProductByName(productName: string) {
  35 |     await this.getProductByName(productName).click();
  36 |   }
  37 | 
  38 |   async addToCart(productName: string, quantity: number = 1) {
  39 |     const product = this.getProductByName(productName);
  40 |     await product.locator(this.ADD_TO_CART_BUTTON).click();
  41 |     if (quantity > 1) {
  42 |       await this.fillInput(this.QUANTITY_INPUT, String(quantity));
  43 |     }
  44 |   }
  45 | 
  46 |   async sortBy(sortOption: string) {
  47 |     await this.selectDropdown(this.SORT_DROPDOWN, sortOption);
  48 |   }
  49 | 
  50 |   async filterByCategory(category: string) {
  51 |     await this.selectDropdown(this.CATEGORY_FILTER, category);
  52 |   }
  53 | 
  54 |   async getProductPrice(productName: string): Promise<string | null> {
  55 |     const product = this.getProductByName(productName);
  56 |     return await product.locator(this.PRODUCT_PRICE).textContent();
  57 |   }
  58 | 
  59 |   async isProductListVisible(): Promise<boolean> {
  60 |     return await this.isVisible(this.PRODUCT_LIST);
  61 |   }
  62 | 
  63 |   async filterByPriceRange(minPrice: number, maxPrice: number) {
  64 |     await this.page.locator(`${this.PRICE_RANGE_SLIDER}[min-value]`).fill(String(minPrice));
  65 |     await this.page.locator(`${this.PRICE_RANGE_SLIDER}[max-value]`).fill(String(maxPrice));
  66 |   }
  67 | 
  68 |   async getFirstProductName(): Promise<string | null> {
> 69 |     return await this.page.locator(`${this.PRODUCT_ITEM}:first-child ${this.PRODUCT_NAME}`).textContent();
     |                                                                                             ^ Error: locator.textContent: Test timeout of 30000ms exceeded.
  70 |   }
  71 | }
  72 | 
```