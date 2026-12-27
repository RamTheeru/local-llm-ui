import { Injectable, computed, inject, signal } from '@angular/core';
import { finalize, Subscription, tap } from 'rxjs';
import { OllamaApiService } from './ollama-api.service';
import { ModelInfo } from '../models/api.models';
import { ApiConfigService } from '../config/api-config.service';

@Injectable({ providedIn: 'root' })
export class ModelStoreService {
  private readonly api = inject(OllamaApiService);
  private readonly config = inject(ApiConfigService);
  private subscription?: Subscription;
  readonly models = signal<ModelInfo[]>([]);
  readonly selectedModel = signal<string>('');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly availableNames = computed(() =>
    this.models().map((model) => this.modelName(model)).filter(Boolean),
  );

  constructor() {
    this.config.changes.subscribe(() => {
      this.subscription?.unsubscribe();
      this.models.set([]);
      this.selectedModel.set('');
      this.refresh();
    });
    this.refresh();
  }

  modelName(model: ModelInfo): string {
    return String(model.name || model.model || model.id || model.displayName || '');
  }

  supportsVision(model: ModelInfo | undefined): boolean {
    if (!model) return false;
    if (Array.isArray(model.capabilities)) {
      return model.capabilities.some((item) =>
        item.toLowerCase().includes('vision') || item.toLowerCase().includes('image'),
      );
    }
    if (model.capabilities && typeof model.capabilities === 'object') {
      return Object.entries(model.capabilities).some(
        ([key, value]) => /vision|image/i.test(key) && Boolean(value),
      );
    }
    return /vision|llava|qwen.*vl|bakllava|minicpm/i.test(JSON.stringify(model));
  }

  refresh() {
    this.subscription?.unsubscribe();
    this.loading.set(true);
    this.error.set(null);
    this.subscription = this.api.listModels().pipe(
      tap((payload) => {
        const raw = Array.isArray(payload)
          ? payload
          : Array.isArray((payload as { models?: unknown }).models)
            ? (payload as { models: ModelInfo[] }).models
            : [];
        this.models.set(raw);
        const names = raw.map((model) => this.modelName(model)).filter(Boolean);
        const current = this.selectedModel();
        if (!names.includes(current)) this.selectedModel.set(names[0] || '');
      }),
      finalize(() => this.loading.set(false)),
    ).subscribe({
      error: (error: Error) => this.error.set(error.message),
    });
    return this.subscription;
  }

  select(name: string) {
    if (this.availableNames().includes(name)) this.selectedModel.set(name);
  }
}
