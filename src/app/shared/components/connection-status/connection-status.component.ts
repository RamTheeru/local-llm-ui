import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-connection-status',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="status" [class.online]="connected"><i></i>{{ connected ? 'API connected' : 'API offline' }}</span>`,
  styles: [`.status { display:inline-flex; align-items:center; gap:.5rem; color:var(--muted); font-size:.78rem; } i { width:8px;height:8px;border-radius:50%;background:var(--danger); } .online i { background:#22c55e; }`],
})
export class ConnectionStatusComponent {
  @Input() connected = false;
}
