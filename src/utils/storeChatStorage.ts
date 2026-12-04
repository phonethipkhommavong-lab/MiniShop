import { StoreChatMessage } from '../types/shop';

export const STORE_CHAT_UPDATED_EVENT = 'minishop-store-chat-updated';

let inMemoryLegacyMessages: StoreChatMessage[] = [];

// Purge any legacy localStorage chat key on load (zero localStorage for chats)
try {
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    localStorage.removeItem('minishop_store_chat_v1');
  }
} catch {
  // ignore
}

export function formatChatTimeLabel(date = new Date()): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(
    date.getMinutes()
  ).padStart(2, '0')}`;
}

export function readStoreChatMessages(): StoreChatMessage[] {
  return inMemoryLegacyMessages;
}

export function saveStoreChatMessages(messages: StoreChatMessage[]): void {
  inMemoryLegacyMessages = messages.slice(-200);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STORE_CHAT_UPDATED_EVENT));
  }
}

export function appendStoreChatMessage(msg: StoreChatMessage): StoreChatMessage[] {
  const next = [...inMemoryLegacyMessages, msg].slice(-200);
  saveStoreChatMessages(next);
  return next;
}
