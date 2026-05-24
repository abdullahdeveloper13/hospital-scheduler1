import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@constants/theme';

interface Column<T> {
  key: string;
  title: string;
  width?: number;
  render: (row: T) => React.ReactNode;
}

export function DataTable<T extends { id: string }>({
  columns,
  data,
  emptyText = 'No records found.',
}: {
  columns: Column<T>[];
  data: T[];
  emptyText?: string;
}) {
  const totalWidth = columns.reduce((sum, column) => sum + (column.width ?? 150), 0);

  if (data.length === 0) {
    return <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular }}>{emptyText}</Text>;
  }

  return (
    <View style={{ maxWidth: '100%', overflow: 'hidden' }}>
      <ScrollView horizontal showsHorizontalScrollIndicator style={{ maxWidth: '100%' }}>
        <View style={{ width: totalWidth }}>
          <View style={{ flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: radius.sm }}>
            {columns.map((column) => (
              <Text
                key={column.key}
                style={{
                  width: column.width ?? 150,
                  padding: spacing.md,
                  color: colors.textSecondary,
                  fontFamily: typography.bodyMedium,
                  fontSize: 13,
                }}
              >
                {column.title}
              </Text>
            ))}
          </View>
          {data.map((row) => (
            <View key={row.id} style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' }}>
              {columns.map((column) => (
                <View key={column.key} style={{ width: column.width ?? 150, padding: spacing.md, justifyContent: 'center' }}>
                  {column.render(row)}
                </View>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

export function TableText({ children, muted = false }: { children: React.ReactNode; muted?: boolean }) {
  return (
    <Text numberOfLines={2} style={{ color: muted ? colors.textSecondary : colors.textPrimary, fontFamily: typography.bodyRegular }}>
      {children}
    </Text>
  );
}
