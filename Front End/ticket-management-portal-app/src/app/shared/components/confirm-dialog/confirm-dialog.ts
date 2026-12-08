import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  template: `
    <div class="overlay" (click)="cancelled.emit()">
      <div class="dialog card" (click)="$event.stopPropagation()">
        <p>{{ message() }}</p>
        <div class="actions">
          <button class="btn-danger" (click)="confirmed.emit()">Confirm</button>
          <button class="btn-secondary" (click)="cancelled.emit()">Cancel</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }
    .dialog {
      min-width: 320px;
      max-width: 420px;
    }
    .actions {
      display: flex;
      gap: 0.75rem;
      justify-content: flex-end;
      margin-top: 1rem;
    }
  `],
})
export class ConfirmDialog {
  message = input.required<string>();
  confirmed = output<void>();
  cancelled = output<void>();
}
