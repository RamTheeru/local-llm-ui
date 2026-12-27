import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ConnectionStatusComponent } from '../../shared/components/connection-status/connection-status.component';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, ConnectionStatusComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="sidebar" [class.open]="open">
      <a class="brand" routerLink="/generate" (click)="close.emit()">
        <span class="logo">A</span>
        <span><strong>Aurora AI</strong><small>Local workspace</small></span>
      </a>
      <nav aria-label="Primary navigation">
        <a routerLink="/generate" routerLinkActive="active" (click)="close.emit()"><span>G</span>Generate</a>
        <a routerLink="/chat" routerLinkActive="active" (click)="close.emit()"><span>C</span>Chat</a>
        <a routerLink="/vision" routerLinkActive="active" (click)="close.emit()"><span>V</span>Vision</a>
      </nav>
      <div class="sidebar-footer">
        <app-connection-status [connected]="connected" />
        <a routerLink="/settings" routerLinkActive="active" (click)="close.emit()"><span>⚙</span>Settings</a>
      </div>
    </aside>
  `,
  styles: [`
    .sidebar { width:244px; height:100dvh; padding:1rem .75rem; border-right:1px solid var(--border); background:var(--sidebar); display:flex; flex-direction:column; position:fixed; z-index:30; }
    .brand { height:56px; display:flex; align-items:center; gap:.75rem; color:var(--text); text-decoration:none; padding:.25rem .5rem; }
    .brand > span:last-child { display:grid; }.brand small { color:var(--muted); margin-top:.12rem; }
    .logo { width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:var(--text);color:var(--surface);font-weight:800; }
    nav { display:grid; gap:.35rem; margin-top:.75rem; } nav a, .sidebar-footer a { display:flex;align-items:center;gap:.7rem;height:44px;padding:0 .75rem;border-radius:10px;color:var(--muted);text-decoration:none;font-weight:650; }
    nav a span, .sidebar-footer a span { width:25px;height:25px;border:1px solid var(--border);border-radius:7px;display:grid;place-items:center;font-size:.72rem;background:var(--surface); }
    nav a.active, .sidebar-footer a.active { color:var(--text); background:var(--surface); box-shadow:var(--shadow-small); }
    .sidebar-footer { margin-top:auto; display:grid; gap:.75rem; }.sidebar-footer app-connection-status { padding:.25rem .75rem; }
    @media (max-width:760px) { .sidebar { transform:translateX(-100%); visibility:hidden; transition:transform .2s ease; box-shadow:var(--shadow); } .sidebar.open { transform:translateX(0); visibility:visible; } }
  `],
})
export class SidebarComponent {
  @Input() open = false;
  @Input() connected = false;
  @Output() close = new EventEmitter<void>();
}
