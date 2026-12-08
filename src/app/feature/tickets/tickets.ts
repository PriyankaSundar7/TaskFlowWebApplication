import { Component, OnInit, ChangeDetectionStrategy, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  of,
  switchMap,
} from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TicketService } from '../../core/service/ticket.service';
import { PagedResponse } from '../../core/models/paged-response.model';
import { Ticket, TicketPriority, TicketStatus } from '../../core/models/ticket.model';

interface GridState {
  page: number;
  size: number;
  sort: string;
  status: TicketStatus | '';
  priority: TicketPriority | '';
  search: string;
}

@Component({
  selector: 'app-tickets',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DatePipe, RouterLink],
  templateUrl: './tickets.html',
  styleUrl: './tickets.scss',
})
export class Tickets implements OnInit {
  private ticketService = inject(TicketService);
  private destroyRef = inject(DestroyRef);

  private stateSubject = new Subject<GridState>();

  searchControl = new FormControl('', { nonNullable: true });
  statusControl = new FormControl<TicketStatus | ''>('', { nonNullable: true });
  priorityControl = new FormControl<TicketPriority | ''>('', { nonNullable: true });

  tickets = signal<PagedResponse<Ticket> | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);

  /** computed(): derived pagination info — recalculates only when tickets() changes */
  pageInfo = computed(() => {
    const page = this.tickets();
    if (!page) return { label: '', canPrev: false, canNext: false };
    return {
      label: `Page ${page.number + 1} of ${Math.max(page.totalPages, 1)} (${page.totalElements} tickets)`,
      canPrev: page.number > 0,
      canNext: page.number < page.totalPages - 1,
    };
  });

  statuses: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'IN_REVIEW', 'RESOLVED', 'CLOSED'];
  priorities: TicketPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

  private state: GridState = {
    page: 0,
    size: 10,
    sort: 'createdAt,desc',
    status: '',
    priority: '',
    search: '',
  };

  ngOnInit() {
    // Debounced search → resets to page 0
    this.searchControl.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.state.search = value;
        this.state.page = 0;
        this.emitState();
      });

    this.statusControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.state.status = value;
        this.state.page = 0;
        this.emitState();
      });

    this.priorityControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.state.priority = value;
        this.state.page = 0;
        this.emitState();
      });

    this.stateSubject
      .pipe(
        switchMap((state) => {
          this.loading.set(true);
          this.error.set(null);
          return this.ticketService.search(state).pipe(
            catchError(() => {
              this.error.set('Failed to load tickets');
              return of({
                content: [],
                totalElements: 0,
                totalPages: 0,
                number: 0,
                size: state.size,
              } as PagedResponse<Ticket>);
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((result) => {
        this.tickets.set(result);
        this.loading.set(false);
      });

    this.emitState();
  }

  private emitState() {
    this.stateSubject.next(this.state);
  }

  goToPage(page: number) {
    this.state.page = page;
    this.emitState();
  }

  changeSort(field: string) {
    const [currentField, direction] = this.state.sort.split(',');
    if (currentField === field) {
      this.state.sort = `${field},${direction === 'asc' ? 'desc' : 'asc'}`;
    } else {
      this.state.sort = `${field},asc`;
    }
    this.state.page = 0;
    this.emitState();
  }

  sortIndicator(field: string): string {
    const [f, dir] = this.state.sort.split(',');
    if (f !== field) return '';
    return dir === 'asc' ? ' ▲' : ' ▼';
  }

  get currentPage(): number {
    return this.state.page;
  }
}
