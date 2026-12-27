import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'generate' },
  { path: 'generate', loadComponent: () => import('./features/generate/pages/generate-page.component').then((m) => m.GeneratePageComponent) },
  { path: 'chat', loadComponent: () => import('./features/chat/pages/chat-page.component').then((m) => m.ChatPageComponent) },
  { path: 'vision', loadComponent: () => import('./features/vision/pages/vision-page.component').then((m) => m.VisionPageComponent) },
  { path: 'settings', loadComponent: () => import('./features/settings/pages/settings-page.component').then((m) => m.SettingsPageComponent) },
  { path: '**', redirectTo: 'generate' },
];
