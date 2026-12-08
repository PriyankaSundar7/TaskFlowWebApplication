import { Component, OnInit, ChangeDetectionStrategy, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TicketService } from '../../../core/service/ticket.service';
import { Ticket, TicketStatus } from '../../../core/models/ticket.model';
import { TicketCard } from '../../../shared/components/ticket-card/ticket-card';
import { ToastService } from '../../../core/service/toast.service';

interface Column {
  status: TicketStatus;
  label: string;
}

@Component({
  selector: 'app-kanban',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TicketCard],
  templateUrl: './kanban.html',
  styleUrl: './kanban.scss',
})
export class Kanban implements OnInit {
  private ticketService = inject(TicketService);
  private toast = inject(ToastService);

  tickets = signal<Ticket[]>([]);
  loading = signal(true);
  dragOverColumn = signal<TicketStatus | null>(null);

  columns: Column[] = [
    { status: 'OPEN', label: 'Open' },
    { status: 'IN_PROGRESS', label: 'In Progress' },
    { status: 'IN_REVIEW', label: 'In Review' },
    { status: 'RESOLVED', label: 'Resolved' },
    { status: 'CLOSED', label: 'Closed' },
  ];

  /** computed(): tickets grouped per status — derived, never stale */
  columnsWithTickets = computed(() =>
    this.columns.map((col) => ({
      ...col,
      tickets: this.tickets().filter((t) => t.status === col.status),
    }))
  );

  totalTickets = computed(() => this.tickets().length);

  ngOnInit() {
    this.ticketService.search({ page: 0, size: 200 }).subscribe({
      next: (page) => {
        this.tickets.set(page.content);
        this.loading.set(false);
      },
      error: () => {
        this.toast.error('Failed to load tickets');
        this.loading.set(false);
      },
    });
  }

  onDragOver(event: DragEvent, status: TicketStatus) {
    event.preventDefault();
    this.dragOverColumn.set(status);
  }

  onDragLeave() {
    this.dragOverColumn.set(null);
  }

  onDrop(event: DragEvent, status: TicketStatus) {
    event.preventDefault();
    this.dragOverColumn.set(null);
    const id = Number(event.dataTransfer?.getData('text/plain'));
    const ticket = this.tickets().find((t) => t.id === id);
    if (!ticket || ticket.status === status) return;

    // Optimistic update
    this.tickets.update((list) =>
      list.map((t) => (t.id === id ? { ...t, status } : t))
    );

    this.ticketService.updateStatus(id, status).subscribe({
      next: (updated) => {
        this.tickets.update((list) => list.map((t) => (t.id === id ? updated : t)));
        this.toast.success(`"${updated.title}" → ${status}`);
      },
      error: () => {
        // Revert on failure
        this.tickets.update((list) =>
          list.map((t) => (t.id === id ? { ...t, status: ticket.status } : t))
        );
        this.toast.error('Failed to update status');
      },
    });
  }
}
