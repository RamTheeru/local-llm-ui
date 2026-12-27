import { TestBed } from '@angular/core/testing';
import { ApiConfigService } from './api-config.service';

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
});
