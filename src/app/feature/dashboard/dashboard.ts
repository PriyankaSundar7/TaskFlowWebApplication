import { Component, OnInit, ChangeDetectionStrategy, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { TicketService } from '../../core/service/ticket.service';
import { Ticket, TicketPriority, TicketStatus } from '../../core/models/ticket.model';

interface StatusCount {
  status: TicketStatus;
  count: number;
}

@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {
  private ticketService = inject(TicketService);

  tickets = signal<Ticket[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);

  /** computed(): derived stats — recalculates only when tickets() changes */
  totalTickets = computed(() => this.tickets().length);

  openTickets = computed(() =>
    this.tickets().filter((t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length
  );

  criticalTickets = computed(() =>
    this.tickets().filter((t) => t.priority === 'CRITICAL').length
  );

  resolvedTickets = computed(() =>
    this.tickets().filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED').length
  );

  statusBreakdown = computed<StatusCount[]>(() => {
    const statuses: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'IN_REVIEW', 'RESOLVED', 'CLOSED'];
    return statuses.map((status) => ({
      status,
      count: this.tickets().filter((t) => t.status === status).length,
    }));
  });

  recentTickets = computed(() =>
    [...this.tickets()]
      .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
      .slice(0, 5)
  );

  constructor() {
    /** effect(): side effect reacting to signal changes */
    effect(() => {
      console.debug('[Dashboard] stats updated:', {
        total: this.totalTickets(),
        open: this.openTickets(),
        critical: this.criticalTickets(),
      });
    });
  }

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set(null);
    this.ticketService.search({ page: 0, size: 200 }).subscribe({
      next: (page) => {
        this.tickets.set(page.content);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load dashboard data');
        this.loading.set(false);
      },
    });
  }

  priorityClass(p: TicketPriority): string {
    switch (p) {
      case 'CRITICAL': return 'danger';
      case 'HIGH': return 'warning';
      case 'MEDIUM': return 'info';
      default: return 'neutral';
    }
  }
}
