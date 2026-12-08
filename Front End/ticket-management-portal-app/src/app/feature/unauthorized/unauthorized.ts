import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-unauthorized',
  imports: [RouterLink],
  template: `
    <div class="unauthorized">
      <h1>403 — Access Denied</h1>
      <p>You don't have permission to view this page.</p>
      <a routerLink="/dashboard">Back to Dashboard</a>
    </div>
  `,
  styles: `
    .unauthorized {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 60vh;
      gap: 1rem;
      text-align: center;
    }
  `,
})
export class Unauthorized {}
