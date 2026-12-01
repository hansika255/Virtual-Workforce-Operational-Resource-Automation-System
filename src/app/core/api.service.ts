import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export type EmployeeStatus = 'Available' | 'Working' | 'In review';
export type TaskPriority = 'Low' | 'Medium' | 'High';
export type TaskStatus = 'Pending' | 'In progress' | 'Awaiting approval' | 'Completed';
export type ApprovalStatus = 'Pending' | 'Approved' | 'Rejected';

export interface EmployeeDto {
  id: number; name: string; role: string; department: string; provider: string | null;
  model: string | null; personality: string | null; status: EmployeeStatus; created_at: string;
}
export interface EmployeeWrite {
  name?: string; role?: string; department?: string; provider?: string | null;
  model?: string | null; personality?: string | null; status?: EmployeeStatus;
}
export interface TaskDto {
  id: number; title: string; description: string | null; assigned_employee_id: number | null;
  department: string; priority: TaskPriority; status: TaskStatus; due_date: string | null;
  progress: number; created_at: string; updated_at: string;
}
export interface TaskWrite {
  title?: string; description?: string | null; assigned_employee_id?: number | null;
  department?: string; priority?: TaskPriority; status?: TaskStatus; due_date?: string | null;
  progress?: number;
}
export interface TaskFilters { employeeId?: number; department?: string; status?: TaskStatus; }
export interface ApprovalDto {
  id: number; title: string; description: string | null; requested_by_id: number | null;
  related_task_id: number | null; status: ApprovalStatus; ceo_comment: string | null;
  created_at: string; updated_at: string;
}
export interface ApprovalCreate {
  title: string; description?: string | null; requested_by_id: number; related_task_id?: number | null;
}
export interface ApprovalUpdate { status: Exclude<ApprovalStatus, 'Pending'>; ceo_comment?: string | null; }
export interface AiChatRequest { provider: string; model: string; prompt: string; system?: string; history?: { role: 'user' | 'assistant'; content: string }[]; }

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8000/api';

  chat(data: AiChatRequest): Observable<{ text: string }> { return this.http.post<{ text: string }>(`${this.baseUrl}/ai/chat`, data); }
  getAiProviders(): Observable<Record<string, boolean>> { return this.http.get<Record<string, boolean>>(`${this.baseUrl}/ai/providers`); }

  getEmployees(): Observable<EmployeeDto[]> { return this.http.get<EmployeeDto[]>(`${this.baseUrl}/employees`); }
  getEmployee(id: number): Observable<EmployeeDto> { return this.http.get<EmployeeDto>(`${this.baseUrl}/employees/${id}`); }
  createEmployee(data: EmployeeWrite): Observable<EmployeeDto> { return this.http.post<EmployeeDto>(`${this.baseUrl}/employees`, data); }
  updateEmployee(id: number, data: EmployeeWrite): Observable<EmployeeDto> { return this.http.patch<EmployeeDto>(`${this.baseUrl}/employees/${id}`, data); }
  deleteEmployee(id: number): Observable<void> { return this.http.delete<void>(`${this.baseUrl}/employees/${id}`); }

  getTasks(filters: TaskFilters = {}): Observable<TaskDto[]> {
    let params = new HttpParams();
    if (filters.employeeId !== undefined) params = params.set('employee_id', filters.employeeId);
    if (filters.department) params = params.set('department', filters.department);
    if (filters.status) params = params.set('status', filters.status);
    return this.http.get<TaskDto[]>(`${this.baseUrl}/tasks`, { params });
  }
  getTask(id: number): Observable<TaskDto> { return this.http.get<TaskDto>(`${this.baseUrl}/tasks/${id}`); }
  createTask(data: TaskWrite): Observable<TaskDto> { return this.http.post<TaskDto>(`${this.baseUrl}/tasks`, data); }
  updateTask(id: number, data: TaskWrite): Observable<TaskDto> { return this.http.patch<TaskDto>(`${this.baseUrl}/tasks/${id}`, data); }
  deleteTask(id: number): Observable<void> { return this.http.delete<void>(`${this.baseUrl}/tasks/${id}`); }

  getApprovals(): Observable<ApprovalDto[]> { return this.http.get<ApprovalDto[]>(`${this.baseUrl}/approvals`); }
  getApproval(id: number): Observable<ApprovalDto> { return this.http.get<ApprovalDto>(`${this.baseUrl}/approvals/${id}`); }
  createApproval(data: ApprovalCreate): Observable<ApprovalDto> { return this.http.post<ApprovalDto>(`${this.baseUrl}/approvals`, data); }
  updateApproval(id: number, data: ApprovalUpdate): Observable<ApprovalDto> { return this.http.patch<ApprovalDto>(`${this.baseUrl}/approvals/${id}`, data); }
}
