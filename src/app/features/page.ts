import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OrganiqData, Employee, WorkTask } from '../core/data';

@Component({ selector: 'app-page', imports: [FormsModule, RouterLink], templateUrl: './page.html', styleUrl: './page.scss' })
export class Page {
  readonly data = inject(OrganiqData);
  private readonly route = inject(ActivatedRoute);
  get key(): string { return this.route.snapshot.data['page'] as string; }
  readonly search = signal('');
  readonly department = signal('All departments');
  readonly status = signal('All');
  readonly command = signal('');
  readonly plan = signal(false);
  readonly dialog = signal('');
  readonly selectedTask = signal<WorkTask | null>(null);
  readonly selectedEmployee = signal<Employee | null>(null);
  readonly notificationOpen = signal(false);
  readonly profileOpen = signal(false);
  readonly toast = signal('');
  employeeName = ''; employeeRole = ''; employeeDepartment = 'Marketing'; employeeModel = 'Claude Sonnet 4'; taskName = ''; taskOwner = 'Maya Chen'; newMessage = ''; chatMessages = ['Hi, I’m ready to help. Share a brief or open one of your assigned tasks.']; provider = 'Anthropic Claude'; candidateInterview = false; approvalNote = '';
  readonly departments = ['Management', 'Marketing', 'Finance', 'Human Resources', 'Operations', 'Sales & CRM', 'Technology'];
  readonly filteredEmployees = computed(() => this.data.employees().filter((employee) => (this.department() === 'All departments' || employee.department === this.department()) && (this.status() === 'All' || employee.status === this.status()) && `${employee.name} ${employee.role} ${employee.department}`.toLowerCase().includes(this.search().toLowerCase())));
  readonly filteredTasks = computed(() => this.data.tasks().filter((task) => (this.status() === 'All' || task.status === this.status()) && `${task.title} ${task.owner} ${task.department}`.toLowerCase().includes(this.search().toLowerCase())));
  readonly title = computed(() => ({ dashboard: 'Overview', employees: 'AI employees', recruitment: 'Recruitment', tasks: 'Tasks & delegation', departments: 'Departments', knowledge: 'Company knowledge', reports: 'Activity & reports', settings: 'Settings', workspace: 'Employee workspace' }[this.key] ?? 'Overview'));
  get employee(): Employee | undefined { return this.data.employees().find((item) => item.id === Number(this.route.snapshot.paramMap.get('id'))) ?? this.data.employees()[0]; }
  get departmentEmployees(): Employee[] { return this.data.employees().filter((employee) => employee.department === this.key); }
  get departmentTasks(): WorkTask[] { return this.data.tasks().filter((task) => task.department === this.key); }
  private notify(message: string): void { this.toast.set(message); setTimeout(() => this.toast.set(''), 3000); }
  runCommand(): void { if (!this.command().trim()) return; this.plan.set(false); setTimeout(() => this.plan.set(true), 500); }
  addEmployee(): void { if (!this.employeeName.trim() || !this.employeeRole.trim()) return; this.data.addEmployee(this.employeeName.trim(), this.employeeRole.trim(), this.employeeDepartment, this.employeeModel); this.dialog.set(''); this.notify(`${this.employeeName} added to your workforce`); this.employeeName = ''; this.employeeRole = ''; }
  addTask(): void { if (!this.taskName.trim()) return; const owner = this.data.employees().find((employee) => employee.name === this.taskOwner); this.data.addTask(this.taskName.trim(), this.taskOwner, owner?.department ?? 'Management'); this.taskName = ''; this.dialog.set(''); this.notify('Task added to the delegation queue'); }
  changeStatus(task: WorkTask, status: WorkTask['status']): void { this.data.updateTask(task.id, status); this.selectedTask.set({ ...task, status }); this.notify(status === 'Completed' ? 'Task marked complete' : 'Approval decision recorded'); }
  interview(): void { this.candidateInterview = true; this.notify('Candidate interview complete · simulated response'); }
  sendMessage(): void { if (!this.newMessage.trim()) return; const question = this.newMessage.trim(); this.chatMessages.push(question); this.newMessage = ''; setTimeout(() => this.chatMessages.push(`I’ve noted that. I’ll use the ${this.employee?.department} context and share a clear, actionable recommendation with you.`), 450); }
}
