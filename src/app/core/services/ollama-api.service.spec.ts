import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, vi } from 'vitest';
import { OllamaApiService } from './ollama-api.service';

describe('streaming service errors', () => {
  const request = { prompt: 'hello', model: 'model', stream: true };
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideHttpClient()] }));
  afterEach(() => vi.unstubAllGlobals());

  it('preserves HTTP error details', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ message: 'Unavailable', errorId: 'id-1', code: 'offline' }),
      { status: 503 },
    )));
    await expect(firstValueFrom(TestBed.inject(OllamaApiService).streamGenerate(request)))
      .rejects.toMatchObject({ message: 'Unavailable', status: 503, errorId: 'id-1', code: 'offline' });
  });

  it('reports an error record instead of an empty successful chunk', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
      '{"error":"model not found","errorId":"id-2","code":"missing"}\n',
      { status: 200 },
    )));
    await expect(firstValueFrom(TestBed.inject(OllamaApiService).streamGenerate(request)))
      .rejects.toMatchObject({ message: 'model not found', errorId: 'id-2', code: 'missing' });
  });
});
