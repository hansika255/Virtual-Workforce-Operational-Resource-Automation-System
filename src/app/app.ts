import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({ selector: 'app-root', imports: [RouterOutlet, RouterLink, RouterLinkActive], templateUrl: './app.html', styleUrl: './app.scss' })
export class App {
  readonly mobileOpen = signal(false);
  readonly notificationOpen = signal(false);
  readonly profileOpen = signal(false);
  readonly navigation = [
    { label: 'Overview', path: '/dashboard', icon: '⌂' },
    { label: 'AI employees', path: '/employees', icon: '♙' },
    { label: 'Recruitment', path: '/recruitment', icon: '＋' },
    { label: 'Tasks & delegation', path: '/tasks', icon: '☷' },
    { label: 'Departments', path: '/departments', icon: '⌘' },
    { label: 'Company knowledge', path: '/knowledge', icon: '▤' },
    { label: 'Activity & reports', path: '/reports', icon: '◷' },
  ];
}
