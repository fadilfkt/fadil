import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { parsePrice } from '../utils/helpers';

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

export class InventoryPage extends BasePage {
  readonly title: Locator;
  readonly items: Locator;
  readonly itemNames: Locator;
  readonly itemPrices: Locator;
  readonly sortSelect: Locator;
  readonly cartLink: Locator;
  readonly cartBadge: Locator;

  constructor(page: Page) {
    super(page);
    this.title = page.getByTestId('title');
    this.items = page.getByTestId('inventory-item');
    this.itemNames = page.getByTestId('inventory-item-name');
    this.itemPrices = page.getByTestId('inventory-item-price');
    this.sortSelect = page.getByTestId('product-sort-container');
    this.cartLink = page.getByTestId('shopping-cart-link');
    this.cartBadge = page.getByTestId('shopping-cart-badge');
  }

  /** The product card whose name matches. */
  itemByName(name: string): Locator {
    return this.items.filter({ has: this.itemNames.filter({ hasText: name }) });
  }

  async addToCart(name: string): Promise<void> {
    await this.itemByName(name).getByRole('button', { name: 'Add to cart' }).click();
  }

  async removeFromCart(name: string): Promise<void> {
    await this.itemByName(name).getByRole('button', { name: 'Remove' }).click();
  }

  async addMany(names: string[]): Promise<void> {
    for (const name of names) await this.addToCart(name);
  }

  async sortBy(option: SortOption): Promise<void> {
    await this.sortSelect.selectOption(option);
    await expect(this.sortSelect).toHaveValue(option);
  }

  async getProductNames(): Promise<string[]> {
    await expect(this.items.first()).toBeVisible();
    return this.itemNames.allTextContents();
  }

  async getProductPrices(): Promise<number[]> {
    await expect(this.items.first()).toBeVisible();
    return (await this.itemPrices.allTextContents()).map(parsePrice);
  }

  async openProduct(name: string): Promise<void> {
    await this.itemNames.filter({ hasText: name }).click();
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/inventory\.html/);
    await expect(this.title).toHaveText('Products');
  }
}
