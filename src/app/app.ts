import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from './layout/sidebar/sidebar.component';
import { OllamaApiService } from './core/services/ollama-api.service';

@Component({
  imports: [RouterOutlet, SidebarComponent],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly sidebarOpen = signal(false);
  protected readonly connected = signal(false);
  private readonly api = inject(OllamaApiService);

  constructor() {
    this.testConnection();
  }

  testConnection() {
    this.api.health().subscribe({
      next: () => this.connected.set(true),
      error: () => this.connected.set(false),
    });
  }
}
