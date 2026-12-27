import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiConfigService } from '../config/api-config.service';
import { ConnectionService } from './connection.service';
import { ModelStoreService } from './model-store.service';
import { SettingsPageComponent } from '../../features/settings/pages/settings-page.component';

describe('connection and model configuration', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  });

  it('cancels old checks and model discovery when the URL changes', () => {
    const config = TestBed.inject(ApiConfigService);
    const connection = TestBed.inject(ConnectionService);
    const models = TestBed.inject(ModelStoreService);
    const http = TestBed.inject(HttpTestingController);
    const oldHealth = http.expectOne(config.resolve(config.routes.health));
    const oldModels = http.expectOne(config.resolve(config.routes.models));
    config.setBaseUrl('https://new.example');
    expect(oldHealth.cancelled).toBe(true);
    expect(oldModels.cancelled).toBe(true);
    expect(connection.connected()).toBe(false);
    expect(models.models()).toEqual([]);
    http.expectOne('https://new.example/api/ollama/health').flush({});
    http.expectOne('https://new.example/api/ollama/models').flush({ models: [{ name: 'new-model' }] });
    expect(connection.connected()).toBe(true);
    expect(models.selectedModel()).toBe('new-model');
    config.setBaseUrl('https://other.example');
    expect(models.selectedModel()).toBe('');
    expect(models.models()).toEqual([]);
    http.expectOne('https://other.example/api/ollama/health').flush('offline', { status: 503, statusText: 'Unavailable' });
    http.expectOne('https://other.example/api/ollama/models').flush({ models: [] });
    expect(connection.connected()).toBe(false);
    http.verify();
  });

  it('tests an unsaved URL without changing the sidebar connection', () => {
    const fixture = TestBed.createComponent(SettingsPageComponent);
    const settings = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    const config = TestBed.inject(ApiConfigService);
    http.expectOne(config.resolve(config.routes.health)).flush({});
    http.expectOne(config.resolve(config.routes.models)).flush({ models: [] });
    const saved = config.baseUrl();
    settings.baseUrl.setValue('https://draft.example/');
    settings.test();
    http.expectOne('https://draft.example/api/ollama/health').flush('offline', { status: 503, statusText: 'Unavailable' });
    expect(settings.connected()).toBe(false);
    expect(settings.connection.connected()).toBe(true);
    expect(config.baseUrl()).toBe(saved);
    http.verify();
  });
});
