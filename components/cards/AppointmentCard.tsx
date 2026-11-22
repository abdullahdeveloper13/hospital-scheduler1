import React from 'react';
import { Text, View } from 'react-native';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@components/ui/Card';
import { Badge, statusTone } from '@components/ui/Badge';
import { Avatar } from '@components/ui/Avatar';
import { doctorDisplayName } from '@components/cards/DoctorCard';
import { colors, radius, spacing, typography } from '@constants/theme';
import type { Appointment, UserRole } from '@app-types/domain';

export function AppointmentCard({
  appointment,
  role,
  onPress,
  actions,
}: {
  appointment: Appointment;
  role: UserRole;
  onPress?: () => void;
  actions?: React.ReactNode;
}) {
  const start = new Date(appointment.starts_at);
  const doctor = appointment.doctor;
  const patient = appointment.patient;
  const showDoctor = role !== 'doctor';
  const title = showDoctor ? doctorDisplayName(doctor) : patient?.full_name ?? 'Patient';
  const subtitle = showDoctor
    ? doctor?.specialization ?? 'Consultation'
    : doctor?.specialization
      ? `${doctor.specialization}${doctor.hospital_name ? ` · ${doctor.hospital_name}` : ''}`
      : 'Consultation';

  return (
    <Card onPress={onPress}>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <View
          style={{
            width: 54,
            borderRadius: radius.md,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: spacing.sm,
          }}
        >
          <Text style={{ color: colors.primaryDark, fontFamily: typography.bodyMedium, fontSize: 10, textTransform: 'uppercase' }}>
            {format(start, 'MMM')}
          </Text>
          <Text style={{ color: colors.primaryDark, fontFamily: typography.headingBold, fontSize: 20, lineHeight: 24 }}>
            {format(start, 'd')}
          </Text>
          <Text style={{ color: colors.primaryDark, fontFamily: typography.bodyMedium, fontSize: 10 }}>{format(start, 'h:mm')}</Text>
        </View>

        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 15 }}>
                {title}
              </Text>
              <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 1 }}>
                {subtitle}
              </Text>
            </View>
            <Badge label={appointment.status} tone={statusTone(appointment.status)} size="sm" />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm, flexWrap: 'wrap' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="time-outline" size={13} color={colors.textMuted} />
              <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
                {format(start, 'EEE, MMM d · h:mm a')}
              </Text>
            </View>
            {doctor?.hospital_name ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Ionicons name="location-outline" size={13} color={colors.textMuted} />
                <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
                  {doctor.hospital_name}
                </Text>
              </View>
            ) : null}
          </View>

          {appointment.notes ? (
            <View
              style={{
                marginTop: spacing.sm,
                backgroundColor: colors.surfaceMuted,
                borderRadius: radius.sm,
                padding: spacing.sm,
              }}
            >
              <Text numberOfLines={2} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
                {appointment.notes}
              </Text>
            </View>
          ) : null}

          {actions ? <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' }}>{actions}</View> : null}
        </View>
      </View>
    </Card>
  );
}

export function AppointmentPatientHeader({ appointment }: { appointment: Appointment }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <Avatar name={appointment.patient?.full_name} uri={appointment.patient?.avatar_url} size={36} />
      <Text style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium, fontSize: 14 }}>
        {appointment.patient?.full_name ?? 'Patient'}
      </Text>
    </View>
  );
}
