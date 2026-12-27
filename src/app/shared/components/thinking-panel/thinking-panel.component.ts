import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { ResponseViewerComponent } from '../response-viewer/response-viewer.component';

export type ResponseStatus = 'idle' | 'loading' | 'thinking' | 'generating' | 'completed' | 'error' | 'cancelled';

@Component({
  selector: 'app-thinking-panel',
  standalone: true,
  imports: [ResponseViewerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <details class="thinking-panel" [open]="status === 'thinking' || status === 'loading'">
      <summary>
        <span class="thinking-dot" [class.active]="status === 'thinking' || status === 'loading'"></span>
        <span>{{ label }}</span>
        @if (thinking) { <span class="count">{{ thinking.length }} chars</span> }
      </summary>
      @if (thinking) {
        <app-response-viewer [content]="thinking" [compact]="true" />
      } @else if (status === 'loading' || status === 'thinking' || status === 'generating') {
        <div class="processing"><span></span><span></span><span></span> Processing response</div>
      } @else {
        <p class="neutral">No thinking metadata was returned.</p>
      }
    </details>
  `,
  styles: [`
    .thinking-panel { border:1px solid var(--border); border-radius:12px; background:var(--surface-soft); margin-bottom:.75rem; }
    summary { list-style:none; cursor:pointer; padding:.75rem .9rem; display:flex; align-items:center; gap:.55rem; font-size:.82rem; font-weight:700; }
    summary::-webkit-details-marker { display:none; }
    .thinking-dot { width:8px; height:8px; border-radius:50%; background:var(--muted); }
    .thinking-dot.active { background:var(--accent); animation:pulse 1.2s ease-in-out infinite; }
    .count { margin-left:auto; color:var(--muted); font-weight:500; }
    app-response-viewer { display:block; border-top:1px solid var(--border); }
    .processing { display:flex; align-items:center; gap:.35rem; padding:.8rem .9rem; color:var(--muted); font-size:.82rem; }
    .processing span { width:5px; height:5px; border-radius:50%; background:var(--accent); animation:bounce 1s infinite alternate; }
    .processing span:nth-child(2) { animation-delay:.15s; }.processing span:nth-child(3) { animation-delay:.3s; }
    .neutral { margin:0; padding:.8rem .9rem; color:var(--muted); border-top:1px solid var(--border); font-size:.82rem; }
    @keyframes pulse { 50% { box-shadow:0 0 0 5px color-mix(in srgb,var(--accent) 18%,transparent); } }
    @keyframes bounce { to { transform:translateY(-4px); opacity:.45; } }
  `],
})
export class ThinkingPanelComponent {
  @Input() status: ResponseStatus = 'idle';
  @Input() thinking = '';
  @Input() label = 'Thinking';
}
