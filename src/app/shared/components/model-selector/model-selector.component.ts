import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ModelInfo } from '../../../core/models/api.models';
import { ModelStoreService } from '../../../core/services/model-store.service';

@Component({
  selector: 'app-model-selector',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="model-selector">
      <label for="model-select">Model</label>
      <div class="select-row">
        <select
          id="model-select"
          [disabled]="store.loading() || store.availableNames().length === 0"
          [ngModel]="store.selectedModel()"
          (ngModelChange)="select($event)"
        >
          @if (store.loading()) {
            <option value="" selected>Loading models...</option>
          } @else if (store.availableNames().length === 0) {
            <option value="" selected>No models available</option>
          } @else {
            @for (name of store.availableNames(); track name) {
              <option [value]="name">{{ name }}</option>
            }
          }
        </select>
        <button class="icon-button" type="button" (click)="refresh()" [disabled]="store.loading()" aria-label="Refresh models">
          <span [class.spinning]="store.loading()">↻</span>
        </button>
      </div>
      @if (store.error(); as error) {
        <p class="field-error">{{ error }}</p>
      }
    </div>
  `,
  styles: [`
    .model-selector { min-width: 220px; }
    label { display:block; margin-bottom:.45rem; font-size:.78rem; font-weight:700; color:var(--muted); }
    .select-row { display:flex; gap:.5rem; }
    select { width:100%; height:42px; border:1px solid var(--border); border-radius:10px; background:var(--surface); color:var(--text); padding:0 2.5rem 0 .75rem; }
    .icon-button { width:42px; height:42px; border:1px solid var(--border); border-radius:10px; background:var(--surface); color:var(--text); cursor:pointer; }
    .field-error { color:var(--danger); font-size:.78rem; margin:.4rem 0 0; }
    .spinning { display:block; animation:spin 1s linear infinite; }
    @keyframes spin { to { transform:rotate(360deg); } }
  `],
})
export class ModelSelectorComponent {
  readonly store = inject(ModelStoreService);
  @Input() selectedModel = '';
  @Output() selectedModelChange = new EventEmitter<string>();

  select(name: string) {
    this.store.select(name);
    this.selectedModelChange.emit(name);
  }

  refresh() {
    this.store.refresh();
  }
}
