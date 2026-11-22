import { supabase } from '@supabase/client';
import { useSessionStore } from '@store/useSessionStore';
import type { ActivityLog } from '@app-types/domain';

export async function logActivity(
  action: string,
  metadata: Record<string, unknown> = {},
  options: { userId?: string | null; entityType?: string; entityId?: string | null } = {}
) {
  const sessionUser = useSessionStore.getState().user;
  const userId = options.userId ?? sessionUser?.id ?? null;

  const { error } = await supabase.from('activity_logs').insert({
    user_id: userId,
    actor_role: sessionUser?.role ?? null,
    action,
    entity_type: options.entityType ?? null,
    entity_id: options.entityId ?? null,
    metadata,
  });

  if (error) {
    console.warn('Activity log skipped:', error.message);
  }
}

export async function listActivityLogs(limit = 200): Promise<ActivityLog[]> {
  const { data, error } = await supabase
    .from('activity_logs')
    .select('id,user_id,actor_role,action,entity_type,entity_id,metadata,created_at,users(full_name,role)')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row: any) => ({
    ...row,
    user: Array.isArray(row.users) ? row.users[0] : row.users,
  })) as ActivityLog[];
}
