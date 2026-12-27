import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import DOMPurify from 'dompurify';
import { marked } from 'marked';

@Component({
  selector: 'app-response-viewer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="response" [class.compact]="compact">
      @if (content) {
        <div class="markdown" [innerHTML]="renderedHtml"></div>
      } @else {
        <p class="empty">{{ emptyText }}</p>
      }
    </div>
  `,
  styles: [`
    .response { min-height:0; }
    .markdown { white-space:normal; word-break:break-word; margin:0; line-height:1.7; }
    .compact .markdown { font-size:.82rem; color:var(--muted); padding:.8rem .9rem; }
    .response:not(.compact) .markdown { padding:1.1rem; }
    .markdown :first-child { margin-top:0; }.markdown :last-child { margin-bottom:0; }
    .markdown pre { overflow:auto;padding:.8rem;border-radius:8px;background:var(--surface-soft);white-space:pre; }
    .markdown code { font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.88em; }
    .empty { margin:0; padding:1.1rem; color:var(--muted); }
  `],
})
export class ResponseViewerComponent {
  private _content = '';
  renderedHtml = '';

  @Input()
  set content(value: string) {
    this._content = value || '';
    const parsed = marked.parse(this._content, { async: false });
    this.renderedHtml = DOMPurify.sanitize(typeof parsed === 'string' ? parsed : '');
  }
  get content(): string {
    return this._content;
  }
  @Input() compact = false;
  @Input() emptyText = 'No response yet.';
}
