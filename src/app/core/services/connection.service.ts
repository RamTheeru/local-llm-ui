import { Injectable, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { ApiConfigService } from '../config/api-config.service';
import { OllamaApiService } from './ollama-api.service';

@Injectable({ providedIn: 'root' })
export class ConnectionService {
  private readonly config = inject(ApiConfigService);
  private readonly api = inject(OllamaApiService);
  private subscription?: Subscription;
  readonly connected = signal(false);
  readonly error = signal('');

  constructor() {
    this.config.changes.subscribe(() => this.check());
    this.check();
  }

  check() {
    this.subscription?.unsubscribe();
    this.connected.set(false);
    this.error.set('');
    this.subscription = this.api.health().subscribe({
      next: () => this.connected.set(true),
      error: (error: Error) => { this.connected.set(false); this.error.set(error.message); },
    });
  }
}
