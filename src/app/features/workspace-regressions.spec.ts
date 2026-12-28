import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { afterEach, vi } from 'vitest';
import { ModelStoreService } from '../core/services/model-store.service';
import { OllamaApiService } from '../core/services/ollama-api.service';
import { ChatPageComponent } from './chat/pages/chat-page.component';
import { GeneratePageComponent } from './generate/pages/generate-page.component';
import { VisionPageComponent } from './vision/pages/vision-page.component';

describe('workspace request and image state', () => {
  const selectedModel = signal('custom-model');
  const models = signal([{ name: 'custom-model', details: { family: 'llava' } }]);
  let response: Subject<unknown>;
  let stream: Subject<never>;
  const vision = vi.fn(() => response);
  const streamVision = vi.fn(() => stream);

  beforeEach(() => {
    localStorage.clear();
    models.set([{ name: 'custom-model', details: { family: 'llava' } }]);
    response = new Subject<unknown>();
    stream = new Subject<never>();
    vision.mockClear();
    streamVision.mockClear();
    TestBed.configureTestingModule({
      providers: [
        { provide: ModelStoreService, useValue: {
          selectedModel, models, availableNames: signal(['custom-model']),
          loading: signal(false), error: signal(null),
          modelName: (model: { name: string }) => model.name,
          supportsVision: (model: { details?: { family: string } } | undefined) => model?.details?.family === 'llava',
        } },
        { provide: OllamaApiService, useValue: {
          generate: () => response, chat: () => response, streamGenerate: () => stream, streamChat: () => stream,
          vision, streamVision,
        } },
      ],
    });
  });

  afterEach(() => { localStorage.clear(); vi.unstubAllGlobals(); });

  it('uses the saved mode and cancels complete generation on clear', () => {
    localStorage.setItem('local-llm-stream', 'false');
    const component = TestBed.createComponent(GeneratePageComponent).componentInstance;
    expect(component.form.controls.stream.value).toBe(false);
    component.form.controls.prompt.setValue('hello');
    component.submit();
    component.clear();
    response.next({ response: 'stale' });
    expect(component.response()).toBe('');
    expect(component.loading()).toBe(false);
    component.form.controls.prompt.setValue('again');
    component.submit();
    expect(component.loading()).toBe(true);
  });

  it('resets loading when clearing a stream', () => {
    const component = TestBed.createComponent(GeneratePageComponent).componentInstance;
    component.form.controls.prompt.setValue('hello');
    component.submit();
    component.clear();
    expect(component.loading()).toBe(false);
    expect(stream.observed).toBe(false);
  });

  it('cancels a complete chat when starting a new conversation', () => {
    localStorage.setItem('local-llm-stream', 'false');
    const component = TestBed.createComponent(ChatPageComponent).componentInstance;
    component.input.setValue('hello');
    component.send();
    component.newConversation();
    response.next({ response: 'stale' });
    expect(component.messages()).toEqual([]);
    expect(response.observed).toBe(false);
  });

  it('marks a failed assistant message as errored', () => {
    const component = TestBed.createComponent(ChatPageComponent).componentInstance;
    component.input.setValue('hello');
    component.send();
    stream.error(new Error('failed'));
    expect(component.messages().at(-1)?.status).toBe('error');
    expect(component.loading()).toBe(false);
  });

  it('ignores obsolete file reads', () => {
    const readers: FakeReader[] = [];
    class FakeReader {
      static LOADING = 1;
      readyState = 1;
      result: string | null = null;
      onload: (() => void) | null = null;
      constructor() { readers.push(this); }
      readAsDataURL() {}
      abort() { this.readyState = 2; }
    }
    vi.stubGlobal('FileReader', FakeReader);
    const component = TestBed.createComponent(VisionPageComponent).componentInstance;
    expect(component.canSubmit()).toBe(true);
    const file = new File(['image'], 'image.png', { type: 'image/png' });
    const input = { files: [file], value: 'image.png' };
    component.onFile({ target: input } as unknown as Event);
    expect(input.value).toBe('');
    readers[0].result = 'data:image/png;base64,first';
    readers[0].onload?.();
    component.onFile({ target: { files: [file], value: 'image.png' } } as unknown as Event);
    expect(component.preview()).toBe('');
    readers[0].onload?.();
    expect(component.preview()).toBe('');
    component.removeImage();
    readers[1].result = 'data:image/png;base64,second';
    readers[1].onload?.();
    expect(component.preview()).toBe('');
  });

  it.each([true, false])('sends raw Base64 to vision with streaming set to %s', async (streaming) => {
    localStorage.setItem('local-llm-stream', String(streaming));
    models.set([{ name: 'custom-model', details: { family: 'unknown' } }]);
    const component = TestBed.createComponent(VisionPageComponent).componentInstance;
    const file = new File(['image'], 'image.png', { type: 'image/png' });
    component.onFile({ target: { files: [file], value: 'image.png' } } as unknown as Event);
    await vi.waitFor(() => expect(component.preview()).toBe('data:image/png;base64,aW1hZ2U='));
    component.prompt.setValue('Describe this image');
    component.submit();
    expect(streaming ? streamVision : vision).toHaveBeenCalledWith({
      prompt: 'Describe this image', imageBase64: 'aW1hZ2U=', model: 'custom-model', stream: streaming,
    });
  });
});
