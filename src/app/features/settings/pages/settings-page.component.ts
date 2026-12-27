import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ApiConfigService } from '../../../core/config/api-config.service';
import { OllamaApiService } from '../../../core/services/ollama-api.service';
import { ModelStoreService } from '../../../core/services/model-store.service';
import { ConnectionService } from '../../../core/services/connection.service';
import { ConnectionStatusComponent } from '../../../shared/components/connection-status/connection-status.component';
import { ErrorMessageComponent } from '../../../shared/components/error-message/error-message.component';

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [ReactiveFormsModule, ConnectionStatusComponent, ErrorMessageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="settings workspace">
      <header><p>Configuration</p><h1>Settings</h1></header>
      <div class="settings-grid">
        <section class="card">
          <h2>API connection</h2>
          <app-connection-status [connected]="connected()" />
          <label for="base-url">Service base URL</label>
          <input id="base-url" [formControl]="baseUrl" type="url" placeholder="https://service.example.com" />
          <small>Leave empty to use the current origin and, in development, the API proxy.</small>
          <div class="actions"><button type="button" class="secondary" (click)="test()">Test connection</button><button type="button" class="primary" (click)="saveUrl()" [disabled]="baseUrl.invalid">Save URL</button></div>
          <app-error-message [message]="error()" [retryable]="true" (retry)="test()" />
        </section>
        <section class="card">
          <h2>Preferences</h2>
          <label for="theme">Theme</label>
          <select id="theme" [value]="theme()" (change)="setTheme($any($event.target).value)">
            <option value="light">Light</option><option value="dark">Dark</option>
          </select>
          <label for="stream">Response mode</label>
          <select id="stream" [value]="stream()" (change)="setStream($any($event.target).value)">
            <option value="stream">Streaming</option><option value="complete">Complete response</option>
          </select>
          <label for="default-model">Default model</label>
          <select id="default-model" [value]="modelStore.selectedModel()" (change)="modelStore.select($any($event.target).value)">
            @if (modelStore.availableNames().length === 0) { <option value="">No models available</option> }
            @for (name of modelStore.availableNames(); track name) { <option [value]="name">{{ name }}</option> }
          </select>
        </section>
        <section class="card models-card">
          <div class="card-heading"><div><h2>Available models</h2><p>{{ modelStore.availableNames().length }} discovered</p></div><button type="button" (click)="modelStore.refresh()">↻ Refresh</button></div>
          @if (modelStore.loading()) { <div class="model-skeleton"><span></span><span></span><span></span></div> }
          @else if (modelStore.error(); as modelError) { <app-error-message [message]="modelError" [retryable]="true" (retry)="modelStore.refresh()" /> }
          @else if (modelStore.models().length === 0) { <p class="muted">No models are currently available.</p> }
          @else {
            @for (model of modelStore.models(); track modelStore.modelName(model)) {
              <button class="model-row" type="button" [class.selected]="modelStore.selectedModel() === modelStore.modelName(model)" (click)="modelStore.select(modelStore.modelName(model))">
                <span class="model-icon">M</span><span><strong>{{ modelStore.modelName(model) }}</strong><small>{{ model.description || 'Ollama model' }}</small></span>
                @if (modelStore.supportsVision(model)) { <em>Vision</em> }
              </button>
            }
          }
        </section>
      </div>
    </div>
  `,
  styles: [`
    .workspace { max-width:1320px;margin:auto; }.settings header { margin-bottom:1rem; }.settings header p { margin:0;color:var(--accent);font-size:.72rem;font-weight:800;text-transform:uppercase; }.settings h1 { margin:.15rem 0 0;font-size:1.75rem; }.settings-grid { display:grid;grid-template-columns:1fr 1fr;gap:1rem; }.card { background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:1rem;box-shadow:var(--shadow-small); }.card h2 { margin:0 0 1rem;font-size:1rem; }.card>app-connection-status { display:block;margin:-.5rem 0 1rem; }.card label { display:block;margin:.8rem 0 .4rem;color:var(--muted);font-size:.78rem;font-weight:700; }.card input,.card select { width:100%;height:42px;border:1px solid var(--border);border-radius:10px;background:var(--surface-soft);color:var(--text);padding:0 .75rem; }.actions { display:flex;justify-content:flex-end;gap:.5rem;margin-top:.75rem; }.actions button,.card-heading button { height:38px;border-radius:9px;padding:0 .75rem;font-weight:700;cursor:pointer; }.secondary { border:1px solid var(--border);background:var(--surface);color:var(--text); }.primary { border:0;background:var(--text);color:var(--surface); }.primary:disabled { opacity:.45; }.card app-error-message { display:block;margin-top:.75rem; }.models-card { grid-column:1/-1; }.card-heading { display:flex;align-items:center;justify-content:space-between; }.card-heading h2 { margin:0; }.card-heading p { margin:.2rem 0 0;color:var(--muted);font-size:.75rem; }.card-heading button { border:1px solid var(--border);background:var(--surface);color:var(--text); }.model-row { width:100%;min-height:58px;border:0;border-top:1px solid var(--border);background:transparent;color:var(--text);display:flex;align-items:center;gap:.75rem;text-align:left;cursor:pointer; }.model-row.selected { background:var(--surface-soft); }.model-icon { width:34px;height:34px;border:1px solid var(--border);border-radius:9px;display:grid;place-items:center;font-size:.72rem;font-weight:800; }.model-row>span:nth-child(2) { display:grid; }.model-row small { color:var(--muted);margin-top:.15rem; }.model-row em { margin-left:auto;font-style:normal;font-size:.68rem;font-weight:800;color:var(--accent);border:1px solid var(--border);border-radius:20px;padding:.25rem .45rem; }.muted { color:var(--muted); }.model-skeleton { display:grid;gap:.5rem; }.model-skeleton span { height:48px;border-radius:8px;background:var(--surface-soft); }
    @media(max-width:760px){.settings-grid{grid-template-columns:1fr}.models-card{grid-column:auto}}
  `],
})
export class SettingsPageComponent {
  readonly api = inject(OllamaApiService);
  readonly config = inject(ApiConfigService);
  readonly modelStore = inject(ModelStoreService);
  readonly connection = inject(ConnectionService);
  private readonly destroyRef = inject(DestroyRef);
  private testSubscription?: Subscription;
  private readonly draftConnected = signal<boolean | null>(null);
  private readonly draftError = signal('');
  readonly connected = computed(() => this.draftConnected() ?? this.connection.connected());
  readonly error = computed(() => this.draftConnected() === null ? this.connection.error() : this.draftError());
  readonly baseUrl = new FormControl(this.config.baseUrl(), { nonNullable: true, validators: [Validators.pattern(/^https?:\/\/.+/)] });
  readonly theme = signal(localStorage.getItem('local-llm-theme') || 'light');
  readonly stream = signal(localStorage.getItem('local-llm-stream') === 'false' ? 'complete' : 'stream');

  constructor() {
    this.applyTheme(this.theme());
    const changes = this.baseUrl.valueChanges.subscribe(() => {
      this.testSubscription?.unsubscribe();
      this.draftConnected.set(null);
      this.draftError.set('');
    });
    this.destroyRef.onDestroy(() => { changes.unsubscribe(); this.testSubscription?.unsubscribe(); });
  }

  test() {
    this.testSubscription?.unsubscribe();
    if (this.baseUrl.invalid) {
      this.draftConnected.set(false);
      this.draftError.set('Enter a valid service base URL.');
      return;
    }
    const url = this.baseUrl.value.trim().replace(/\/$/, '');
    if (url === this.config.baseUrl()) {
      this.draftConnected.set(null);
      this.connection.check();
      return;
    }
    this.draftConnected.set(false);
    this.draftError.set('');
    this.testSubscription = this.api.health(url).subscribe({
      next: () => this.draftConnected.set(true),
      error: (error: Error) => { this.draftConnected.set(false); this.draftError.set(error.message); },
    });
  }

  saveUrl() {
    if (this.baseUrl.invalid) return;
    this.testSubscription?.unsubscribe();
    this.draftConnected.set(null);
    const previous = this.config.baseUrl();
    this.config.setBaseUrl(this.baseUrl.value);
    if (previous === this.config.baseUrl()) this.connection.check();
  }

  setTheme(value: string) {
    this.theme.set(value); localStorage.setItem('local-llm-theme', value); this.applyTheme(value);
  }

  private applyTheme(value: string) {
    document.documentElement.classList.toggle('dark', value === 'dark');
  }

  setStream(value: string) {
    this.stream.set(value); localStorage.setItem('local-llm-stream', value === 'stream' ? 'true' : 'false');
  }
}
