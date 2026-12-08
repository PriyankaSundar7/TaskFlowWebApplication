import { Component } from '@angular/core';

@Component({
  selector: 'app-users',
  template: `
    <div class="users-page">
      <h2>User Management</h2>
      <p>Admin-only user CRUD will live here (Phase 5+).</p>
    </div>
  `,
  styles: `
    .users-page {
      padding: 1.5rem;
    }
  `,
})
export class Users {}
