import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { OllamaApiService } from '../../../core/services/ollama-api.service';
import { ResponseNormalizerService } from '../../../core/services/response-normalizer.service';
import { ModelStoreService } from '../../../core/services/model-store.service';
import { VisionRequest } from '../../../core/models/api.models';
import { ModelSelectorComponent } from '../../../shared/components/model-selector/model-selector.component';
import { ThinkingPanelComponent, ResponseStatus } from '../../../shared/components/thinking-panel/thinking-panel.component';
import { ResponseViewerComponent } from '../../../shared/components/response-viewer/response-viewer.component';
import { ErrorMessageComponent } from '../../../shared/components/error-message/error-message.component';

@Component({
  selector: 'app-vision-page',
  standalone: true,
  imports: [ReactiveFormsModule, ModelSelectorComponent, ThinkingPanelComponent, ResponseViewerComponent, ErrorMessageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="workspace">
      <header class="page-header"><div><p>Workspace</p><h1>Vision</h1></div><app-model-selector /></header>
      <div class="vision-grid">
        <section class="panel">
          <div class="panel-heading"><div><span>01</span><h2>Image</h2></div>@if (preview()) { <button type="button" class="text-button" (click)="removeImage()">Remove</button> }</div>
          <input #fileInput type="file" accept="image/png,image/jpeg,image/webp" hidden (change)="onFile($event)" />
          @if (preview()) {
            <div class="image-preview"><img [src]="preview()" alt="Selected upload preview" /><div><strong>{{ fileName() }}</strong><small>{{ fileSize() }}</small><button type="button" (click)="fileInput.click()">Replace</button></div></div>
          } @else {
            <button class="dropzone" type="button" (click)="fileInput.click()" (dragover)="prevent($event)" (drop)="drop($event)">
              <span>⇧</span><strong>Drop an image here</strong><small>or click to browse · PNG, JPEG, WebP · 10 MB max</small>
            </button>
          }
          <div class="prompt-area"><label for="vision-prompt">Question or instruction</label><textarea id="vision-prompt" [formControl]="prompt" rows="5" maxlength="10000" placeholder="What would you like to know about this image?"></textarea></div>
          @if (!supportsSelectedVision()) { <app-error-message [message]="visionHint()" [retryable]="false" /> }
          <button class="primary-button" type="button" (click)="submit()" [disabled]="loading() || !preview() || prompt.invalid || !supportsSelectedVision()">Analyze image</button>
        </section>
        <section class="panel response-panel">
          <div class="panel-heading"><div><span>02</span><h2>Analysis</h2></div></div>
          <app-error-message [message]="error()" [errorId]="errorId()" [retryable]="false" />
          @if (!response() && !loading()) {
            <div class="empty-state"><div>◎</div><h3>Waiting for an image</h3><p>Your visual analysis will appear here.</p></div>
          } @else {
            @if (thinking() || loading()) { <app-thinking-panel [status]="status()" [thinking]="thinking()" /> }
            @if (response()) { <div class="answer-label">Result</div><app-response-viewer [content]="response()" /> }
            @else if (loading()) { <div class="response-skeleton"><span></span><span></span><span></span></div> }
          }
        </section>
      </div>
    </div>
  `,
  styles: [`
    .workspace { max-width:1320px;margin:auto; }.page-header { display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:1rem; }.page-header app-model-selector { min-width:260px; }.page-header p { margin:0;color:var(--accent);font-size:.72rem;font-weight:800;text-transform:uppercase; }.page-header h1 { margin:.15rem 0 0;font-size:1.75rem; }.vision-grid { display:grid;grid-template-columns:minmax(300px,.85fr) minmax(420px,1.15fr);gap:1rem; }.panel { background:var(--surface);border:1px solid var(--border);border-radius:16px;box-shadow:var(--shadow-small);min-height:560px;overflow:hidden; }.panel-heading { height:62px;padding:0 1rem;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--border); }.panel-heading>div { display:flex;align-items:center;gap:.65rem; }.panel-heading span { color:var(--accent);border:1px solid var(--border);border-radius:7px;padding:.25rem .35rem;font-size:.72rem;font-weight:800; }.panel-heading h2 { font-size:1rem;margin:0; }.text-button { border:0;background:transparent;color:var(--accent);font-weight:700;cursor:pointer; }
    .dropzone { width:calc(100% - 2rem);height:250px;margin:1rem;display:grid;place-content:center;gap:.35rem;text-align:center;border:1.5px dashed var(--border);border-radius:13px;background:var(--surface-soft);color:var(--text);cursor:pointer; }.dropzone span { width:42px;height:42px;border-radius:12px;display:grid;place-items:center;margin:auto;background:var(--surface);border:1px solid var(--border); }.dropzone small { color:var(--muted); }.image-preview { height:250px;margin:1rem;display:grid;grid-template-columns:minmax(0,1fr) 170px;border:1px solid var(--border);border-radius:13px;overflow:hidden;background:var(--surface-soft); }.image-preview img { width:100%;height:250px;object-fit:cover; }.image-preview div { display:flex;flex-direction:column;justify-content:center;padding:1rem; }.image-preview small { color:var(--muted);margin:.3rem 0 1rem; }.image-preview button { height:36px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text);cursor:pointer; }.prompt-area { padding:0 1rem; }.prompt-area label { display:block;margin-bottom:.45rem;font-size:.78rem;font-weight:700;color:var(--muted); }.prompt-area textarea { width:100%;border:1px solid var(--border);border-radius:11px;resize:vertical;background:var(--surface-soft);color:var(--text);padding:.75rem; }.panel>app-error-message { display:block;margin:.75rem 1rem 0; }.primary-button { width:calc(100% - 2rem);height:46px;margin:1rem;border:0;border-radius:11px;background:var(--text);color:var(--surface);font-weight:800;cursor:pointer; }.primary-button:disabled { opacity:.45;cursor:not-allowed; }
    .response-panel app-error-message,.response-panel app-thinking-panel,.response-panel app-response-viewer { display:block;margin:.75rem 1rem 0; }.empty-state { height:430px;display:grid;place-content:center;text-align:center;color:var(--muted); }.empty-state div { width:48px;height:48px;border-radius:14px;background:var(--surface-soft);display:grid;place-items:center;margin:auto;color:var(--accent); }.empty-state h3 { color:var(--text);margin:.8rem 0 .25rem; }.empty-state p { margin:0; }.answer-label { margin:1rem 1rem 0;color:var(--muted);font-size:.72rem;font-weight:800;text-transform:uppercase; }.response-skeleton { display:grid;gap:.5rem;padding:1.1rem; }.response-skeleton span { height:10px;border-radius:6px;background:var(--border); }.response-skeleton span:nth-child(2){width:85%}.response-skeleton span:nth-child(3){width:60%}
    @media(max-width:900px){.vision-grid{grid-template-columns:1fr}.panel{min-height:480px}} @media(max-width:600px){.page-header{align-items:flex-start;flex-direction:column;gap:.75rem}.page-header app-model-selector{width:100%}.image-preview{grid-template-columns:1fr 140px}}
  `],
})
export class VisionPageComponent {
  readonly modelStore = inject(ModelStoreService);
  private readonly api = inject(OllamaApiService);
  private readonly normalizer = inject(ResponseNormalizerService);
  private readonly destroyRef = inject(DestroyRef);
  readonly prompt = new FormControl('', { nonNullable: true, validators: [Validators.required] });
  readonly preview = signal('');
  readonly fileName = signal('');
  readonly fileSize = signal('');
  readonly response = signal('');
  readonly thinking = signal('');
  readonly error = signal('');
  readonly errorId = signal('');
  readonly loading = signal(false);
  readonly status = signal<ResponseStatus>('idle');
  private base64 = '';
  private reader?: FileReader;
  private subscription?: Subscription;

  constructor() { this.destroyRef.onDestroy(() => this.subscription?.unsubscribe()); }

  supportsSelectedVision(): boolean {
    const name = this.modelStore.selectedModel();
    if (!name) return false;
    const model = this.modelStore.models().find((item) => this.modelStore.modelName(item) === name);
    return this.modelStore.supportsVision(model);
  }

  visionHint(): string {
    const name = this.modelStore.selectedModel();
    return name
      ? 'This model may not support image understanding. Please select a vision-capable model.'
      : 'Select an available model before analyzing an image.';
  }

  prevent(event: Event) { event.preventDefault(); }

  drop(event: DragEvent) {
    event.preventDefault();
    const file = event.dataTransfer?.files[0];
    if (file) this.setFile(file);
  }

  onFile(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) this.setFile(file);
  }

  private setFile(file: File) {
    this.removeImage();
    this.error.set('');
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      this.error.set('Unsupported image format. Please select a PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.error.set('The selected image exceeds the 10 MB size limit.');
      return;
    }
    this.fileName.set(file.name);
    this.fileSize.set(`${(file.size / 1024 / 1024).toFixed(2)} MB`);
    const reader = new FileReader();
    this.reader = reader;
    reader.onload = () => {
      if (this.reader !== reader) return;
      const result = String(reader.result || '');
      this.preview.set(result);
      this.base64 = result.includes(',') ? result.split(',')[1] : result;
    };
    reader.readAsDataURL(file);
  }

  removeImage() {
    const reader = this.reader;
    this.reader = undefined;
    if (reader?.readyState === FileReader.LOADING) reader.abort();
    this.preview.set(''); this.fileName.set(''); this.fileSize.set(''); this.base64 = '';
  }

  submit() {
    if (!this.preview() || this.prompt.invalid || !this.supportsSelectedVision() || this.loading()) return;
    this.subscription?.unsubscribe();
    this.loading.set(true); this.status.set('loading'); this.error.set('');
    this.response.set(''); this.thinking.set('');
    const request: VisionRequest = {
      prompt: this.prompt.value.trim(),
      imageBase64: this.base64,
      model: this.modelStore.selectedModel(),
      stream: localStorage.getItem('local-llm-stream') !== 'false',
    };
    if (request.stream) {
      this.subscription = this.api.streamVision(request).subscribe({
        next: (chunk) => {
          this.status.set(chunk.done ? 'completed' : 'generating');
          if (chunk.thinkingText) this.thinking.update((value) => value + chunk.thinkingText);
          if (chunk.finalText) this.response.update((value) => value + chunk.finalText);
        },
        error: (error: Error & { errorId?: string }) => this.fail(error),
        complete: () => { this.loading.set(false); this.status.set('completed'); },
      });
    } else {
      this.api.vision(request).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (payload) => {
          const normalized = this.normalizer.normalize(payload);
          this.thinking.set(normalized.thinkingText); this.response.set(normalized.finalText);
          this.loading.set(false); this.status.set('completed');
        },
        error: (error: Error & { errorId?: string }) => this.fail(error),
      });
    }
  }

  private fail(error: Error & { errorId?: string }) {
    this.loading.set(false); this.status.set('error'); this.error.set(error.message); this.errorId.set(error.errorId || '');
  }
}
