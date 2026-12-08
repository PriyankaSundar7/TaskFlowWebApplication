import { Component, OnInit, ViewContainerRef, inject, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { AsyncPipe } from '@angular/common';
import { AuthService } from '../core/service/auth';
import { ThemeService } from '../core/service/theme.service';
import { ToastService } from '../core/service/toast.service';
import { LoadingService } from '../core/service/loading.service';
import { DialogService } from '../core/service/dialog.service';
import { ThemeToggle } from '../shared/components/theme-toggle/theme-toggle';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AsyncPipe, ThemeToggle],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss',
})
export class MainLayout implements OnInit {
  private authService = inject(AuthService);
  private themeService = inject(ThemeService);
  private toastService = inject(ToastService);
  private loadingService = inject(LoadingService);
  private dialogService = inject(DialogService);
  private vcr = inject(ViewContainerRef);

  user$ = this.authService.user$;
  isAdmin$ = this.authService.isAdmin$;
  darkMode = this.themeService.darkMode;
  toasts = this.toastService.toasts;
  loading = this.loadingService.active;

  ngOnInit() {
    // Mount point for dynamically created dialogs (ViewContainerRef.createComponent)
    this.dialogService.registerHost(this.vcr);
    // Keep ThemeService in sync with the toggle's model()
    this.themeService.darkMode.set(this.darkMode());
  }

  logout() {
    this.authService.logout();
  }

  dismissToast(id: number) {
    this.toastService.dismiss(id);
  }
}
