import React from 'react';
import { NotificationsScreen } from '@components/screens/NotificationsScreen';

export default function PatientNotificationsRoute() {
  return <NotificationsScreen appointmentHref="/patient/appointments" />;
}
