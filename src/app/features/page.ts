import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { VyoraData, Employee, WorkTask } from '../core/data';
import { ApiService, EmployeeWrite, TaskStatus } from '../core/api.service';
import { CompanySettings, SettingsService } from '../core/settings';

@Component({ selector: 'app-page', imports: [FormsModule, RouterLink], templateUrl: './page.html', styleUrl: './page.scss' })
export class Page {
  readonly data = inject(VyoraData);
  readonly settings = inject(SettingsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  get key(): string { return this.route.snapshot.data['page'] as string; }
  readonly search = signal('');
  readonly department = signal('All departments');
  readonly status = signal('All');
  readonly command = signal('');
  readonly now = signal(new Date());
  readonly greeting = computed(() => {
    const hour = this.now().getHours();
    return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  });
  readonly dateLabel = computed(() => new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(this.now()));
  readonly plan = signal(false);
  readonly dispatchedTasks = signal<WorkTask[]>([]);
  readonly settingsSection = signal('company');
  readonly providerStatus = signal<Record<string, boolean> | null | undefined>(undefined);
  readonly employeePermissions = signal<Record<number, { knowledge: boolean; approvalDrafts: boolean }>>({});
  readonly notificationPreferences = signal({ taskCompletions: true, blockedWork: true, approvalRequests: true });
  companyName = 'VYORA';
  companyDescription = 'An ambitious company, powered by a thoughtful AI workforce.';
  ceoName = 'Alex Morgan';
  ceoEmail = '';
  readonly dialog = signal('');
  readonly selectedTask = signal<WorkTask | null>(null);
  readonly selectedEmployee = signal<Employee | null>(null);
  readonly notificationOpen = signal(false);
  readonly profileOpen = signal(false);
  readonly toast = signal('');
  readonly saving = signal(false);
  readonly aiBusy = signal(false);
  readonly aiError = signal('');
  readonly planText = signal('');
  employeeName = ''; employeeRole = ''; employeeDepartment = 'Marketing'; employeeModel = 'gemini-2.5-flash'; employeeProvider = 'Google Gemini'; employeePersonality = ''; employeeResponsibilities = ''; taskName = ''; taskOwner = ''; newMessage = ''; chatMessages = ['Hi, I’m ready to help. Share a brief or open one of your assigned tasks.']; provider = 'Google Gemini'; candidateInterview = false; interviewActive = false; interviewQuestion = ''; interviewMessages: { role: 'candidate' | 'ceo'; text: string }[] = []; interviewEvaluation: Record<string, string> | null = null; approvalNote = '';
  readonly departments = ['Management', 'Marketing', 'Finance', 'Human Resources', 'Operations', 'Sales & CRM', 'Technology'];
  readonly filteredEmployees = computed(() => this.data.employees().filter((employee) => (this.department() === 'All departments' || employee.department === this.department()) && (this.status() === 'All' || employee.status === this.status()) && `${employee.name} ${employee.role} ${employee.department}`.toLowerCase().includes(this.search().toLowerCase())));
  readonly filteredTasks = computed(() => this.data.tasks().filter((task) => (this.status() === 'All' || task.status === this.status()) && `${task.title} ${task.owner} ${task.department}`.toLowerCase().includes(this.search().toLowerCase())));
  readonly title = computed(() => ({ dashboard: 'Overview', employees: 'AI employees', recruitment: 'Recruitment', tasks: 'Tasks & delegation', departments: 'Departments', knowledge: 'Company knowledge', reports: 'Activity & reports', settings: 'Settings', workspace: 'Employee workspace' }[this.key] ?? 'Overview'));
  constructor() {
    this.loadSettings();
    if (this.key === 'settings') void firstValueFrom(this.api.getAiProviders()).then(status => this.providerStatus.set(status)).catch(() => this.providerStatus.set(null));
    const clock = setInterval(() => this.now.set(new Date()), 60_000);
    this.destroyRef.onDestroy(() => clearInterval(clock));
  }
  get employee(): Employee | undefined { return this.data.employees().find((item) => item.id === Number(this.route.snapshot.paramMap.get('id'))) ?? this.data.employees()[0]; }
  get selectedDepartment(): string { return this.route.snapshot.paramMap.get('id') ?? ''; }
  get departmentEmployees(): Employee[] { return this.data.employees().filter((employee) => employee.department === this.selectedDepartment); }
  get departmentTasks(): WorkTask[] { return this.data.tasks().filter((task) => task.department === this.selectedDepartment); }
  get recentTasks(): WorkTask[] { return [...this.data.tasks()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3); }
  private notify(message: string): void { this.toast.set(message); setTimeout(() => this.toast.set(''), 3000); }
  private loadSettings(): void {
    const saved = this.settings.settings();
    this.companyName = saved.companyName;
    this.companyDescription = saved.companyDescription;
    this.ceoName = saved.ceoName;
    this.ceoEmail = saved.ceoEmail;
    this.employeePermissions.set(saved.employeePermissions);
    this.notificationPreferences.set(saved.notificationPreferences);
  }
  saveSettings(): void {
    const updated: CompanySettings = { companyName: this.companyName.trim() || 'VYORA', companyDescription: this.companyDescription.trim(), ceoName: this.ceoName.trim() || 'CEO', ceoEmail: this.ceoEmail.trim(), employeePermissions: this.employeePermissions(), notificationPreferences: this.notificationPreferences() };
    this.settings.save(updated);
    this.companyName = updated.companyName;
    this.ceoName = updated.ceoName;
    this.notify('Settings saved and applied');
  }
  refreshProviderStatus(): void {
    this.providerStatus.set(undefined);
    void firstValueFrom(this.api.getAiProviders()).then(status => this.providerStatus.set(status)).catch(() => this.providerStatus.set(null));
  }
  hasEmployeePermission(employeeId: number, permission: 'knowledge' | 'approvalDrafts'): boolean {
    const current = this.employeePermissions()[employeeId];
    return current ? current[permission] : permission === 'knowledge';
  }
  setEmployeePermission(employeeId: number, permission: 'knowledge' | 'approvalDrafts', enabled: boolean): void {
    this.employeePermissions.update(all => ({ ...all, [employeeId]: { knowledge: this.hasEmployeePermission(employeeId, 'knowledge'), approvalDrafts: this.hasEmployeePermission(employeeId, 'approvalDrafts'), [permission]: enabled } }));
  }
  setNotificationPreference(preference: 'taskCompletions' | 'blockedWork' | 'approvalRequests', enabled: boolean): void {
    this.notificationPreferences.update(current => ({ ...current, [preference]: enabled }));
  }
  async runCommand(): Promise<void> {
    const prompt = this.command().trim(); if (!prompt || this.aiBusy()) return;
    this.aiBusy.set(true); this.aiError.set(''); this.plan.set(false);
    try {
      const roster = this.data.employees();
      if (!roster.length) throw new Error('Add at least one AI employee before delegating work.');
      const rosterText = roster.map(person => `id=${person.id}; name=${person.name}; role=${person.role}; department=${person.department}; personality=${person.personality || 'not specified'}; provider=${person.provider || this.provider}; model=${person.model || 'default for provider'}`).join('\n');
      const planning = await firstValueFrom(this.api.chat({ provider: this.provider, model: this.modelFor(this.provider), system: 'You are VYORA\'s AI Manager. Turn the CEO\'s goal into concrete work for the existing team. Assign only listed employee IDs; never invent employees. Return only valid JSON with shape {"tasks":[{"title":"...","employee_id":1,"instructions":"..."}]}. Use 1 to 6 tasks in execution order. Make every task independently actionable. For product launch goals, assign Marketing first, then a Finance budget/forecast task when those employees exist so Finance can use the Marketing brief. For budget requests, assign Finance when a Finance employee exists. Use the closest listed role for other work.', prompt: `Goal from CEO: ${prompt}\n\nCurrent employees (only these people can be assigned):\n${rosterText}\n\nCreate the ordered task breakdown. Employees later in the sequence will receive earlier completed work as context.` }));
      const planJson = planning.text.slice(planning.text.indexOf('{'), planning.text.lastIndexOf('}') + 1);
      const parsed = JSON.parse(planJson) as { tasks?: { title?: string; employee_id?: number; instructions?: string }[] };
      if (!Array.isArray(parsed.tasks) || parsed.tasks.length < 1 || parsed.tasks.length > 6) throw new Error('The AI Manager could not create a usable task breakdown. Please rephrase the goal and try again.');
      const plannedSteps = [...parsed.tasks];
      const goalLower = prompt.toLowerCase();
      const marketingLead = roster.find(person => person.department.toLowerCase() === 'marketing');
      const financeLead = roster.find(person => person.department.toLowerCase() === 'finance');
      if (/\blaunch\b/.test(goalLower) && marketingLead) {
        if (!plannedSteps.some(step => Number(step.employee_id) === marketingLead.id)) plannedSteps.unshift({ title: 'Prepare the launch marketing brief', employee_id: marketingLead.id, instructions: `Develop the launch audience, positioning, channels, and timeline for the CEO's goal: ${prompt}` });
        if (financeLead && !plannedSteps.some(step => Number(step.employee_id) === financeLead.id)) {
          const marketingIndex = plannedSteps.findIndex(step => Number(step.employee_id) === marketingLead.id);
          plannedSteps.splice(marketingIndex + 1, 0, { title: 'Prepare the launch budget and forecast', employee_id: financeLead.id, instructions: `Create a launch budget, cost assumptions, and a simple forecast for: ${prompt}. Use the Marketing employee's launch brief above as the basis for channel and timing estimates.` });
        }
        const marketingTask = plannedSteps.find(step => Number(step.employee_id) === marketingLead.id);
        if (marketingTask) { marketingTask.title = 'Prepare the launch marketing brief'; marketingTask.instructions = `${marketingTask.instructions || ''} Cover target audience, positioning, channels, campaign timeline, and the assumptions Finance needs to estimate costs.`; }
        const financeTask = financeLead && plannedSteps.find(step => Number(step.employee_id) === financeLead.id);
        if (financeTask) { financeTask.title = 'Prepare the launch budget and forecast'; financeTask.instructions = `${financeTask.instructions || ''} Use the Marketing employee's launch brief earlier in this sequence as the basis for channel and timing estimates.`; }
        if (financeLead) plannedSteps.sort((a, b) => (Number(a.employee_id) === marketingLead.id ? -1 : Number(a.employee_id) === financeLead.id ? 1 : 0) - (Number(b.employee_id) === marketingLead.id ? -1 : Number(b.employee_id) === financeLead.id ? 1 : 0));
      }
      if (/\b(budget|forecast|costs?|financial plan)\b/.test(goalLower) && financeLead && !plannedSteps.some(step => Number(step.employee_id) === financeLead.id)) plannedSteps.unshift({ title: 'Prepare the requested budget', employee_id: financeLead.id, instructions: `Prepare a practical budget and explain the assumptions for: ${prompt}` });
      const work = plannedSteps.map(step => {
        const owner = roster.find(person => person.id === Number(step.employee_id));
        if (!owner || !step.title?.trim() || !step.instructions?.trim()) throw new Error('The AI Manager returned an invalid employee assignment. No tasks were created; please try again.');
        return { title: step.title.trim().slice(0, 200), instructions: step.instructions.trim(), owner };
      });
      this.plan.set(true); this.dispatchedTasks.set([]); this.planText.set('I’m lining up the right people and getting their work underway.');
      const completedWork: { employee: Employee; taskTitle: string; deliverable: string }[] = [];
      const failures: { employee: Employee; taskTitle: string; reason: string }[] = [];
      for (const step of work) {
        const task = await this.data.addTask(step.title, step.owner.name, step.owner.department, `Assigned by the AI Manager to ${step.owner.name}.\n\n${step.instructions}`, step.owner.id);
        await this.data.updateTaskWork(task.id, task.detail, 'In progress', 10);
        try {
          const employeeProvider = step.owner.provider || this.provider;
          if (!['Google Gemini', 'Groq'].includes(employeeProvider)) throw new Error(`${step.owner.name} has an unsupported provider configuration`);
          const model = this.modelFor(employeeProvider, step.owner.model);
          const priorResults = completedWork.map(item => `${item.employee.name} (${item.employee.department}) completed ${item.taskTitle}:\n${item.deliverable}`).join('\n\n');
          await this.data.updateEmployee(step.owner.id, { status: 'Working' });
          const response = await firstValueFrom(this.api.chat({
            provider: employeeProvider, model,
            system: `You are ${step.owner.name}, VYORA's ${step.owner.role} in ${step.owner.department}. Your working style: ${step.owner.personality || 'professional, practical, and collaborative'}. Complete the assigned work itself. Build on prior colleagues' deliverables, identify assumptions clearly, and never claim external actions were taken. Company knowledge permission: ${this.hasEmployeePermission(step.owner.id, 'knowledge') ? 'enabled, but only use context actually supplied to you' : 'disabled; rely only on this assignment'}. CEO approval draft permission: ${this.hasEmployeePermission(step.owner.id, 'approvalDrafts') ? 'enabled; you may prepare proposed external-action drafts for review' : 'disabled; do not prepare external-action drafts'}. Write a useful draft the CEO can review; avoid canned bot language and unnecessary headings.`,
            prompt: `Company goal: ${prompt}\n\nYour assignment: ${step.instructions}\n\nEarlier team deliverables to build on:\n${priorResults || 'You are first in the sequence; provide the foundation for the rest of the team.'}`,
          }));
          const deliverable = this.cleanChatText(response.text);
          if (!deliverable) throw new Error(`${step.owner.name} returned an empty result`);
          const description = `Assigned by the AI Manager to ${step.owner.name}.\n\nAssignment: ${step.instructions}\n\nWork delivered by ${step.owner.name}:\n${deliverable}`;
          await this.data.updateTaskWork(task.id, description, 'Completed', 100);
          completedWork.push({ employee: step.owner, taskTitle: step.title, deliverable });
          try { await this.data.updateEmployee(step.owner.id, { status: 'Available' }); } catch { /* The completed deliverable remains valid if presence status could not be refreshed. */ }
        } catch (error: any) {
          const reason = error?.error?.detail ?? error?.message ?? 'The employee could not complete this assignment.';
          failures.push({ employee: step.owner, taskTitle: step.title, reason });
          await this.data.updateTaskWork(task.id, `${task.detail}\n\n${step.owner.name} could not finish this work: ${reason}`, 'In progress', 10);
          try { await this.data.updateEmployee(step.owner.id, { status: 'In review' }); } catch { /* Task retains the blocked state if status update fails. */ }
        }
        this.dispatchedTasks.set([...this.dispatchedTasks(), this.data.tasks().find(item => item.id === task.id)!]);
      }
      const names = [...new Set(work.map(step => step.owner.name))];
      const finished = completedWork.length ? `${completedWork.map(item => `${item.employee.name} (${item.employee.department}) finished ${item.taskTitle}`).join('; ')}. Their work is saved in Tasks.` : 'No employee was able to finish their assigned work.';
      const blocked = failures.length ? ` ${failures.map(item => `${item.employee.name} is blocked: ${item.reason}`).join(' ')}` : '';
      this.planText.set(`I’ve assigned this to ${names.join(' and ')}. ${finished}${blocked}`);
    } catch (error: any) { this.aiError.set(error?.error?.detail ?? error?.message ?? 'Could not create or assign work for this goal.'); }
    finally { this.aiBusy.set(false); }
  }
  private modelFor(provider: string, requested?: string | null): string {
    if (requested?.trim()) return requested.trim();
    return provider === 'Groq' ? 'llama-3.3-70b-versatile' : 'gemini-2.5-flash';
  }
  selectInterviewProvider(provider: string): void {
    this.provider = provider;
    this.employeeModel = provider === 'Groq' ? 'llama-3.3-70b-versatile' : 'gemini-2.5-flash';
  }
  private cleanChatText(text: string): string {
    return text.replace(/^\s{0,3}#{1,6}\s+/gm, '').replace(/\*\*(.*?)\*\*/gs, '$1').replace(/\*(.*?)\*/gs, '$1').replace(/__(.*?)__/gs, '$1').replace(/`{1,3}/g, '').replace(/^\s*[-*+]\s+/gm, '').trim();
  }
  async addEmployee(): Promise<void> {
    if (!this.employeeName.trim() || !this.employeeRole.trim()) { this.data.error.set('Enter an employee name and designation before saving.'); return; }
    const name = this.employeeName.trim(); this.saving.set(true);
    const instructions = [this.employeePersonality.trim(), this.employeeResponsibilities.trim() ? `Responsibilities: ${this.employeeResponsibilities.trim()}` : ''].filter(Boolean).join('\n');
    try { await this.data.addEmployee(name, this.employeeRole.trim(), this.employeeDepartment, this.employeeModel, this.employeeProvider, instructions); this.dialog.set(''); this.notify(`${name} added to your workforce`); this.employeeName = ''; this.employeeRole = ''; this.employeePersonality = ''; this.employeeResponsibilities = ''; }
    catch { /* The shared API error is shown in the page banner. */ } finally { this.saving.set(false); }
  }
  async addTask(): Promise<void> {
    if (!this.taskName.trim()) { this.data.error.set('Enter a task name before saving.'); return; }
    this.saving.set(true);
    try { await this.data.addTask(this.taskName.trim(), this.taskOwner, this.data.employees().find((employee) => employee.name === this.taskOwner)?.department ?? 'Management'); this.taskName = ''; this.dialog.set(''); this.notify('Task saved to the company workspace'); }
    catch { /* The shared API error is shown in the page banner. */ } finally { this.saving.set(false); }
  }
  editEmployee(person: Employee): void { this.selectedEmployee.set(person); this.employeeName = person.name; this.employeeRole = person.role; this.employeeDepartment = person.department; this.employeeModel = person.model; this.employeeProvider = person.provider; this.employeePersonality = person.personality; this.dialog.set('edit-employee'); }
  async saveEmployee(): Promise<void> {
    const person = this.selectedEmployee(); if (!person) return;
    const changes: EmployeeWrite = { name: this.employeeName.trim(), role: this.employeeRole.trim(), department: this.employeeDepartment, model: this.employeeModel, provider: this.employeeProvider, personality: this.employeePersonality };
    this.saving.set(true);
    try { await this.data.updateEmployee(person.id, changes); this.dialog.set(''); this.notify('Employee profile updated'); }
    catch { /* The shared API error is shown in the page banner. */ } finally { this.saving.set(false); }
  }
  async removeEmployee(person: Employee): Promise<void> {
    if (!window.confirm(`Delete ${person.name} from your AI workforce?`)) return;
    this.saving.set(true);
    try { await this.data.deleteEmployee(person.id); this.dialog.set(''); this.notify('Employee deleted'); }
    catch { /* The shared API error is shown in the page banner. */ } finally { this.saving.set(false); }
  }
  async deleteTask(task: WorkTask): Promise<void> {
    if (!window.confirm(`Delete task “${task.title}”?`)) return;
    this.saving.set(true);
    try { await this.data.deleteTask(task.id); this.dialog.set(''); this.notify('Task deleted'); }
    catch { /* The shared API error is shown in the page banner. */ } finally { this.saving.set(false); }
  }
  async changeStatus(task: WorkTask, status: TaskStatus): Promise<void> {
    this.saving.set(true);
    try {
      if (status === 'Awaiting approval') await this.data.requestTaskApproval(task);
      else if (task.status === 'Awaiting approval' && (status === 'Completed' || status === 'In progress')) await this.data.decideTaskApproval(task, status === 'Completed' ? 'Approved' : 'Rejected', this.approvalNote || undefined);
      else await this.data.updateTask(task.id, status);
      this.dialog.set(''); this.approvalNote = ''; this.notify(status === 'Awaiting approval' ? 'Approval request sent to the CEO' : status === 'Completed' ? 'Task approved and completed' : task.status === 'Awaiting approval' ? 'Changes requested; approval rejected' : 'Task updated');
    } catch { /* The shared API error is shown in the page banner. */ } finally { this.saving.set(false); }
  }
  clearError(): void { this.data.error.set(''); }
  async interview(): Promise<void> {
    if (!this.employeeName.trim() || !this.employeeRole.trim() || this.aiBusy()) { this.data.error.set('Enter an employee name and designation before starting the interview.'); return; }
    this.interviewMessages = []; this.interviewEvaluation = null; this.interviewActive = false; this.aiError.set('');
    this.aiBusy.set(true); this.aiError.set('');
    try {
      const result = await firstValueFrom(this.api.chat({ provider: this.provider, model: this.modelFor(this.provider, this.employeeModel), system: this.candidateSystem(), prompt: `Introduce yourself to the CEO at the start of a professional interview. Speak in first person as ${this.employeeName}, the candidate for ${this.employeeRole} in ${this.employeeDepartment}. Write 50 to 90 words. Explain 3 or 4 role-relevant capabilities using the supplied responsibilities and your general knowledge. End with a natural invitation or question. Be warm, confident, and specific. Do not invent personal work history, qualifications, certifications, or achievements. Do not write an HR evaluation, headings, or bullet list.` }));
      this.interviewMessages.push({ role: 'candidate', text: this.cleanChatText(result.text) }); this.candidateInterview = true; this.interviewActive = true;
    } catch (error: any) { this.aiError.set(error?.error?.detail ?? 'Could not get a response from the selected AI provider.'); }
    finally { this.aiBusy.set(false); }
  }
  private candidateSystem(): string { return `You are role-playing as ${this.employeeName}, a candidate being interviewed for ${this.employeeRole} in ${this.employeeDepartment}. Personality: ${this.employeePersonality || 'professional, friendly, and thoughtful'}. Role instructions and responsibilities: ${this.employeeResponsibilities || 'Use the role and department to infer likely responsibilities, without claiming personal experience.'}. Speak naturally in first person, answer the CEO directly in usually 2 to 5 sentences, and occasionally ask one relevant follow-up. Keep role and personality consistent. Never invent personal employment history, qualifications, certifications, or achievements. Avoid headings and generic HR evaluation language.`; }
  async askInterviewQuestion(): Promise<void> {
    const question = this.interviewQuestion.trim(); if (!question || !this.interviewActive || this.aiBusy()) return;
    this.interviewMessages.push({ role: 'ceo', text: question }); this.interviewQuestion = ''; this.aiBusy.set(true); this.aiError.set('');
    try {
      const priorMessages = this.interviewMessages.slice(0, -1);
      const history: { role: 'user' | 'assistant'; content: string }[] = priorMessages.map(message => ({ role: message.role === 'ceo' ? 'user' : 'assistant', content: message.text }));
      if (priorMessages[0]?.role === 'candidate') history.unshift({ role: 'user', content: 'The professional interview is beginning. Introduce yourself naturally as the candidate.' });
      const result = await firstValueFrom(this.api.chat({ provider: this.provider, model: this.modelFor(this.provider, this.employeeModel), system: this.candidateSystem(), prompt: question, history }));
      this.interviewMessages.push({ role: 'candidate', text: this.cleanChatText(result.text) });
    } catch (error: any) { this.interviewMessages.pop(); this.interviewQuestion = question; this.aiError.set(error?.error?.detail ?? 'Could not get a response from the selected AI provider.'); }
    finally { this.aiBusy.set(false); }
  }
  async endInterview(): Promise<void> {
    if (!this.interviewActive || this.aiBusy()) return;
    this.aiBusy.set(true); this.aiError.set('');
    const transcript = this.interviewMessages.map(message => `${message.role === 'ceo' ? 'CEO' : 'Candidate'}: ${message.text}`).join('\n');
    try {
      const result = await firstValueFrom(this.api.chat({ provider: this.provider, model: this.modelFor(this.provider, this.employeeModel), system: 'Evaluate only evidence present in this interview transcript. Do not infer or invent qualifications or experience. Return only a JSON object with string fields: overall_suitability, strengths, potential_gaps, communication_quality, role_competencies, hiring_recommendation. Each field should be concise, evidence based, and clearly distinguish missing evidence from demonstrated weakness.', prompt: `Evaluate ${this.employeeName} for ${this.employeeRole} in ${this.employeeDepartment}. Interview transcript:\n${transcript}` }));
      const clean = result.text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
      const parsed = JSON.parse(clean) as Record<string, unknown>;
      this.interviewEvaluation = Object.fromEntries(['overall_suitability', 'strengths', 'potential_gaps', 'communication_quality', 'role_competencies', 'hiring_recommendation'].map(key => [key, String(parsed[key] ?? 'No assessment provided.')])) as Record<string, string>;
      this.interviewActive = false;
    } catch (error: any) { this.aiError.set(error?.error?.detail ?? 'Could not generate the interview evaluation. The conversation is preserved so you can retry.'); }
    finally { this.aiBusy.set(false); }
  }
  async sendMessage(): Promise<void> {
    const question = this.newMessage.trim(); if (!question || this.aiBusy()) return;
    this.chatMessages.push(question); this.newMessage = ''; this.aiBusy.set(true); this.aiError.set('');
    try {
      const employee = this.employee;
      const provider = employee?.provider === 'Groq' ? 'Groq' : 'Google Gemini';
      const result = await firstValueFrom(this.api.chat({ provider, model: this.modelFor(provider, employee?.model), prompt: question, system: `You are ${employee?.name || 'an AI teammate'}, serving as ${employee?.role || 'a helpful company teammate'} in ${employee?.department || 'the company'}. Follow these instructions: ${employee?.personality || 'Be clear, practical, and concise.'} Company knowledge permission: ${employee && this.hasEmployeePermission(employee.id, 'knowledge') ? 'enabled, but use only information provided in this chat' : 'disabled; rely only on this conversation'}. CEO approval draft permission: ${employee && this.hasEmployeePermission(employee.id, 'approvalDrafts') ? 'enabled for preparing drafts only; never take external action' : 'disabled; do not prepare external-action drafts'}` }));
      this.chatMessages.push(this.cleanChatText(result.text));
    } catch (error: any) { this.aiError.set(error?.error?.detail ?? 'Could not get a response from this employee’s AI provider.'); }
    finally { this.aiBusy.set(false); }
  }
}
