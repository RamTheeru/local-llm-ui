import { ResponseNormalizerService } from './response-normalizer.service';

describe('ResponseNormalizerService', () => {
  const service = new ResponseNormalizerService();

  it('normalizes a generate response', () => {
    const result = service.normalize({ response: 'Hello', thinking: 'Plan', model: 'test-model', done: true });
    expect(result.finalText).toBe('Hello');
    expect(result.thinkingText).toBe('Plan');
    expect(result.done).toBe(true);
  });

  it('normalizes chat message content', () => {
    const result = service.normalize({ message: { content: 'Answer', reasoning: 'Visible detail' } });
    expect(result.finalText).toBe('Answer');
    expect(result.thinkingText).toBe('Visible detail');
  });

  it('handles empty and string responses', () => {
    expect(service.normalize('Plain text').finalText).toBe('Plain text');
    expect(service.normalize(null).finalText).toBe('');
  });
});
