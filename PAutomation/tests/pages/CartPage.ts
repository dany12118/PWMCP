import { Page } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Cart Page - Shopping cart management
 */
export class CartPage extends BasePage {
  private readonly CART_CONTAINER = '[data-testid="cart-container"]';
  private readonly CART_ITEM = '[data-testid="cart-item"]';
  private readonly CART_ITEM_QUANTITY = '[data-testid="item-quantity"]';
  private readonly CART_ITEM_PRICE = '[data-testid="item-price"]';
  private readonly REMOVE_BUTTON = '[data-testid="remove-btn"]';
  private readonly TOTAL_PRICE = '[data-testid="total-price"]';
  private readonly CHECKOUT_BUTTON = '[data-testid="checkout-btn"]';
  private readonly EMPTY_CART_MESSAGE = '[data-testid="empty-cart-msg"]';
  private readonly CONTINUE_SHOPPING_BUTTON = '[data-testid="continue-shopping-btn"]';

  constructor(page: Page) {
    super(page);
  }

  async navigateToCart() {
    await this.goto('/cart');
  }

  async getCartItemCount(): Promise<number> {
    return await this.getElementCount(this.CART_ITEM);
  }

  async removeItemFromCart(itemName: string) {
    const item = this.page.locator(`${this.CART_ITEM}:has-text("${itemName}")`);
    await item.locator(this.REMOVE_BUTTON).click();
  }

  async updateItemQuantity(itemName: string, quantity: number) {
    const item = this.page.locator(`${this.CART_ITEM}:has-text("${itemName}")`);
    await item.locator(this.CART_ITEM_QUANTITY).clear();
    await item.locator(this.CART_ITEM_QUANTITY).fill(String(quantity));
  }

  async getTotalPrice(): Promise<string | null> {
    return await this.getText(this.TOTAL_PRICE);
  }

  async clickCheckout() {
    await this.click(this.CHECKOUT_BUTTON);
  }

  async clickContinueShopping() {
    await this.click(this.CONTINUE_SHOPPING_BUTTON);
  }

  async isCartEmpty(): Promise<boolean> {
    return await this.isVisible(this.EMPTY_CART_MESSAGE);
  }

  async getItemPrice(itemName: string): Promise<string | null> {
    const item = this.page.locator(`${this.CART_ITEM}:has-text("${itemName}")`);
    return await item.locator(this.CART_ITEM_PRICE).textContent();
  }

  async isCheckoutButtonEnabled(): Promise<boolean> {
    return await this.page.locator(this.CHECKOUT_BUTTON).isEnabled();
  }

  async clearCart() {
    const count = await this.getCartItemCount();
    for (let i = 0; i < count; i++) {
      const firstItem = this.page.locator(this.CART_ITEM).first();
      const itemText = await firstItem.textContent();
      if (itemText) {
        await this.removeItemFromCart(itemText);
      }
    }
  }
}
