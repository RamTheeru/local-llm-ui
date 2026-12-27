import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { OllamaApiService } from '../../../core/services/ollama-api.service';
import { ResponseNormalizerService } from '../../../core/services/response-normalizer.service';
import { ModelStoreService } from '../../../core/services/model-store.service';
import { ChatMessage, ChatRequest } from '../../../core/models/api.models';
import { ModelSelectorComponent } from '../../../shared/components/model-selector/model-selector.component';
import { ThinkingPanelComponent, ResponseStatus } from '../../../shared/components/thinking-panel/thinking-panel.component';
import { ResponseViewerComponent } from '../../../shared/components/response-viewer/response-viewer.component';
import { ErrorMessageComponent } from '../../../shared/components/error-message/error-message.component';

interface ChatMessageView {
  role: 'user' | 'assistant';
  content: string;
  thinking?: string;
  timestamp: Date;
  status?: ResponseStatus;
  metadata?: Record<string, unknown>;
}

@Component({
  selector: 'app-chat-page',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe, ModelSelectorComponent, ThinkingPanelComponent, ResponseViewerComponent, ErrorMessageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="chat-layout">
      <aside class="conversation-panel">
        <div class="conversation-heading"><h2>Conversations</h2><button type="button" (click)="newConversation()" aria-label="New conversation">+</button></div>
        <button class="conversation active" type="button"><span>Current conversation</span><small>{{ messages().length }} messages</small></button>
      </aside>
      <section class="chat-workspace">
        <header class="chat-header"><div><p>Workspace</p><h1>Chat</h1></div><app-model-selector /></header>
        <div class="messages" #messagesContainer>
          @if (messages().length === 0) {
            <div class="chat-empty"><div>AI</div><h2>Start a conversation</h2><p>Choose a model and ask a question.</p></div>
          }
          @for (message of messages(); track $index) {
            <article class="message" [class.user]="message.role === 'user'">
              <div class="avatar">{{ message.role === 'user' ? 'You' : 'AI' }}</div>
              <div class="bubble">
                <div class="message-meta"><strong>{{ message.role === 'user' ? 'You' : 'Assistant' }}</strong><time>{{ message.timestamp | date:'shortTime' }}</time></div>
                @if (message.role === 'assistant' && (message.thinking || message.status === 'loading')) {
                  <app-thinking-panel [status]="message.status || 'idle'" [thinking]="message.thinking || ''" />
                }
                @if (message.content) { <app-response-viewer [content]="message.content" /> }
                @if (message.status === 'loading') { <div class="typing"><span></span><span></span><span></span></div> }
              </div>
            </article>
          }
        </div>
        <footer class="composer">
          <app-error-message [message]="error()" [errorId]="errorId()" [retryable]="false" />
          <div class="composer-box">
            <textarea [formControl]="input" rows="2" placeholder="Message Aurora AI..." aria-label="Chat message" (keydown.enter)="handleEnter($event)"></textarea>
            @if (loading()) { <button class="send stop" type="button" (click)="stop()">Stop</button> }
            @else { <button class="send" type="button" (click)="send()" [disabled]="input.invalid || !canSend()">Send</button> }
          </div>
        </footer>
      </section>
    </div>
  `,
  styles: [`
    .chat-layout { height:calc(100dvh - 2.5rem);display:grid;grid-template-columns:220px 1fr;max-width:1320px;margin:auto;border:1px solid var(--border);border-radius:16px;overflow:hidden;background:var(--surface);box-shadow:var(--shadow-small); }
    .conversation-panel { border-right:1px solid var(--border);background:var(--sidebar);padding:.75rem; }.conversation-heading { height:62px;display:flex;align-items:center;justify-content:space-between;padding:0 .25rem; }.conversation-heading h2 { font-size:.9rem;margin:0; }.conversation-heading button { width:34px;height:34px;border:1px solid var(--border);border-radius:9px;background:var(--surface);color:var(--text);cursor:pointer;font-size:1.1rem; }.conversation { width:100%;border:0;border-radius:10px;padding:.75rem;text-align:left;background:transparent;color:var(--text); }.conversation.active { background:var(--surface);box-shadow:var(--shadow-small); }.conversation span,.conversation small { display:block; }.conversation small { color:var(--muted);margin-top:.25rem; }
    .chat-workspace { min-width:0;display:grid;grid-template-rows:62px minmax(0,1fr) auto; }.chat-header { display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--border);padding:.5rem 1rem; }.chat-header p { margin:0;color:var(--muted);font-size:.68rem;text-transform:uppercase;font-weight:800;letter-spacing:.08em; }.chat-header h1 { margin:.1rem 0 0;font-size:1.35rem; }.chat-header app-model-selector { min-width:220px; }
    .messages { overflow-y:auto;padding:1.25rem;scroll-behavior:smooth; }.chat-empty { height:100%;display:grid;place-content:center;text-align:center;color:var(--muted); }.chat-empty div { width:48px;height:48px;border-radius:14px;background:var(--text);color:var(--surface);display:grid;place-items:center;margin:auto;font-weight:800; }.chat-empty h2 { color:var(--text);margin:.8rem 0 .25rem; }.chat-empty p { margin:0; }
    .message { display:flex;gap:.65rem;margin-bottom:1.25rem; }.message.user { flex-direction:row-reverse; }.avatar { flex:none;width:32px;height:32px;border-radius:9px;background:var(--surface-soft);border:1px solid var(--border);display:grid;place-items:center;font-size:.62rem;font-weight:800; }.message.user .avatar { background:var(--text);color:var(--surface); }.bubble { max-width:78%; }.message-meta { display:flex;gap:.5rem;align-items:center;margin-bottom:.35rem;font-size:.72rem;color:var(--muted); }.message-meta time { opacity:.8; }.bubble app-response-viewer { display:block;border:1px solid var(--border);border-radius:12px;background:var(--surface-soft); }.message.user .bubble app-response-viewer { background:var(--text);color:var(--surface);border-color:var(--text); }.bubble app-thinking-panel { display:block;margin-bottom:.45rem; }
    .composer { border-top:1px solid var(--border);padding:.75rem 1rem 1rem; }.composer app-error-message { display:block;margin-bottom:.5rem; }.composer-box { display:flex;align-items:flex-end;gap:.5rem;border:1px solid var(--border);border-radius:13px;padding:.55rem;background:var(--surface); }.composer textarea { flex:1;border:0;outline:0;resize:none;color:var(--text);background:transparent;padding:.4rem; }.send { height:38px;border:0;border-radius:9px;padding:0 .85rem;background:var(--text);color:var(--surface);font-weight:800;cursor:pointer; }.send:disabled { opacity:.45; }.send.stop { background:var(--danger); }
    .typing { display:flex;gap:.25rem;margin:.5rem 0 0; }.typing span { width:5px;height:5px;border-radius:50%;background:var(--accent);animation:bounce 1s infinite alternate; }.typing span:nth-child(2){animation-delay:.15s}.typing span:nth-child(3){animation-delay:.3s}@keyframes bounce{to{transform:translateY(-3px);opacity:.4}}
    @media(max-width:900px){.chat-layout{grid-template-columns:1fr}.conversation-panel{display:none}.chat-layout{height:calc(100dvh - 112px)}} @media(max-width:600px){.chat-layout{border-radius:10px}.bubble{max-width:88%}.chat-header app-model-selector{min-width:180px}.messages{padding:.75rem}}
  `],
})
export class ChatPageComponent {
  readonly modelStore = inject(ModelStoreService);
  private readonly api = inject(OllamaApiService);
  private readonly normalizer = inject(ResponseNormalizerService);
  private readonly destroyRef = inject(DestroyRef);
  readonly messages = signal<ChatMessageView[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly errorId = signal('');
  readonly input = new FormControl('', { nonNullable: true, validators: [Validators.required] });
  private subscription?: Subscription;

  constructor() { this.destroyRef.onDestroy(() => this.subscription?.unsubscribe()); }

  canSend() {
    return this.modelStore.availableNames().includes(this.modelStore.selectedModel());
  }

  newConversation() {
    this.subscription?.unsubscribe();
    this.loading.set(false); this.messages.set([]); this.error.set('');
  }

  handleEnter(event: Event) {
    const keyboard = event as KeyboardEvent;
    if (keyboard.key === 'Enter' && !keyboard.shiftKey) {
      keyboard.preventDefault();
      this.send();
    }
  }

  send() {
    const content = this.input.value.trim();
    if (!content || !this.canSend() || this.loading()) return;
    this.error.set('');
    this.messages.update((items) => [...items, { role: 'user', content, timestamp: new Date() }]);
    const assistant: ChatMessageView = { role: 'assistant', content: '', thinking: '', timestamp: new Date(), status: 'loading' };
    this.messages.update((items) => [...items, assistant]);
    this.input.setValue(''); this.loading.set(true);
    const history: ChatMessage[] = this.messages()
      .filter((item) => item.role === 'user' || item.content)
      .map((item) => ({ role: item.role, content: item.content }));
    const stream = localStorage.getItem('local-llm-stream') !== 'false';
    const request: ChatRequest = { model: this.modelStore.selectedModel(), messages: history, stream, responseFormat: 'text' };
    if (stream) {
      this.subscription = this.api.streamChat(request).subscribe({
        next: (chunk) => this.updateAssistant(chunk.finalText, chunk.thinkingText, chunk.done ? 'completed' : 'generating'),
        error: (error: Error & { errorId?: string }) => this.fail(error),
        complete: () => this.loading.set(false),
      });
    } else {
      this.subscription = this.api.chat(request).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (payload) => {
          const normalized = this.normalizer.normalize(payload);
          this.updateAssistant(normalized.finalText, normalized.thinkingText, 'completed');
          this.loading.set(false);
        },
        error: (error: Error & { errorId?: string }) => this.fail(error),
      });
    }
  }

  private updateAssistant(content: string, thinking: string, status: ResponseStatus) {
    this.messages.update((items) => {
      const copy = [...items];
      const index = copy.length - 1;
      if (index >= 0 && copy[index].role === 'assistant') {
        copy[index] = {
          ...copy[index],
          content: content ? copy[index].content + content : copy[index].content,
          thinking: thinking ? (copy[index].thinking || '') + thinking : copy[index].thinking,
          status,
        };
      }
      return copy;
    });
  }

  stop() {
    this.subscription?.unsubscribe(); this.loading.set(false);
    this.messages.update((items) => {
      const copy = [...items]; const last = copy.at(-1);
      if (last?.role === 'assistant') copy[copy.length - 1] = { ...last, status: 'cancelled' };
      return copy;
    });
  }

  private fail(error: Error & { errorId?: string }) {
    this.updateAssistant('', '', 'error');
    this.loading.set(false); this.error.set(error.message); this.errorId.set(error.errorId || '');
  }
}
