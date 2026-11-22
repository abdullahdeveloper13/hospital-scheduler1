import { supabase } from '@supabase/client';
import type { Chat, ChatMessage, UserRole } from '@app-types/domain';
import { logActivity } from '@services/activityService';
import { getDoctorByUserId } from '@services/doctorService';

const CHAT_COLUMNS =
  'id,patient_id,doctor_id,created_at,users(id,full_name,avatar_url),doctors(id,user_id,hospital_id,specialization,doctor_name,profile_photo_url,rating,consultation_fee,is_active,hospitals(id,name,city),users(id,full_name,avatar_url))';

export async function getOrCreateChat(patientId: string, doctorId: string): Promise<string> {
  const { data: existing, error: existingError } = await supabase
    .from('chats')
    .select('id')
    .eq('patient_id', patientId)
    .eq('doctor_id', doctorId)
    .maybeSingle();

  if (existingError) throw new Error(existingError.message);
  if (existing) return existing.id;

  const { data, error } = await supabase
    .from('chats')
    .insert({ patient_id: patientId, doctor_id: doctorId })
    .select('id')
    .single();

  if (error) throw new Error(error.message);
  await logActivity('conversation_started', { doctor_id: doctorId }, { entityType: 'chat', entityId: data.id });
  return data.id;
}

export async function listConversations(userId: string, role: UserRole): Promise<Chat[]> {
  let query = supabase.from('chats').select(CHAT_COLUMNS).order('created_at', { ascending: false });

  if (role === 'doctor') {
    const doctor = await getDoctorByUserId(userId);
    if (!doctor) return [];
    query = query.eq('doctor_id', doctor.id);
  } else {
    query = query.eq('patient_id', userId);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const chats = (data ?? []).map(normalizeChat);

  return Promise.all(
    chats.map(async (chat) => {
      const [lastMessageResult, unreadResult] = await Promise.all([
        supabase
          .from('messages')
          .select('id,chat_id,sender_id,content,image_url,is_read,created_at')
          .eq('chat_id', chat.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('messages')
          .select('id', { count: 'exact', head: true })
          .eq('chat_id', chat.id)
          .neq('sender_id', userId)
          .eq('is_read', false),
      ]);

      return {
        ...chat,
        last_message: (lastMessageResult.data as ChatMessage | null) ?? null,
        unread_count: unreadResult.count ?? 0,
      };
    })
  );
}

export async function getChat(chatId: string): Promise<Chat> {
  const { data, error } = await supabase.from('chats').select(CHAT_COLUMNS).eq('id', chatId).single();
  if (error) throw new Error(error.message);
  return normalizeChat(data);
}

export async function getMessages(chatId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('id,chat_id,sender_id,content,image_url,is_read,created_at,users(id,full_name,avatar_url)')
    .eq('chat_id', chatId)
    .order('created_at', { ascending: true })
    .limit(300);

  if (error) throw new Error(error.message);

  return (data ?? []).map((row: any) => ({
    ...row,
    sender: Array.isArray(row.users) ? row.users[0] : row.users,
  })) as ChatMessage[];
}

export async function sendMessage(input: {
  chatId: string;
  senderId: string;
  content: string;
  imageUrl?: string | null;
}) {
  const content = input.content.trim();
  if (!content) {
    throw new Error('Message cannot be empty.');
  }

  const { data, error } = await supabase
    .from('messages')
    .insert({
      chat_id: input.chatId,
      sender_id: input.senderId,
      content,
      image_url: input.imageUrl ?? null,
    })
    .select('id,chat_id,sender_id,content,image_url,is_read,created_at')
    .single();

  if (error) throw new Error(error.message);
  await logActivity('message_sent', { chat_id: input.chatId }, { entityType: 'chat', entityId: input.chatId });
  return data as ChatMessage;
}

export async function markChatRead(chatId: string, userId: string) {
  const { error } = await supabase
    .from('messages')
    .update({ is_read: true })
    .eq('chat_id', chatId)
    .neq('sender_id', userId)
    .eq('is_read', false);

  if (error) throw new Error(error.message);
}

export async function getUnreadMessageCount(userId: string, role: UserRole): Promise<number> {
  let chatQuery = supabase.from('chats').select('id');

  if (role === 'doctor') {
    const doctor = await getDoctorByUserId(userId);
    if (!doctor) return 0;
    chatQuery = chatQuery.eq('doctor_id', doctor.id);
  } else {
    chatQuery = chatQuery.eq('patient_id', userId);
  }

  const { data: chats, error } = await chatQuery;
  if (error) throw new Error(error.message);

  const ids = (chats ?? []).map((row: any) => row.id);
  if (ids.length === 0) return 0;

  const { count, error: countError } = await supabase
    .from('messages')
    .select('id', { count: 'exact', head: true })
    .in('chat_id', ids)
    .neq('sender_id', userId)
    .eq('is_read', false);

  if (countError) throw new Error(countError.message);
  return count ?? 0;
}

export async function listRecentMessages(userId: string, role: UserRole, limit = 5): Promise<ChatMessage[]> {
  let chatQuery = supabase.from('chats').select('id');

  if (role === 'doctor') {
    const doctor = await getDoctorByUserId(userId);
    if (!doctor) return [];
    chatQuery = chatQuery.eq('doctor_id', doctor.id);
  } else {
    chatQuery = chatQuery.eq('patient_id', userId);
  }

  const { data: chats, error } = await chatQuery;
  if (error) throw new Error(error.message);

  const ids = (chats ?? []).map((row: any) => row.id);
  if (ids.length === 0) return [];

  const { data, error: messagesError } = await supabase
    .from('messages')
    .select('id,chat_id,sender_id,content,image_url,is_read,created_at,users(id,full_name,avatar_url)')
    .in('chat_id', ids)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (messagesError) throw new Error(messagesError.message);

  return (data ?? []).map((row: any) => ({
    ...row,
    sender: Array.isArray(row.users) ? row.users[0] : row.users,
  })) as ChatMessage[];
}

export function subscribeToMessages(chatId: string, onMessage: (message: ChatMessage) => void) {
  const channel = supabase
    .channel(`chat:${chatId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `chat_id=eq.${chatId}` },
      (payload) => onMessage(payload.new as ChatMessage)
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export function subscribeToChatUpdates(userId: string, onChange: () => void) {
  const channel = supabase
    .channel(`conversations:${userId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'messages' },
      () => onChange()
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export function normalizeChat(row: any): Chat {
  const patient = Array.isArray(row.users) ? row.users[0] : row.users;
  const doctor = Array.isArray(row.doctors) ? row.doctors[0] : row.doctors;

  return {
    ...row,
    patient: patient ?? null,
    doctor: doctor
      ? {
          ...doctor,
          user: Array.isArray(doctor.users) ? doctor.users[0] : doctor.users,
          hospital_name: doctor.hospitals?.name ?? null,
          hospital_city: doctor.hospitals?.city ?? null,
        }
      : null,
    unread_count: 0,
  } as Chat;
}
