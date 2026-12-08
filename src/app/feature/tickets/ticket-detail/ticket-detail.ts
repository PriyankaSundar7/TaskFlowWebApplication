import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpEventType } from '@angular/common/http';
import { TicketService } from '../../../core/service/ticket.service';
import { Ticket, TicketStatus } from '../../../core/models/ticket.model';
import { Comment } from '../../../core/models/comment.model';
import { Attachment } from '../../../core/models/attachment.model';

@Component({
  selector: 'app-ticket-detail',
  imports: [RouterLink, DatePipe, ReactiveFormsModule],
  templateUrl: './ticket-detail.html',
  styleUrl: './ticket-detail.scss',
})
export class TicketDetail implements OnInit {
  private route = inject(ActivatedRoute);
  private ticketService = inject(TicketService);

  ticket = signal<Ticket | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);
  statuses: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'IN_REVIEW', 'RESOLVED', 'CLOSED'];

  comments = signal<Comment[]>([]);
  attachments = signal<Attachment[]>([]);
  newComment = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(2000)] });
  uploadProgress = signal<number | null>(null);
  uploading = signal(false);

  constructor() {
    /** effect(): reload comments/attachments whenever the ticket signal changes */
    effect(() => {
      const t = this.ticket();
      if (t) {
        this.loadComments();
        this.loadAttachments();
      }
    });
  }

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.ticketService.getById(id).subscribe({
      next: (data) => {
        this.ticket.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load ticket');
        this.loading.set(false);
      },
    });
  }

  changeStatus(status: TicketStatus) {
    const t = this.ticket();
    if (!t) return;
    this.ticketService.updateStatus(t.id, status).subscribe({
      next: (updated) => this.ticket.set(updated),
      error: () => this.error.set('Failed to update status'),
    });
  }

  private loadComments() {
    const t = this.ticket();
    if (!t) return;
    this.ticketService.getComments(t.id).subscribe({
      next: (comments) => this.comments.set(comments),
      error: () => {},
    });
  }

  private loadAttachments() {
    const t = this.ticket();
    if (!t) return;
    this.ticketService.getAttachments(t.id).subscribe({
      next: (attachments) => this.attachments.set(attachments),
      error: () => {},
    });
  }

  postComment() {
    const t = this.ticket();
    if (!t || this.newComment.invalid) return;
    this.ticketService.addComment(t.id, { content: this.newComment.value }).subscribe({
      next: (comment) => {
        this.comments.update((list) => [...list, comment]);
        this.newComment.reset('');
      },
      error: () => this.error.set('Failed to post comment'),
    });
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const t = this.ticket();
    if (!file || !t) return;

    this.uploading.set(true);
    this.uploadProgress.set(0);
    this.ticketService.uploadAttachment(t.id, file).subscribe({
      next: (httpEvent) => {
        if (httpEvent.type === HttpEventType.UploadProgress && httpEvent.total) {
          this.uploadProgress.set(Math.round((100 * httpEvent.loaded) / httpEvent.total));
        } else if (httpEvent.type === HttpEventType.Response && httpEvent.body) {
          this.attachments.update((list) => [...list, httpEvent.body!]);
          this.uploading.set(false);
          this.uploadProgress.set(null);
          input.value = '';
        }
      },
      error: () => {
        this.error.set('Failed to upload file');
        this.uploading.set(false);
        this.uploadProgress.set(null);
      },
    });
  }
}
