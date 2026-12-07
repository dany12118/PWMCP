import { Page } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Checkout Page - Payment and shipping info
 */
export class CheckoutPage extends BasePage {
  private readonly FIRST_NAME_INPUT = '[data-testid="first-name"]';
  private readonly LAST_NAME_INPUT = '[data-testid="last-name"]';
  private readonly EMAIL_INPUT = '[data-testid="email"]';
  private readonly ADDRESS_INPUT = '[data-testid="address"]';
  private readonly CITY_INPUT = '[data-testid="city"]';
  private readonly ZIP_INPUT = '[data-testid="zip"]';
  private readonly STATE_DROPDOWN = '[data-testid="state"]';
  private readonly PAYMENT_METHOD = '[data-testid="payment-method"]';
  private readonly CARD_NUMBER_INPUT = '[data-testid="card-number"]';
  private readonly PLACE_ORDER_BUTTON = '[data-testid="place-order-btn"]';
  private readonly ORDER_CONFIRMATION = '[data-testid="order-confirmation"]';
  private readonly CONTINUE_BUTTON = '[data-testid="continue-btn"]';

  constructor(page: Page) {
    super(page);
  }

  async navigateToCheckout() {
    await this.goto('/checkout');
  }

  async fillShippingInfo(shippingData: {
    firstName: string;
    lastName: string;
    email: string;
    address: string;
    city: string;
    state: string;
    zip: string;
  }) {
    await this.fillInput(this.FIRST_NAME_INPUT, shippingData.firstName);
    await this.fillInput(this.LAST_NAME_INPUT, shippingData.lastName);
    await this.fillInput(this.EMAIL_INPUT, shippingData.email);
    await this.fillInput(this.ADDRESS_INPUT, shippingData.address);
    await this.fillInput(this.CITY_INPUT, shippingData.city);
    await this.selectDropdown(this.STATE_DROPDOWN, shippingData.state);
    await this.fillInput(this.ZIP_INPUT, shippingData.zip);
  }

  async selectPaymentMethod(method: string) {
    await this.click(`[data-testid="payment-${method}"]`);
  }

  async fillCardDetails(cardNumber: string, expiryDate: string, cvv: string) {
    await this.fillInput(this.CARD_NUMBER_INPUT, cardNumber);
    await this.fillInput('[data-testid="expiry"]', expiryDate);
    await this.fillInput('[data-testid="cvv"]', cvv);
  }

  async placeOrder() {
    await this.click(this.PLACE_ORDER_BUTTON);
  }

  async isOrderConfirmed(): Promise<boolean> {
    return await this.isVisible(this.ORDER_CONFIRMATION);
  }

  async getOrderConfirmationMessage(): Promise<string | null> {
    return await this.getText(this.ORDER_CONFIRMATION);
  }

  async isPlaceOrderButtonEnabled(): Promise<boolean> {
    return await this.page.locator(this.PLACE_ORDER_BUTTON).isEnabled();
  }

  async clickContinue() {
    await this.click(this.CONTINUE_BUTTON);
  }

  async fillAddressQuickly(
    firstName: string,
    lastName: string,
    email: string,
    address: string,
    city: string,
    state: string,
    zip: string
  ) {
    await this.fillShippingInfo({
      firstName,
      lastName,
      email,
      address,
      city,
      state,
      zip,
    });
  }
}
