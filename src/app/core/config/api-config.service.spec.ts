import { TestBed } from '@angular/core/testing';
import { ApiConfigService } from './api-config.service';
import { environment } from '../../../environments/environment';

describe('ApiConfigService', () => {
  beforeEach(() => localStorage.clear());

  it('resolves centralized routes', () => {
    TestBed.configureTestingModule({});
    const service = TestBed.inject(ApiConfigService);
    expect(service.resolve(service.routes.generate)).toContain('/api/ollama/generate');
  });

  it('persists and normalizes a runtime base URL', () => {
    TestBed.configureTestingModule({});
    const service = TestBed.inject(ApiConfigService);
    service.setBaseUrl('https://example.test/');
    expect(service.baseUrl()).toBe('https://example.test');
    expect(service.resolve('/api/ollama/health')).toBe('https://example.test/api/ollama/health');
  });

  it('preserves a same-origin override when the configured default is absolute', () => {
    const original = environment.apiBaseUrl;
    environment.apiBaseUrl = 'https://example.test';
    try {
      const service = new ApiConfigService();
      service.setBaseUrl('');
      expect(new ApiConfigService().resolve('/api/ollama/health')).toBe('/api/ollama/health');
    } finally {
      environment.apiBaseUrl = original;
    }
  });
});
