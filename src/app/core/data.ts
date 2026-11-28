import { Injectable, signal } from '@angular/core';

export interface Employee { id: number; name: string; initials: string; role: string; department: string; model: string; status: 'Available' | 'Working' | 'In review'; task: string; color: string; }
export interface WorkTask { id: number; title: string; detail: string; owner: string; department: string; priority: 'High' | 'Medium' | 'Low'; status: 'In progress' | 'Awaiting approval' | 'Completed' | 'Pending'; due: string; progress: number; }

const employees: Employee[] = [
  { id: 1, name: 'Maya Chen', initials: 'MC', role: 'Chief of Staff', department: 'Management', model: 'Claude Sonnet 4', status: 'Working', task: 'Q4 operating plan', color: 'lilac' },
  { id: 2, name: 'Leo Bennett', initials: 'LB', role: 'Growth Strategist', department: 'Marketing', model: 'GPT-4.1', status: 'Available', task: 'Ready for a new brief', color: 'peach' },
  { id: 3, name: 'Ava Patel', initials: 'AP', role: 'Financial Analyst', department: 'Finance', model: 'Gemini 2.5 Pro', status: 'In review', task: 'Runway forecast · waiting for approval', color: 'mint' },
  { id: 4, name: 'Noah Williams', initials: 'NW', role: 'People Partner', department: 'Human Resources', model: 'Llama 3.3 70B', status: 'Available', task: 'Ready for a new brief', color: 'blue' },
  { id: 5, name: 'Sofia Rivera', initials: 'SR', role: 'Product Designer', department: 'Technology', model: 'Claude Sonnet 4', status: 'Working', task: 'Onboarding experience audit', color: 'rose' },
  { id: 6, name: 'Ethan Kim', initials: 'EK', role: 'Operations Lead', department: 'Operations', model: 'GPT-4.1', status: 'Available', task: 'Ready for a new brief', color: 'yellow' },
  { id: 7, name: 'Iris Okafor', initials: 'IO', role: 'Sales Analyst', department: 'Sales & CRM', model: 'Gemini 2.5 Pro', status: 'Working', task: 'Pipeline health review', color: 'mint' },
];
const tasks: WorkTask[] = [
  { id: 1, title: 'Q4 operating plan', detail: 'Bring department plans together into a focused operating plan for the next quarter.', owner: 'Maya Chen', department: 'Management', priority: 'High', status: 'In progress', due: 'Today', progress: 68 },
  { id: 2, title: 'Runway forecast · November', detail: 'Update the cash runway forecast with current hiring and revenue assumptions.', owner: 'Ava Patel', department: 'Finance', priority: 'High', status: 'Awaiting approval', due: 'Today', progress: 100 },
  { id: 3, title: 'Onboarding experience audit', detail: 'Review the first week journey and identify the most important friction points.', owner: 'Sofia Rivera', department: 'Technology', priority: 'Medium', status: 'In progress', due: 'Nov 29', progress: 42 },
  { id: 4, title: 'Pipeline health review', detail: 'Summarize risks, trends and next actions across the active sales pipeline.', owner: 'Iris Okafor', department: 'Sales & CRM', priority: 'Medium', status: 'In progress', due: 'Nov 30', progress: 76 },
  { id: 5, title: 'Brand voice guidelines', detail: 'Create a practical voice guide for launch communications.', owner: 'Leo Bennett', department: 'Marketing', priority: 'Low', status: 'Completed', due: 'Nov 24', progress: 100 },
];

@Injectable({ providedIn: 'root' })
export class OrganiqData {
  readonly employees = signal<Employee[]>(this.load('organiq-employees', employees));
  readonly tasks = signal<WorkTask[]>(this.load('organiq-tasks', tasks));
  private load<T>(key: string, fallback: T): T { try { const saved = localStorage.getItem(key); return saved ? JSON.parse(saved) as T : fallback; } catch { return fallback; } }
  private save(): void { localStorage.setItem('organiq-employees', JSON.stringify(this.employees())); localStorage.setItem('organiq-tasks', JSON.stringify(this.tasks())); }
  addEmployee(name: string, role: string, department: string, model: string): void { const initials = name.trim().split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase(); this.employees.update((list) => [...list, { id: Date.now(), name, initials, role, department, model, status: 'Available', task: 'Ready for a new brief', color: 'lilac' }]); this.save(); }
  addTask(title: string, owner: string, department: string): void { this.tasks.update((list) => [{ id: Date.now(), title, detail: 'Newly delegated company task.', owner, department, priority: 'Medium', status: 'Pending', due: 'Dec 02', progress: 0 }, ...list]); this.save(); }
  updateTask(id: number, status: WorkTask['status']): void { this.tasks.update((list) => list.map((task) => task.id === id ? { ...task, status, progress: status === 'Completed' ? 100 : task.progress } : task)); this.save(); }
}
