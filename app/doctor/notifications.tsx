import React from 'react';
import { NotificationsScreen } from '@components/screens/NotificationsScreen';

export default function DoctorNotificationsRoute() {
  return <NotificationsScreen appointmentHref="/doctor/appointments" />;
}
