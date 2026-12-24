export type ChatRole = 'user' | 'assistant';

/** One entry of the request payload sent to the backend. */
export interface ChatPayloadMessage {
  role: ChatRole;
  content: string;
}

export interface ChatMessage extends ChatPayloadMessage {
  id: string;
  /** A user message that never got a reply. It stays on screen but is left out of later requests. */
  failed?: boolean;
}
