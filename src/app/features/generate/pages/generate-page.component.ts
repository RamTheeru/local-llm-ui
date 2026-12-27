import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { OllamaApiService } from '../../../core/services/ollama-api.service';
import { ResponseNormalizerService } from '../../../core/services/response-normalizer.service';
import { ModelStoreService } from '../../../core/services/model-store.service';
import { GenerateRequest } from '../../../core/models/api.models';
import { ModelSelectorComponent } from '../../../shared/components/model-selector/model-selector.component';
import { ThinkingPanelComponent, ResponseStatus } from '../../../shared/components/thinking-panel/thinking-panel.component';
import { ResponseViewerComponent } from '../../../shared/components/response-viewer/response-viewer.component';
import { ErrorMessageComponent } from '../../../shared/components/error-message/error-message.component';

@Component({
  selector: 'app-generate-page',
  standalone: true,
  imports: [ReactiveFormsModule, ModelSelectorComponent, ThinkingPanelComponent, ResponseViewerComponent, ErrorMessageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="workspace">
      <header class="page-header">
        <div><p class="eyebrow">Workspace</p><h1>Generate</h1></div>
        <app-model-selector />
      </header>
      <div class="generate-grid">
        <section class="panel">
          <div class="panel-heading"><div><span class="step">01</span><h2>Prompt</h2></div><button type="button" class="text-button" (click)="clear()">Clear</button></div>
          <form [formGroup]="form" (ngSubmit)="submit()">
            <textarea formControlName="prompt" rows="11" maxlength="10000" placeholder="Describe what you want to create..." aria-label="Prompt"></textarea>
            <div class="prompt-footer">
              <span>{{ form.controls.prompt.value.length }} / 10,000</span>
              <label class="toggle"><input type="checkbox" formControlName="stream" /><span></span>Stream response</label>
            </div>
            <button class="primary-button" type="submit" [disabled]="loading() || form.invalid || !canSubmit()">
              {{ loading() ? 'Generating...' : 'Generate response' }}
            </button>
          </form>
        </section>
        <section class="panel response-panel">
          <div class="panel-heading"><div><span class="step">02</span><h2>Response</h2></div>
            @if (response()) { <button type="button" class="text-button" (click)="copy()">Copy</button> }
          </div>
          <app-error-message [message]="error()" [errorId]="errorId()" [retryable]="!!form.controls.prompt.value" (retry)="submit()" />
          @if (status() === 'idle' && !response()) {
            <div class="empty-state"><div class="empty-icon">✦</div><h3>Ready to generate</h3><p>Enter a prompt and choose a model to begin.</p></div>
          } @else {
            @if (thinking() || status() === 'loading' || status() === 'thinking' || status() === 'generating') {
              <app-thinking-panel [status]="status()" [thinking]="thinking()" [label]="status() === 'loading' ? 'Processing...' : 'Thinking'" />
            }
            @if (response()) { <div class="answer-label">Final response</div><app-response-viewer [content]="response()" /> }
            @else if (loading()) { <div class="response-skeleton"><span></span><span></span><span></span></div> }
          }
          @if (response()) {
            <div class="response-meta"><span>{{ modelStore.selectedModel() }}</span><span>{{ elapsed() ? elapsed() + ' ms' : 'Completed' }}</span></div>
          }
        </section>
      </div>
    </div>
  `,
  styles: [`
    .workspace { max-width:1320px; margin:auto; }.generate-grid { display:grid;grid-template-columns:minmax(300px,.85fr) minmax(420px,1.15fr);gap:1rem; }
    .page-header { display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:1rem; }.page-header app-model-selector { min-width:260px; }.eyebrow,.step { color:var(--accent);font-size:.72rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em; } h1 { margin:.15rem 0 0;font-size:1.75rem; } h2 { margin:0;font-size:1rem; }
    .panel { background:var(--surface);border:1px solid var(--border);border-radius:16px;box-shadow:var(--shadow-small);min-height:560px;overflow:hidden; }
    .panel-heading { height:62px;padding:0 1rem;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--border); }.panel-heading>div { display:flex;align-items:center;gap:.65rem; }.step { border:1px solid var(--border);border-radius:7px;padding:.25rem .35rem; }.text-button { border:0;background:transparent;color:var(--accent);font-weight:700;cursor:pointer; }
    form { padding:1rem; } textarea { width:100%;resize:vertical;border:0;outline:0;background:var(--surface-soft);border-radius:12px;padding:1rem;color:var(--text);font:inherit;line-height:1.6; }
    .prompt-footer { display:flex;justify-content:space-between;align-items:center;color:var(--muted);font-size:.78rem;margin:.65rem 0 1rem; }.toggle { display:flex;align-items:center;gap:.45rem;cursor:pointer; }.toggle input { position:absolute;opacity:0; }.toggle span { width:34px;height:20px;border-radius:20px;background:var(--border);position:relative; }.toggle span::after { content:'';width:14px;height:14px;border-radius:50%;background:white;position:absolute;top:3px;left:3px;transition:.2s; }.toggle input:checked+span { background:var(--accent); }.toggle input:checked+span::after { transform:translateX(14px); }
    .primary-button { width:100%;height:46px;border:0;border-radius:11px;background:var(--text);color:var(--surface);font-weight:800;cursor:pointer; }.primary-button:disabled { opacity:.45;cursor:not-allowed; }
    .response-panel app-error-message,.response-panel app-thinking-panel,.response-panel app-response-viewer { display:block;margin:.75rem 1rem 0; }.empty-state { height:430px;display:grid;place-content:center;text-align:center;color:var(--muted); }.empty-icon { width:48px;height:48px;border-radius:14px;background:var(--surface-soft);display:grid;place-items:center;margin:auto;color:var(--accent); }.empty-state h3 { color:var(--text);margin:.8rem 0 .25rem; }.empty-state p { margin:0; }.answer-label { margin:1rem 1rem 0;color:var(--muted);font-size:.72rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em; }
    .response-skeleton { display:grid;gap:.5rem;padding:1.1rem; }.response-skeleton span { height:10px;border-radius:6px;background:var(--border); }.response-skeleton span:nth-child(2){width:85%}.response-skeleton span:nth-child(3){width:60%}.response-meta { display:flex;justify-content:space-between;margin:1rem;padding-top:.75rem;border-top:1px solid var(--border);color:var(--muted);font-size:.75rem; }
    @media(max-width:900px){.generate-grid{grid-template-columns:1fr}.panel{min-height:480px}} @media(max-width:600px){.page-header{align-items:flex-start;flex-direction:column;gap:.75rem}.page-header app-model-selector{width:100%}}
  `],
})
export class GeneratePageComponent {
  readonly modelStore = inject(ModelStoreService);
  private readonly api = inject(OllamaApiService);
  private readonly normalizer = inject(ResponseNormalizerService);
  private readonly destroyRef = inject(DestroyRef);
  readonly status = signal<ResponseStatus>('idle');
  readonly response = signal('');
  readonly thinking = signal('');
  readonly error = signal('');
  readonly errorId = signal('');
  readonly elapsed = signal(0);
  readonly loading = signal(false);
  private subscription?: Subscription;
  private startedAt = 0;

  readonly form = new FormGroup({
    prompt: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(10000)] }),
    stream: new FormControl(localStorage.getItem('local-llm-stream') !== 'false', { nonNullable: true }),
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.subscription?.unsubscribe());
  }

  canSubmit() {
    return this.modelStore.availableNames().includes(this.modelStore.selectedModel());
  }

  clear() {
    this.subscription?.unsubscribe();
    this.loading.set(false);
    this.form.controls.prompt.setValue('');
    this.status.set('idle'); this.response.set(''); this.thinking.set(''); this.error.set('');
  }

  submit() {
    if (!this.canSubmit() || this.form.invalid || this.loading()) return;
    this.subscription?.unsubscribe();
    this.loading.set(true); this.status.set('loading'); this.error.set('');
    this.response.set(''); this.thinking.set(''); this.startedAt = performance.now();
    const request: GenerateRequest = {
      prompt: this.form.controls.prompt.value.trim(),
      model: this.modelStore.selectedModel(),
      stream: this.form.controls.stream.value,
      responseFormat: 'text',
    };
    if (request.stream) {
      this.subscription = this.api.streamGenerate(request).subscribe({
        next: (chunk) => {
          this.status.set(chunk.done ? 'completed' : 'generating');
          if (chunk.thinkingText) this.thinking.update((value) => value + chunk.thinkingText);
          if (chunk.finalText) this.response.update((value) => value + chunk.finalText);
        },
        error: (error: Error & { errorId?: string }) => this.fail(error),
        complete: () => this.finish(),
      });
    } else {
      this.subscription = this.api.generate(request).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (payload) => {
          const normalized = this.normalizer.normalize(payload);
          this.thinking.set(normalized.thinkingText);
          this.response.set(normalized.finalText);
          this.finish();
        },
        error: (error: Error & { errorId?: string }) => this.fail(error),
      });
    }
  }

  private finish() {
    this.loading.set(false); this.status.set('completed'); this.elapsed.set(Math.round(performance.now() - this.startedAt));
  }

  private fail(error: Error & { errorId?: string }) {
    this.loading.set(false); this.status.set('error'); this.error.set(error.message); this.errorId.set(error.errorId || '');
  }

  async copy() {
    await navigator.clipboard.writeText(this.response());
  }
}
