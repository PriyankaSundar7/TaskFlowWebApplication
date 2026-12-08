import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Project, ProjectRequest } from '../models/project.model';

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/projects`;

  getAll(): Observable<Project[]> {
    return this.http
      .get<Project[] | { content?: Project[]; data?: Project[] }>(this.baseUrl)
      .pipe(
        map((res) => {
          if (Array.isArray(res)) return res;
          if (res && Array.isArray(res.content)) return res.content;
          if (res && Array.isArray(res.data)) return res.data;
          return [];
        })
      );
  }

  getById(id: number): Observable<Project> {
    return this.http.get<Project>(`${this.baseUrl}/${id}`);
  }

  create(project: ProjectRequest): Observable<Project> {
    return this.http.post<Project>(this.baseUrl, project);
  }

  update(id: number, project: ProjectRequest): Observable<Project> {
    return this.http.put<Project>(`${this.baseUrl}/${id}`, project);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
