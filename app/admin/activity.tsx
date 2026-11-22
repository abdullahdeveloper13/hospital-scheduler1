import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { SearchBar } from '@components/ui/SearchBar';
import { Card } from '@components/ui/Card';
import { Avatar } from '@components/ui/Avatar';
import { Badge } from '@components/ui/Badge';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { listActivityLogs } from '@services/activityService';
import { displayRole } from '@utils/navigation';
import { colors, radius, spacing, typography } from '@constants/theme';

export default function AdminActivityScreen() {
  const [search, setSearch] = useState('');
  const query = useQuery({ queryKey: ['activity-logs'], queryFn: () => listActivityLogs(200) });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const data = query.data ?? [];
    if (!term) return data;
    return data.filter(
      (log) =>
        log.action.toLowerCase().includes(term) ||
        (log.user?.full_name ?? '').toLowerCase().includes(term) ||
        (log.entity_type ?? '').toLowerCase().includes(term)
    );
  }, [query.data, search]);

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <ScreenHeader title="Activity log" subtitle="Audit trail of changes made across the platform." />

      <SearchBar value={search} onChangeText={setSearch} placeholder="Search actions or people" />

      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
        {query.isLoading ? 'Loading activity…' : `${filtered.length} event${filtered.length === 1 ? '' : 's'}`}
      </Text>

      {query.isLoading ? (
        <View style={{ gap: 8 }}>
          <Skeleton height={70} />
          <Skeleton height={70} />
          <Skeleton height={70} />
        </View>
      ) : filtered.length > 0 ? (
        <Card padded={false}>
          <View style={{ paddingHorizontal: spacing.lg }}>
            {filtered.map((log, index) => (
              <View key={log.id}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, paddingVertical: spacing.md }}>
                  <Avatar name={log.user?.full_name} size={36} tone="secondary" />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium, fontSize: 13 }}>
                      {prettify(log.action)}
                    </Text>
                    <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 1 }}>
                      {log.user?.full_name ?? 'System'}
                      {log.entity_type ? ` · ${log.entity_type}` : ''}
                    </Text>
                    <Text style={{ color: colors.textMuted, fontFamily: typography.bodyRegular, fontSize: 10, marginTop: 2 }}>
                      {format(new Date(log.created_at), 'MMM d, yyyy · h:mm a')}
                    </Text>
                  </View>
                  {log.actor_role ? (
                    <Badge
                      label={displayRole(log.actor_role)}
                      tone={log.actor_role === 'admin' || log.actor_role === 'superadmin' ? 'warning' : log.actor_role === 'doctor' ? 'info' : 'success'}
                      size="sm"
                    />
                  ) : (
                    <View
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: radius.full,
                        backgroundColor: colors.surfaceMuted,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons name="cog-outline" size={14} color={colors.textMuted} />
                    </View>
                  )}
                </View>
                {index < filtered.length - 1 ? <View style={{ height: 1, backgroundColor: colors.border }} /> : null}
              </View>
            ))}
          </View>
        </Card>
      ) : (
        <Card>
          <EmptyState icon="pulse-outline" title="No activity found" subtitle="Actions performed by staff will be recorded here." />
        </Card>
      )}
    </Screen>
  );
}

function prettify(action: string) {
  return action.replace(/[_-]+/g, ' ').replace(/\b\w/g, (character) => character.toUpperCase());
}
