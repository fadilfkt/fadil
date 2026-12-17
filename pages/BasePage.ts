import { expect, Page } from '@playwright/test';
import { AppMenu } from './components/AppMenu';

/** Shared behaviour for every page object. */
export abstract class BasePage {
  /** The burger menu is available on every page after login. */
  readonly menu: AppMenu;

  constructor(protected readonly page: Page) {
    this.menu = new AppMenu(page);
  }

  async goto(path = '/'): Promise<void> {
    await this.page.goto(path);
  }

  async expectUrl(pattern: RegExp): Promise<void> {
    await expect(this.page).toHaveURL(pattern);
  }
}
