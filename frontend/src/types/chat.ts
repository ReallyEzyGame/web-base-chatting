export interface User {
  id: string;
  username: string;
  jwtToken?: string;
  isDemo?: boolean;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  modelType?: string;
  thinking?: string;
  isStreaming?: boolean;
  isError?: boolean;
}

export interface ModelOption {
  id: string;
  name: string;
  description: string;
  badge?: string;
  color?: string;
}

export type HealthState = 'online' | 'offline' | 'checking';

export interface UserRequestPayload {
  message: string;
  role: string;
  timestamp: string;
  model_type: string;
  thinking: string;
}
