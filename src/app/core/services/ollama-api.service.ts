import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../config/api-config.service';
import { FriendlyError } from '../interceptors/error.interceptor';
import { ChatRequest, GenerateRequest, ModelInfo, NormalizedStreamChunk, VisionRequest } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class OllamaApiService {
  private readonly http = inject(HttpClient);
  readonly config = inject(ApiConfigService);

  health(baseUrl = this.config.baseUrl()): Observable<unknown> {
    return this.http.get(`${baseUrl.trim().replace(/\/$/, '')}${this.config.routes.health}`);
  }

  listModels(): Observable<{ models: ModelInfo[] } | ModelInfo[] | { [key: string]: unknown }> {
    return this.http.get<{ models: ModelInfo[] } | ModelInfo[] | { [key: string]: unknown }>(
      this.config.resolve(this.config.routes.models),
    );
  }

  modelInfo(modelName: string): Observable<ModelInfo> {
    return this.http.get<ModelInfo>(
      this.config.resolve(`${this.config.routes.model}/${encodeURIComponent(modelName)}`),
    );
  }

  generate(request: GenerateRequest): Observable<unknown> {
    return this.http.post(this.config.resolve(this.config.routes.generate), request);
  }

  chat(request: ChatRequest): Observable<unknown> {
    return this.http.post(this.config.resolve(this.config.routes.chat), request);
  }

  vision(request: VisionRequest): Observable<unknown> {
    return this.http.post(this.config.resolve(this.config.routes.vision), request);
  }

  streamGenerate(request: GenerateRequest): Observable<NormalizedStreamChunk> {
    return this.streamPost(this.config.routes.generate, request);
  }

  streamChat(request: ChatRequest): Observable<NormalizedStreamChunk> {
    return this.streamPost(this.config.routes.chat, request);
  }

  streamVision(request: VisionRequest): Observable<NormalizedStreamChunk> {
    return this.streamPost(this.config.routes.vision, request);
  }

  private streamPost(path: string, body: unknown): Observable<NormalizedStreamChunk> {
    const url = this.config.resolve(path);
    return new Observable<NormalizedStreamChunk>((subscriber) => {
      const controller = new AbortController();
      void this.readStream(url, body, controller.signal, subscriber);
      return () => controller.abort();
    });
  }

  private async readStream(
    url: string,
    body: unknown,
    signal: AbortSignal,
    subscriber: { next(value: NormalizedStreamChunk): void; error(error: unknown): void; complete(): void },
  ): Promise<void> {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson, application/json' },
        body: JSON.stringify(body),
        signal,
      });
      if (!response.ok) {
        let payload: unknown;
        try { payload = await response.json(); } catch { /* Empty */ }
        throw this.serviceError(payload, `Request failed (${response.status})`, response.status);
      }
      if (!response.body) throw new Error('The AI service returned an empty response.');
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || '';
        for (const line of lines) this.emitNdjsonLine(line, subscriber);
      }
      if (buffer.trim()) this.emitNdjsonLine(buffer, subscriber);
      subscriber.complete();
    } catch (error) {
      if (signal.aborted) subscriber.complete();
      else subscriber.error(error);
    }
  }

  private emitNdjsonLine(
    line: string,
    subscriber: { next(value: NormalizedStreamChunk): void },
  ): void {
    const trimmed = line.trim();
    if (!trimmed || !trimmed.startsWith('{')) return;
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(trimmed) as Record<string, unknown>;
    } catch {
      subscriber.next({ finalText: trimmed, thinkingText: '', done: false, metadata: {} });
      return;
    }
    if (payload['error'] || payload['success'] === false) {
      throw this.serviceError(payload, 'The AI service reported an error.');
    }
    const message = typeof payload['message'] === 'object' && payload['message']
      ? payload['message'] as Record<string, unknown>
      : undefined;
    const finalText = this.stringField(payload, ['response', 'content', 'text', 'output'])
      || this.stringField(message || {}, ['content', 'text', 'response']);
    const thinkingText = this.stringField(payload, ['thinking', 'reasoning', 'analysis'])
      || this.stringField(message || {}, ['thinking', 'reasoning', 'analysis']);
    subscriber.next({
      finalText,
      thinkingText,
      done: Boolean(payload['done']),
      model: typeof payload['model'] === 'string' ? payload['model'] : undefined,
      metadata: payload,
    });
  }

  private serviceError(payload: unknown, fallback: string, status?: number): FriendlyError {
    const data = payload && typeof payload === 'object' ? payload as Record<string, unknown> : {};
    const nested = data['error'] && typeof data['error'] === 'object'
      ? data['error'] as Record<string, unknown> : {};
    const message = this.stringField(data, ['message', 'error']) || this.stringField(nested, ['message']) || fallback;
    const error = new Error(message) as FriendlyError;
    error.status = status;
    error.errorId = this.stringField(data, ['errorId']) || this.stringField(nested, ['errorId']) || undefined;
    error.code = this.stringField(data, ['code']) || this.stringField(nested, ['code']) || undefined;
    return error;
  }

  private stringField(source: Record<string, unknown>, keys: string[]): string {
    for (const key of keys) {
      if (typeof source[key] === 'string') return source[key];
    }
    return '';
  }
}
