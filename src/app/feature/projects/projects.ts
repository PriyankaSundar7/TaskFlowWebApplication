import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { ProjectService } from '../../core/service/project.service';
import { DialogService } from '../../core/service/dialog.service';
import { ToastService } from '../../core/service/toast.service';
import { Project } from '../../core/models/project.model';

@Component({
  selector: 'app-projects',
  imports: [RouterLink, FormsModule, DatePipe],
  templateUrl: './projects.html',
  styleUrl: './projects.scss',
})
export class Projects implements OnInit {
  private projectService = inject(ProjectService);
  private dialog = inject(DialogService);
  private toast = inject(ToastService);

  projects = signal<Project[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  searchTerm = '';

  ngOnInit() {
    this.loadProjects();
  }

  loadProjects() {
    this.loading.set(true);
    this.error.set(null);

    this.projectService.getAll().subscribe({
      next: (data) => {
        this.projects.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load projects');
        this.loading.set(false);
      },
    });
  }

  get filteredProjects(): Project[] {
    const term = this.searchTerm.toLowerCase().trim();
    if (!term) return this.projects();
    return this.projects().filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        p.description?.toLowerCase().includes(term)
    );
  }

  deleteProject(project: Project) {
    this.dialog.confirm(`Delete project "${project.name}"?`).subscribe((confirmed) => {
      if (!confirmed) return;
      this.projectService.delete(project.id).subscribe({
        next: () => {
          this.toast.success(`Project "${project.name}" deleted`);
          this.loadProjects();
        },
        error: () => {
          this.toast.error('Failed to delete project');
          this.error.set('Failed to delete project');
        },
      });
    });
  }
}
