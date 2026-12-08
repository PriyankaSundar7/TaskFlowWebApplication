import { Component, OnInit, inject, signal } from '@angular/core';
import {
  FormArray,
  FormsModule,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TicketService } from '../../../core/service/ticket.service';
import { ProjectService } from '../../../core/service/project.service';
import { Project } from '../../../core/models/project.model';
import { ChecklistItem, TicketPriority, TicketStatus } from '../../../core/models/ticket.model';
import { CanComponentDeactivate } from '../../../core/guards/unsaved-changes.guard';
import { TagPicker } from '../../../shared/components/tag-picker/tag-picker';
import {
  criticalNeedsDescription,
  noConsecutiveSpaces,
  uniqueValueValidator,
} from '../../../core/validators/custom-validators';

@Component({
  selector: 'app-ticket-form',
  imports: [ReactiveFormsModule, FormsModule, RouterLink, TagPicker],
  templateUrl: './ticket-form.html',
  styleUrl: './ticket-form.scss',
})
export class TicketForm implements OnInit, CanComponentDeactivate {
  private fb = inject(NonNullableFormBuilder);
  private ticketService = inject(TicketService);
  private projectService = inject(ProjectService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  loading = signal(false);
  error = signal<string | null>(null);
  isEdit = false;
  ticketId: number | null = null;
  projects = signal<Project[]>([]);

  statuses: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'IN_REVIEW', 'RESOLVED', 'CLOSED'];
  priorities: TicketPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

  ticketForm = this.fb.group(
    {
      title: [
        '',
        [Validators.required, Validators.minLength(3), Validators.maxLength(200), noConsecutiveSpaces],
        [uniqueValueValidator((title) => this.ticketService.checkTitleExists(title, this.ticketId ?? undefined))],
      ],
      description: ['', [Validators.maxLength(5000), noConsecutiveSpaces]],
      status: this.fb.control<TicketStatus>('OPEN', Validators.required),
      priority: this.fb.control<TicketPriority>('MEDIUM', Validators.required),
      projectId: this.fb.control<number | null>(null, { validators: Validators.required }),
      tags: this.fb.control<string[]>([]),
      checklist: this.fb.array([]),
    },
    { validators: criticalNeedsDescription }
  );

  get checklist(): FormArray {
    return this.ticketForm.get('checklist') as FormArray;
  }

  addChecklistItem(item?: ChecklistItem) {
    const group = this.fb.group({
      text: [item?.text ?? '', Validators.required],
      done: [item?.done ?? false],
    });
    this.checklist.push(group);
  }

  removeChecklistItem(index: number) {
    this.checklist.removeAt(index);
  }

  ngOnInit() {
    this.projectService.getAll().subscribe({
      next: (data) => this.projects.set(data),
      error: () => this.error.set('Failed to load projects'),
    });

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit = true;
      this.ticketId = Number(id);
      this.loading.set(true);
      this.ticketService.getById(this.ticketId).subscribe({
        next: (ticket) => {
          this.ticketForm.patchValue({
            title: ticket.title,
            description: ticket.description,
            status: ticket.status,
            priority: ticket.priority,
            projectId: ticket.projectId,
            tags: ticket.tags ?? [],
          });
          const items = ticket.checklistItems ?? ticket.checklist ?? [];
          items.forEach((item) => this.addChecklistItem(item));
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Failed to load ticket');
          this.loading.set(false);
        },
      });
    }
  }

  canDeactivate(): boolean {
    if (this.ticketForm.dirty && !this.loading()) {
      return confirm('You have unsaved changes. Leave anyway?');
    }
    return true;
  }

  submit() {
    if (this.ticketForm.invalid) {
      this.ticketForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    const raw = this.ticketForm.getRawValue();
    const payload = {
      title: raw.title,
      description: raw.description,
      status: raw.status,
      priority: raw.priority,
      projectId: raw.projectId as number,
      tags: raw.tags,
      checklistItems: (raw.checklist as ChecklistItem[]).filter((item) => item.text.trim().length > 0),
    };

    const request = this.isEdit && this.ticketId
      ? this.ticketService.update(this.ticketId, payload)
      : this.ticketService.create(payload);

    request.subscribe({
      next: (ticket) => this.router.navigate(['/tickets', ticket.id]),
      error: () => {
        this.error.set('Failed to save ticket');
        this.loading.set(false);
      },
    });
  }
}
