import { Page } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Product Page - Product listing and details
 */
export class ProductPage extends BasePage {
  private readonly PRODUCT_LIST = '[data-testid="product-list"]';
  private readonly PRODUCT_ITEM = '[data-testid="product-item"]';
  private readonly PRODUCT_NAME = '[data-testid="product-name"]';
  private readonly PRODUCT_PRICE = '[data-testid="product-price"]';
  private readonly ADD_TO_CART_BUTTON = '[data-testid="add-to-cart"]';
  private readonly QUANTITY_INPUT = '[data-testid="quantity"]';
  private readonly SORT_DROPDOWN = '[data-testid="sort"]';
  private readonly CATEGORY_FILTER = '[data-testid="category-filter"]';
  private readonly PRICE_RANGE_SLIDER = '[data-testid="price-slider"]';

  constructor(page: Page) {
    super(page);
  }

  async navigateToProducts() {
    await this.goto('/products');
  }

  async getProductCount(): Promise<number> {
    return await this.getElementCount(this.PRODUCT_ITEM);
  }

  getProductByName(productName: string) {
    return this.page.locator(`${this.PRODUCT_ITEM}:has-text("${productName}")`);
  }

  async clickProductByName(productName: string) {
    await this.getProductByName(productName).click();
  }

  async addToCart(productName: string, quantity: number = 1) {
    const product = this.getProductByName(productName);
    await product.locator(this.ADD_TO_CART_BUTTON).click();
    if (quantity > 1) {
      await this.fillInput(this.QUANTITY_INPUT, String(quantity));
    }
  }

  async sortBy(sortOption: string) {
    await this.selectDropdown(this.SORT_DROPDOWN, sortOption);
  }

  async filterByCategory(category: string) {
    await this.selectDropdown(this.CATEGORY_FILTER, category);
  }

  async getProductPrice(productName: string): Promise<string | null> {
    const product = this.getProductByName(productName);
    return await product.locator(this.PRODUCT_PRICE).textContent();
  }

  async isProductListVisible(): Promise<boolean> {
    return await this.isVisible(this.PRODUCT_LIST);
  }

  async filterByPriceRange(minPrice: number, maxPrice: number) {
    await this.page.locator(`${this.PRICE_RANGE_SLIDER}[min-value]`).fill(String(minPrice));
    await this.page.locator(`${this.PRICE_RANGE_SLIDER}[max-value]`).fill(String(maxPrice));
  }

  async getFirstProductName(): Promise<string | null> {
    return await this.page.locator(`${this.PRODUCT_ITEM}:first-child ${this.PRODUCT_NAME}`).textContent();
  }
}
