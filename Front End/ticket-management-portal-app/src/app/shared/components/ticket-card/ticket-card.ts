import { Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Ticket, TicketStatus } from '../../../core/models/ticket.model';

@Component({
  selector: 'app-ticket-card',
  imports: [DatePipe, RouterLink],
  template: `
    <div
      class="ticket-card"
      draggable="true"
      (dragstart)="onDragStart($event)"
    >
      <a [routerLink]="['/tickets', ticket().id]" class="title">{{ ticket().title }}</a>
      <div class="meta">
        <span class="badge" [class]="'badge badge-' + priorityClass()">{{ ticket().priority }}</span>
        <small class="text-muted">{{ ticket().createdAt | date: 'mediumDate' }}</small>
      </div>
      @if (ticket().assigneeName) {
        <small class="assignee">👤 {{ ticket().assigneeName }}</small>
      }
    </div>
  `,
  styles: [`
    .ticket-card {
      background: var(--color-surface, #fff);
      border: 1px solid var(--color-border-light, #e8eaed);
      border-radius: 6px;
      padding: 0.6rem 0.75rem;
      margin-bottom: 0.5rem;
      cursor: grab;
      box-shadow: var(--shadow-sm, 0 1px 2px rgba(0,0,0,0.06));
    }
    .ticket-card:active { cursor: grabbing; }
    .title { font-weight: 600; display: block; margin-bottom: 0.35rem; }
    .meta { display: flex; justify-content: space-between; align-items: center; }
    .assignee { display: block; margin-top: 0.35rem; color: var(--color-text-secondary, #59636e); }
  `],
})
export class TicketCard {
  ticket = input.required<Ticket>();
  /** emitted when card is dragged — parent decides what to do */
  dragged = output<Ticket>();

  priorityClass(): string {
    switch (this.ticket().priority) {
      case 'CRITICAL': return 'danger';
      case 'HIGH': return 'warning';
      case 'MEDIUM': return 'info';
      default: return 'neutral';
    }
  }

  onDragStart(event: DragEvent) {
    event.dataTransfer?.setData('text/plain', String(this.ticket().id));
    this.dragged.emit(this.ticket());
  }
}
