import { Component, model } from '@angular/core';

@Component({
  selector: 'app-theme-toggle',
  template: `
    <button type="button" class="theme-toggle" (click)="darkMode.set(!darkMode())">
      {{ darkMode() ? '☀️ Light' : '🌙 Dark' }}
    </button>
  `,
  styles: [`
    .theme-toggle {
      padding: 0.35rem 0.75rem;
      background: transparent;
      color: inherit;
      border: 1px solid currentColor;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.85rem;
    }
  `],
})
export class ThemeToggle {
  /** model() = two-way bindable signal input: parent uses [(darkMode)] */
  darkMode = model(false);
}
