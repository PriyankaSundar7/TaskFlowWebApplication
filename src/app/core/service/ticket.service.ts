import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpEvent, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Attachment } from '../models/attachment.model';
import { Comment, CommentRequest } from '../models/comment.model';
import { PagedResponse } from '../models/paged-response.model';
import { Ticket, TicketQueryParams, TicketRequest } from '../models/ticket.model';

@Injectable({ providedIn: 'root' })
export class TicketService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/tickets`;

  search(params: TicketQueryParams): Observable<PagedResponse<Ticket>> {
    let httpParams = new HttpParams()
      .set('page', params.page ?? 0)
      .set('size', params.size ?? 10);

    if (params.sort) httpParams = httpParams.set('sort', params.sort);
    if (params.status) httpParams = httpParams.set('status', params.status);
    if (params.priority) httpParams = httpParams.set('priority', params.priority);
    if (params.search) httpParams = httpParams.set('search', params.search);
    if (params.projectId) httpParams = httpParams.set('projectId', params.projectId);

    return this.http
      .get<PagedResponse<Ticket> | Ticket[] | Ticket>(this.baseUrl, { params: httpParams })
      .pipe(
        map((res) => {
          if (Array.isArray(res)) {
            return {
              content: res,
              totalElements: res.length,
              totalPages: 1,
              number: 0,
              size: res.length,
            } as PagedResponse<Ticket>;
          }
          // Single ticket object returned instead of a page
          if (res && typeof res === 'object' && 'id' in res && !('content' in res)) {
            return {
              content: [res as Ticket],
              totalElements: 1,
              totalPages: 1,
              number: 0,
              size: 1,
            } as PagedResponse<Ticket>;
          }
          return res as PagedResponse<Ticket>;
        })
      );
  }

  getById(id: number): Observable<Ticket> {
    return this.http.get<Ticket>(`${this.baseUrl}/${id}`);
  }

  create(ticket: TicketRequest): Observable<Ticket> {
    return this.http.post<Ticket>(this.baseUrl, ticket);
  }

  update(id: number, ticket: TicketRequest): Observable<Ticket> {
    return this.http.put<Ticket>(`${this.baseUrl}/${id}`, ticket);
  }

  updateStatus(id: number, status: string): Observable<Ticket> {
    return this.http.patch<Ticket>(`${this.baseUrl}/${id}/status`, { status });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  checkTitleExists(title: string, excludeId?: number): Observable<boolean> {
    let params = new HttpParams().set('title', title);
    if (excludeId) params = params.set('excludeId', excludeId);
    return this.http.get<boolean>(`${this.baseUrl}/check-title`, { params });
  }

  getComments(ticketId: number): Observable<Comment[]> {
    return this.http.get<Comment[]>(`${this.baseUrl}/${ticketId}/comments`);
  }

  addComment(ticketId: number, comment: CommentRequest): Observable<Comment> {
    return this.http.post<Comment>(`${this.baseUrl}/${ticketId}/comments`, comment);
  }

  getAttachments(ticketId: number): Observable<Attachment[]> {
    return this.http.get<Attachment[]>(`${this.baseUrl}/${ticketId}/attachments`);
  }

  uploadAttachment(ticketId: number, file: File): Observable<HttpEvent<Attachment>> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<Attachment>(`${this.baseUrl}/${ticketId}/attachments`, formData, {
      reportProgress: true,
      observe: 'events',
    });
  }
}
