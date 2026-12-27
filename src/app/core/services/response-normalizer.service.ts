import { Injectable } from '@angular/core';
import { NormalizedStreamChunk } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class ResponseNormalizerService {
  normalize(payload: unknown): NormalizedStreamChunk {
    if (typeof payload === 'string') {
      return { finalText: payload, thinkingText: '', done: true, metadata: {} };
    }
    if (!payload || typeof payload !== 'object') {
      return { finalText: '', thinkingText: '', done: true, metadata: {} };
    }
    const root = payload as Record<string, unknown>;
    const message = typeof root['message'] === 'object' && root['message']
      ? root['message'] as Record<string, unknown>
      : undefined;
    const finalText =
      this.asString(root['response']) ||
      this.asString(root['content']) ||
      this.asString(root['text']) ||
      this.asString(root['output']) ||
      this.asString(message?.['content']) ||
      this.asString(message?.['text']) ||
      '';
    const thinkingText =
      this.asString(root['thinking']) ||
      this.asString(root['reasoning']) ||
      this.asString(root['analysis']) ||
      this.asString(message?.['thinking']) ||
      this.asString(message?.['reasoning']) ||
      this.asString(message?.['analysis']) ||
      '';
    return {
      finalText,
      thinkingText,
      done: root['done'] !== false,
      model: this.asString(root['model']) || undefined,
      metadata: root,
    };
  }

  private asString(value: unknown): string {
    return typeof value === 'string' ? value : '';
  }
}
