import { Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiConfigService {
  private readonly storageKey = 'local-llm-api-base-url';
  readonly baseUrl = signal(this.readBaseUrl());
  readonly changes = new Subject<string>();

  readonly routes = {
    health: '/api/ollama/health',
    models: '/api/ollama/models',
    model: '/api/ollama/models',
    generate: '/api/ollama/generate',
    chat: '/api/ollama/chat',
    vision: '/api/ollama/vision',
  } as const;

  private readBaseUrl(): string {
    const saved = localStorage.getItem(this.storageKey);
    return (saved ?? environment.apiBaseUrl).replace(/\/$/, '');
  }

  setBaseUrl(value: string): void {
    const normalized = value.trim().replace(/\/$/, '');
    const changed = normalized !== this.baseUrl();
    this.baseUrl.set(normalized);
    if (normalized === environment.apiBaseUrl) {
      localStorage.removeItem(this.storageKey);
    } else {
      localStorage.setItem(this.storageKey, normalized);
    }
    if (changed) this.changes.next(normalized);
  }

  resolve(path: string): string {
    return `${this.baseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
  }
}
