import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { ProjectService } from '../../../core/service/project.service';
import { TicketService } from '../../../core/service/ticket.service';
import { Project } from '../../../core/models/project.model';
import { Ticket } from '../../../core/models/ticket.model';

type Tab = 'overview' | 'tickets' | 'members';

@Component({
  selector: 'app-project-detail',
  imports: [RouterLink, DatePipe],
  templateUrl: './project-detail.html',
  styleUrl: './project-detail.scss',
})
export class ProjectDetail implements OnInit {
  private route = inject(ActivatedRoute);
  private projectService = inject(ProjectService);
  private ticketService = inject(TicketService);

  project = signal<Project | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);
  activeTab = signal<Tab>('overview');
  tickets = signal<Ticket[]>([]);
  ticketsLoading = signal(false);
  ticketsLoaded = signal(false);

  constructor() {
    /** effect(): lazy-load project tickets when the Tickets tab is activated */
    effect(() => {
      const p = this.project();
      if (this.activeTab() === 'tickets' && p && !this.ticketsLoaded()) {
        this.loadTickets(p.id);
      }
    });
  }

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.projectService.getById(id).subscribe({
      next: (data) => {
        this.project.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load project');
        this.loading.set(false);
      },
    });
  }

  setTab(tab: Tab) {
    this.activeTab.set(tab);
  }

  private loadTickets(projectId: number) {
    this.ticketsLoading.set(true);
    this.ticketService.search({ page: 0, size: 100, projectId }).subscribe({
      next: (page) => {
        this.tickets.set(page.content);
        this.ticketsLoading.set(false);
        this.ticketsLoaded.set(true);
      },
      error: () => this.ticketsLoading.set(false),
    });
  }
}
