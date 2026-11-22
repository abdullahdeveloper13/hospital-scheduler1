import { supabase } from '@supabase/client';
import { logActivity } from '@services/activityService';
import { notifyUser } from '@services/notificationService';

export interface HelpTicket {
  id: string;
  user_id: string;
  subject: string;
  message: string;
  answer?: string | null;
  status: 'open' | 'answered' | 'closed';
  answered_by?: string | null;
  created_at: string;
  updated_at?: string | null;
  answered_at?: string | null;
  users?: { full_name: string; role: string; email?: string | null } | { full_name: string; role: string; email?: string | null }[] | null;
}

export async function listTickets(userId: string, role: string): Promise<HelpTicket[]> {
  let query = supabase
    .from('help_tickets')
    .select('*,users(full_name,role)')
    .order('created_at', { ascending: false });

  if (role !== 'admin' && role !== 'superadmin') {
    query = query.eq('user_id', userId);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as HelpTicket[];
}

export async function createTicket(input: { userId: string; subject: string; message: string }) {
  const { data, error } = await supabase
    .from('help_tickets')
    .insert({ user_id: input.userId, subject: input.subject.trim(), message: input.message.trim() })
    .select()
    .single();

  if (error) throw new Error(error.message);
  await logActivity('support_ticket_created', { subject: input.subject }, { entityType: 'help_ticket', entityId: data.id });
  return data as HelpTicket;
}

export async function answerTicket(input: { ticketId: string; adminId: string; answer: string; close?: boolean }) {
  const { data, error } = await supabase
    .from('help_tickets')
    .update({
      answer: input.answer.trim(),
      status: input.close ? 'closed' : 'answered',
      answered_by: input.adminId,
      answered_at: new Date().toISOString(),
    })
    .eq('id', input.ticketId)
    .select('user_id,subject')
    .single();

  if (error) throw new Error(error.message);
  await notifyUser(data.user_id, 'Support ticket answered', data.subject, 'support_ticket');
}
