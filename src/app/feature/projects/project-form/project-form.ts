import { Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { ProjectService } from '../../../core/service/project.service';
import { ProjectStatus } from '../../../core/models/project.model';
import { CanComponentDeactivate } from '../../../core/guards/unsaved-changes.guard';

@Component({
  selector: 'app-project-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './project-form.html',
  styleUrl: './project-form.scss',
})
export class ProjectForm implements OnInit, CanComponentDeactivate {
  private fb = inject(NonNullableFormBuilder);
  private projectService = inject(ProjectService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  loading = signal(false);
  error = signal<string | null>(null);
  isEdit = false;
  projectId: number | null = null;

  statuses: ProjectStatus[] = ['ACTIVE', 'ARCHIVED', 'COMPLETED'];

  projectForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    description: ['', [Validators.maxLength(500)]],
    status: ['ACTIVE' as ProjectStatus, Validators.required],
  });

  get name() {
    return this.projectForm.controls.name;
  }

  get description() {
    return this.projectForm.controls.description;
  }

  get status() {
    return this.projectForm.controls.status;
  }

  ngOnInit() {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.isEdit = true;
      this.projectId = Number(idParam);
      this.loadProject(this.projectId);
    }
  }

  private loadProject(id: number) {
    this.loading.set(true);
    this.projectService.getById(id).subscribe({
      next: (project) => {
        this.projectForm.patchValue({
          name: project.name,
          description: project.description,
          status: project.status,
        });
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load project');
        this.loading.set(false);
      },
    });
  }

  canDeactivate(): boolean {
    if (this.projectForm.dirty && !this.loading()) {
      return confirm('You have unsaved changes. Leave anyway?');
    }
    return true;
  }

  submit() {
    if (this.projectForm.invalid) {
      this.projectForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    const payload = this.projectForm.getRawValue();

    const request$ = this.isEdit && this.projectId !== null
      ? this.projectService.update(this.projectId, payload)
      : this.projectService.create(payload);

    request$.subscribe({
      next: () => this.router.navigate(['/projects']),
      error: (err) => {
        this.error.set(err?.error?.message || 'Failed to save project');
        this.loading.set(false);
      },
    });
  }
}
