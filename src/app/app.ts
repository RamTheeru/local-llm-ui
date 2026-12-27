import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from './layout/sidebar/sidebar.component';
import { ConnectionService } from './core/services/connection.service';

@Component({
  imports: [RouterOutlet, SidebarComponent],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly sidebarOpen = signal(false);
  protected readonly connection = inject(ConnectionService);

  constructor() {
    document.documentElement.classList.toggle('dark', localStorage.getItem('local-llm-theme') === 'dark');
  }
}
