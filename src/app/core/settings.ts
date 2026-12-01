import { Injectable, signal } from '@angular/core';

export interface CompanySettings {
  companyName: string;
  companyDescription: string;
  ceoName: string;
  ceoEmail: string;
  employeePermissions: Record<number, { knowledge: boolean; approvalDrafts: boolean }>;
  notificationPreferences: { taskCompletions: boolean; blockedWork: boolean; approvalRequests: boolean };
}

const DEFAULT_SETTINGS: CompanySettings = {
  companyName: 'VYORA',
  companyDescription: 'An ambitious company, powered by a thoughtful AI workforce.',
  ceoName: 'Alex Morgan',
  ceoEmail: '',
  employeePermissions: {},
  notificationPreferences: { taskCompletions: true, blockedWork: true, approvalRequests: true },
};

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly storageKey = 'vyora-settings';
  private readonly legacyStorageKey = 'organiq-settings';
  readonly settings = signal<CompanySettings>(this.load());

  save(settings: CompanySettings): void {
    this.settings.set(settings);
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(settings));
      localStorage.removeItem(this.legacyStorageKey);
    }
    catch { /* The current session still uses the updated settings if storage is unavailable. */ }
  }

  initials(): string {
    return this.settings().ceoName.trim().split(/\s+/).map(part => part[0] ?? '').join('').slice(0, 2).toUpperCase() || 'CEO';
  }

  private load(): CompanySettings {
    try {
      const saved = localStorage.getItem(this.storageKey) ?? localStorage.getItem(this.legacyStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<CompanySettings>;
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          companyName: parsed.companyName?.replace(/Organiq/gi, 'VYORA') ?? DEFAULT_SETTINGS.companyName,
          companyDescription: parsed.companyDescription?.replace(/Organiq/gi, 'VYORA') ?? DEFAULT_SETTINGS.companyDescription,
          employeePermissions: parsed.employeePermissions ?? {},
          notificationPreferences: { ...DEFAULT_SETTINGS.notificationPreferences, ...(parsed.notificationPreferences ?? {}) },
        };
      }
    } catch { /* Corrupt or unavailable browser storage falls back to defaults. */ }
    return DEFAULT_SETTINGS;
  }
}
