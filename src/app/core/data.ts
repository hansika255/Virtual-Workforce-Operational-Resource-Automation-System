import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { ApiService, ApprovalDto, ApprovalStatus, EmployeeDto, EmployeeStatus, EmployeeWrite, TaskDto, TaskStatus, TaskWrite } from './api.service';

export interface Employee {
  id: number; name: string; initials: string; role: string; department: string; provider: string;
  model: string; personality: string; status: EmployeeStatus; task: string; color: string;
}
export interface WorkTask {
  id: number; title: string; detail: string; owner: string; assignedEmployeeId: number | null;
  department: string; priority: 'High' | 'Medium' | 'Low'; status: TaskStatus;
  due: string; progress: number; createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class VyoraData {
  private readonly api = inject(ApiService);
  readonly employees = signal<Employee[]>([]);
  readonly tasks = signal<WorkTask[]>([]);
  readonly approvals = signal<ApprovalDto[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  constructor() { void this.refresh(); }

  async refresh(): Promise<void> {
    this.loading.set(true);
    const [employees, tasks, approvals] = await Promise.allSettled([
      firstValueFrom(this.api.getEmployees()),
      firstValueFrom(this.api.getTasks()),
      firstValueFrom(this.api.getApprovals()),
    ]);
    if (employees.status === 'fulfilled') this.employees.set(employees.value.map((employee) => this.mapEmployee(employee)));
    if (tasks.status === 'fulfilled') this.tasks.set(tasks.value.map((task) => this.mapTask(task)));
    if (approvals.status === 'fulfilled') this.approvals.set(approvals.value);
    this.syncEmployeeTaskLabels();
    const failed = [employees, tasks, approvals].some((result) => result.status === 'rejected');
    this.error.set(failed ? 'Some company data could not be loaded. Check that the API is running at http://localhost:8000 and try again.' : '');
    this.loading.set(false);
  }

  async addEmployee(name: string, role: string, department: string, model: string, provider = '', personality = ''): Promise<Employee> {
    const dto = await this.request(this.api.createEmployee({ name, role, department, model, provider: provider || null, personality: personality || null }));
    const employee = this.mapEmployee(dto);
    this.employees.update((list) => [...list, employee]);
    return employee;
  }

  async updateEmployee(id: number, changes: EmployeeWrite): Promise<Employee> {
    const dto = await this.request(this.api.updateEmployee(id, changes));
    const employee = this.mapEmployee(dto);
    this.employees.update((list) => list.map((item) => item.id === id ? employee : item));
    this.syncEmployeeTaskLabels();
    return this.employees().find((item) => item.id === id) ?? employee;
  }

  async deleteEmployee(id: number): Promise<void> {
    await this.request(this.api.deleteEmployee(id));
    this.employees.update((list) => list.filter((employee) => employee.id !== id));
    this.tasks.update((list) => list.map((task) => task.assignedEmployeeId === id
      ? { ...task, owner: 'Unassigned', assignedEmployeeId: null }
      : task));
  }

  async addTask(title: string, ownerName: string, department: string, description = 'Newly delegated company task.', assignedEmployeeId?: number): Promise<WorkTask> {
    const owner = assignedEmployeeId === undefined
      ? this.employees().find((employee) => employee.name === ownerName)
      : this.employees().find((employee) => employee.id === assignedEmployeeId);
    const write: TaskWrite = {
      title,
      description,
      assigned_employee_id: owner?.id ?? null,
      department: owner?.department ?? department,
      priority: 'Medium',
      status: 'Pending',
      progress: 0,
    };
    const dto = await this.request(this.api.createTask(write));
    const task = this.mapTask(dto);
    this.tasks.update((list) => [task, ...list]);
    this.syncEmployeeTaskLabels();
    return task;
  }

  async updateTask(id: number, status: TaskStatus): Promise<WorkTask> {
    const existing = this.tasks().find((task) => task.id === id);
    const dto = await this.request(this.api.updateTask(id, {
      status,
      ...(status === 'Completed' ? { progress: 100 } : {}),
    }));
    const task = this.mapTask(dto);
    this.tasks.update((list) => list.map((item) => item.id === id ? task : item));
    this.syncEmployeeTaskLabels();
    if (!existing) await this.refreshApprovals();
    return task;
  }

  async updateTaskWork(id: number, description: string, status: TaskStatus, progress: number): Promise<WorkTask> {
    const dto = await this.request(this.api.updateTask(id, { description, status, progress }));
    const task = this.mapTask(dto);
    this.tasks.update((list) => list.map((item) => item.id === id ? task : item));
    this.syncEmployeeTaskLabels();
    return task;
  }

  async deleteTask(id: number): Promise<void> {
    await this.request(this.api.deleteTask(id));
    this.tasks.update((list) => list.filter((task) => task.id !== id));
    this.approvals.update((list) => list.map((approval) => approval.related_task_id === id
      ? { ...approval, related_task_id: null }
      : approval));
    this.syncEmployeeTaskLabels();
  }

  async requestTaskApproval(task: WorkTask): Promise<ApprovalDto> {
    const employeeId = task.assignedEmployeeId;
    if (employeeId === null) throw this.setError('Assign this task to an employee before requesting approval.');
    const approval = await this.request(this.api.createApproval({
      title: task.title,
      description: task.detail,
      requested_by_id: employeeId,
      related_task_id: task.id,
    }));
    this.approvals.update((list) => [...list, approval]);
    try {
      await this.updateTask(task.id, 'Awaiting approval');
    } catch (error) {
      await this.refreshApprovals();
      this.error.set(this.errorMessage(error));
      throw error;
    }
    return approval;
  }

  async decideTaskApproval(task: WorkTask, status: Exclude<ApprovalStatus, 'Pending'>, comment?: string): Promise<void> {
    let approval = this.approvals().find((item) => item.related_task_id === task.id && item.status === 'Pending');
    if (!approval) {
      if (task.assignedEmployeeId === null) throw this.setError('This task has no assigned employee to submit for approval.');
      approval = await this.request(this.api.createApproval({
        title: task.title,
        description: task.detail,
        requested_by_id: task.assignedEmployeeId,
        related_task_id: task.id,
      }));
      this.approvals.update((list) => [...list, approval as ApprovalDto]);
    }
    const decided = await this.request(this.api.updateApproval(approval.id, { status, ceo_comment: comment || null }));
    this.approvals.update((list) => list.map((item) => item.id === decided.id ? decided : item));
    try {
      await this.updateTask(task.id, status === 'Approved' ? 'Completed' : 'In progress');
    } catch (error) {
      await this.refreshApprovals();
      this.error.set(this.errorMessage(error));
      throw error;
    }
  }

  private async refreshApprovals(): Promise<void> {
    const result = await this.request(this.api.getApprovals());
    this.approvals.set(result);
  }

  private async request<T>(observable: Observable<T>): Promise<T> {
    this.error.set('');
    try {
      return await firstValueFrom(observable);
    } catch (error) {
      this.error.set(this.errorMessage(error));
      throw error;
    }
  }

  private setError(message: string): Error { this.error.set(message); return new Error(message); }

  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) return 'Cannot reach the VYORA API at http://localhost:8000. Start the FastAPI server and try again.';
      const detail = error.error && typeof error.error === 'object' ? error.error.detail : null;
      return typeof detail === 'string' ? detail : `The API request failed (${error.status}). Please try again.`;
    }
    return 'The API request failed. Please try again.';
  }

  private mapEmployee(dto: EmployeeDto): Employee {
    const initials = dto.name.trim().split(/\s+/).map((part) => part[0] ?? '').join('').slice(0, 2).toUpperCase();
    const colors: Record<string, string> = {
      Management: 'lilac', Marketing: 'peach', Finance: 'mint',
      'Human Resources': 'blue', Technology: 'rose', Operations: 'yellow', 'Sales & CRM': 'mint',
    };
    return {
      id: dto.id, name: dto.name, initials, role: dto.role, department: dto.department,
      provider: dto.provider ?? '', model: dto.model ?? '', personality: dto.personality ?? '',
      status: dto.status, task: 'Ready for a new brief', color: colors[dto.department] ?? 'lilac',
    };
  }

  private mapTask(dto: TaskDto): WorkTask {
    const owner = this.employees().find((employee) => employee.id === dto.assigned_employee_id);
    return {
      id: dto.id, title: dto.title, detail: dto.description ?? '',
      owner: owner?.name ?? 'Unassigned', assignedEmployeeId: dto.assigned_employee_id,
      department: dto.department, priority: dto.priority, status: dto.status,
      due: dto.due_date ?? 'No due date', progress: dto.progress, createdAt: dto.created_at,
    };
  }

  private syncEmployeeTaskLabels(): void {
    this.employees.update((employees) => employees.map((employee) => {
      const task = this.tasks().find((item) => item.assignedEmployeeId === employee.id && item.status !== 'Completed');
      return { ...employee, task: task?.title ?? 'Ready for a new brief' };
    }));
  }
}
