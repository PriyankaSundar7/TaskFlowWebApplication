import { Routes } from '@angular/router';
import { AuthLayout } from './auth-layout/auth-layout';
import {Login} from './feature/auth/login/login';
import { Register } from './feature/auth/register/register';
import { MainLayout } from './main-layout/main-layout';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { roleGuard } from './core/guards/role.guard';
import { unsavedChangesGuard } from './core/guards/unsaved-changes.guard';

export const routes: Routes = [
    { path: '', redirectTo: 'login', pathMatch: 'full' },
    {path:'', component:AuthLayout, 
        children:[
          {path:'login', component: Login, canActivate: [guestGuard]},
          {path:'register', component: Register, canActivate: [guestGuard]}
        ]
    },
    {
    path: '',
    component: MainLayout,
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./feature/dashboard/dashboard').then(m => m.Dashboard)
      },
      {
        path: 'projects',
        loadComponent: () =>
          import('./feature/projects/projects').then(m => m.Projects)
      },
      {
        path: 'projects/new',
        loadComponent: () =>
          import('./feature/projects/project-form/project-form').then(m => m.ProjectForm),
        canDeactivate: [unsavedChangesGuard]
      },
      {
        path: 'projects/:id',
        loadComponent: () =>
          import('./feature/projects/project-detail/project-detail').then(m => m.ProjectDetail)
      },
      {
        path: 'projects/:id/edit',
        loadComponent: () =>
          import('./feature/projects/project-form/project-form').then(m => m.ProjectForm),
        canDeactivate: [unsavedChangesGuard]
      },
      {
        path: 'tickets',
        loadComponent: () =>
          import('./feature/tickets/tickets').then(m => m.Tickets)
      },
      {
        path: 'kanban',
        loadComponent: () =>
          import('./feature/tickets/kanban/kanban').then(m => m.Kanban)
      },
      {
        path: 'tickets/new',
        loadComponent: () =>
          import('./feature/tickets/ticket-form/ticket-form').then(m => m.TicketForm),
        canDeactivate: [unsavedChangesGuard]
      },
      {
        path: 'tickets/:id',
        loadComponent: () =>
          import('./feature/tickets/ticket-detail/ticket-detail').then(m => m.TicketDetail)
      },
      {
        path: 'tickets/:id/edit',
        loadComponent: () =>
          import('./feature/tickets/ticket-form/ticket-form').then(m => m.TicketForm),
        canDeactivate: [unsavedChangesGuard]
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./feature/users/users').then(m => m.Users),
        canActivate: [roleGuard('ADMIN')]
      },
      {
        path: 'unauthorized',
        loadComponent: () =>
          import('./feature/unauthorized/unauthorized').then(m => m.Unauthorized)
      },
      {
        path: '**',
        loadComponent: () =>
          import('./feature/not-found/not-found').then(m => m.NotFound)
      }
    ]
  },
    { path: '**', redirectTo: 'login' }
];
