import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <div class="not-found card">
      <h1>404</h1>
      <p class="text-muted">The page you're looking for doesn't exist.</p>
      <a routerLink="/dashboard" class="btn-primary">Back to Dashboard</a>
    </div>
  `,
  styles: [`
    .not-found {
      text-align: center;
      padding: 4rem 2rem;
      max-width: 480px;
      margin: 4rem auto;

      h1 {
        font-size: 4rem;
        margin: 0;
        color: var(--color-primary, #1976d2);
      }
    }
  `],
})
export class NotFound {}
