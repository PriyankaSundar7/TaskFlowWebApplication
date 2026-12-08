import { Injectable, signal } from '@angular/core';

const THEME_KEY = 'theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly darkMode = signal(this.loadInitial());

  constructor() {
    this.apply(this.darkMode());
  }

  toggle() {
    this.darkMode.update((v) => !v);
    this.apply(this.darkMode());
  }

  private apply(dark: boolean) {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
  }

  private loadInitial(): boolean {
    return localStorage.getItem(THEME_KEY) === 'dark';
  }
}
