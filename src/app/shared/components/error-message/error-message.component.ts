import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-error-message',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (message) {
      <div class="error" role="alert">
        <span class="icon">!</span>
        <div>
          <strong>{{ message }}</strong>
          @if (errorId) { <small>Error ID: {{ errorId }}</small> }
        </div>
        @if (retryable) { <button type="button" (click)="retry.emit()">Try again</button> }
      </div>
    }
  `,
  styles: [`
    .error { display:flex; align-items:center; gap:.75rem; border:1px solid color-mix(in srgb,var(--danger) 35%,var(--border)); background:color-mix(in srgb,var(--danger) 8%,var(--surface)); border-radius:12px; padding:.75rem; color:var(--text); }
    .icon { flex:none; display:grid; place-items:center; width:28px; height:28px; border-radius:50%; background:var(--danger); color:white; font-weight:800; }
    div { display:grid; gap:.15rem; }.error small { color:var(--muted); }
    button { margin-left:auto; border:0; background:transparent; color:var(--accent); font-weight:700; cursor:pointer; }
  `],
})
export class ErrorMessageComponent {
  @Input() message = '';
  @Input() errorId = '';
  @Input() retryable = false;
  @Output() retry = new EventEmitter<void>();
}
