import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', loadComponent: () => import('./features/page').then((module) => module.Page), data: { page: 'dashboard' } },
  { path: 'employees', loadComponent: () => import('./features/page').then((module) => module.Page), data: { page: 'employees' } },
  { path: 'recruitment', loadComponent: () => import('./features/page').then((module) => module.Page), data: { page: 'recruitment' } },
  { path: 'tasks', loadComponent: () => import('./features/page').then((module) => module.Page), data: { page: 'tasks' } },
  { path: 'departments', loadComponent: () => import('./features/page').then((module) => module.Page), data: { page: 'departments' } },
  { path: 'departments/:id', loadComponent: () => import('./features/page').then((module) => module.Page), data: { page: 'departments' } },
  { path: 'knowledge', loadComponent: () => import('./features/page').then((module) => module.Page), data: { page: 'knowledge' } },
  { path: 'reports', loadComponent: () => import('./features/page').then((module) => module.Page), data: { page: 'reports' } },
  { path: 'settings', loadComponent: () => import('./features/page').then((module) => module.Page), data: { page: 'settings' } },
  { path: 'workspace/:id', loadComponent: () => import('./features/page').then((module) => module.Page), data: { page: 'workspace' } },
  { path: '**', redirectTo: 'dashboard' },
];
