export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ModelInfo {
  name?: string;
  model?: string;
  id?: string;
  displayName?: string;
  description?: string;
  details?: Record<string, unknown>;
  capabilities?: string[] | Record<string, unknown>;
  modifiedAt?: string;
  size?: number;
  [key: string]: unknown;
}

export interface GenerateRequest {
  prompt: string;
  model: string;
  stream: boolean;
  responseFormat?: string;
  options?: Record<string, unknown>;
}

export interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  stream: boolean;
  responseFormat?: string;
  options?: Record<string, unknown>;
}

export interface VisionRequest {
  prompt: string;
  imageBase64: string;
  model: string;
  stream: boolean;
}

export interface ErrorResponse {
  success: boolean;
  errorId?: string;
  code?: string;
  message?: string;
  timestamp?: string;
}

export interface NormalizedStreamChunk {
  finalText: string;
  thinkingText: string;
  done: boolean;
  model?: string;
  metadata: Record<string, unknown>;
}
