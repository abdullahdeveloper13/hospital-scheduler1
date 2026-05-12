import { supabase } from '@supabase/client';
import type { ChatMessage } from '@app-types/domain';

export async function sendMessage(input: {
  chat_id: string;
  sender_id: string;
  content: string;
  image_url?: string;
}) {
  const { data, error } = await supabase.from('messages').insert(input).select().single();
  if (error) {
    throw new Error(error.message);
  }
  return data as ChatMessage;
}

export function subscribeToMessages(chatId: string, onMessage: (msg: ChatMessage) => void) {
  const channel = supabase
    .channel(`chat:${chatId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `chat_id=eq.${chatId}`,
      },
      (payload) => {
        onMessage(payload.new as ChatMessage);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
