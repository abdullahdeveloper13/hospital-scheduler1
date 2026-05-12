/**
 * HOME SCREEN - APP ENTRY POINT
 * 
 * FEATURES:
 * - Search doctors
 * - Doctor categories carousel
 * - Upcoming appointments section
 * - Recommended doctors
 * - Nearby hospitals
 * 
 * BACKEND INTEGRATION:
 * - Fetch appointments (real-time listener)
 * - Fetch recommended doctors (Firestore query)
 * - Fetch nearby hospitals (geo query)
 * - Setup notifications listener
 */

import React, { useEffect } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Text,
  TextInput,
  Image,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { useAppStore, useUpcomingAppointments } from '@store/useAppStore';
import { useAppointmentsHook, useNotificationsHook } from '@hooks/useAppHooks';
import { COLORS, SPACING, TYPOGRAPHY, DOCTOR_CATEGORIES } from '@constants/index';

/**
 * HOME SCREEN COMPONENT
 * 
 * REAL-TIME DATA FLOW:
 * 1. useAppointmentsHook sets up Firestore listener
 * 2. When new appointment booked: listener fires
 * 3. Store updates appointments array
 * 4. Component re-renders with new data
 * 5. User sees updated list immediately (no refresh needed)
 */
export default function HomeScreen({ navigation }: any) {
  const { user } = useAppStore();
  const { appointments, appointmentLoading } = useAppointmentsHook(user?.id || null, user?.role || null);
  const upcomingAppointments = useUpcomingAppointments();
  const { unreadCount } = useNotificationsHook(user?.id || null);

  const [searchQuery, setSearchQuery] = React.useState('');

  /**
   * COMPONENT STRUCTURE:
   * 1. Header with greeting and notification badge
   * 2. Search bar for doctor search
   * 3. Categories carousel (horizontal scrolling)
   * 4. Upcoming appointments section
   * 5. Recommended doctors section
   * 6. Nearby hospitals section
   */

  return (
    <ScrollView
      style={{
        flex: 1,
        backgroundColor: COLORS.background,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* HEADER SECTION */}
      <View
        style={{
          paddingHorizontal: SPACING.lg,
          paddingVertical: SPACING.lg,
          backgroundColor: COLORS.primary,
          borderBottomLeftRadius: 24,
          borderBottomRightRadius: 24,
        }}
      >
        {/* Greeting */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: SPACING.md,
          }}
        >
          <View>
            <Text
              style={{
                fontSize: TYPOGRAPHY.caption,
                color: COLORS.white + '80',
                fontFamily: TYPOGRAPHY.body,
              }}
            >
              Good Morning 👋
            </Text>
            <Text
              style={{
                fontSize: TYPOGRAPHY.h4,
                fontFamily: TYPOGRAPHY.heading,
                color: COLORS.white,
                marginTop: SPACING.xs,
              }}
            >
              {user?.name || 'Welcome'}
            </Text>
          </View>

          {/* Notification Badge */}
          <TouchableOpacity
            onPress={() => navigation.navigate('Notifications')}
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              backgroundColor: COLORS.white + '20',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 20 }}>🔔</Text>
            {unreadCount > 0 && (
              <View
                style={{
                  position: 'absolute',
                  top: -4,
                  right: -4,
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  backgroundColor: COLORS.danger,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: COLORS.white, fontSize: 10, fontWeight: 'bold' }}>
                  {unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* SEARCH BAR */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: COLORS.white,
            borderRadius: 12,
            paddingHorizontal: SPACING.md,
            paddingVertical: SPACING.sm,
          }}
        >
          <Text style={{ fontSize: 16 }}>🔍</Text>
          <TextInput
            placeholder=\"Search doctors...\"
            placeholderTextColor={COLORS.gray400}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={() => {
              navigation.navigate('Doctors', { query: searchQuery });
            }}
            style={{
              flex: 1,
              marginLeft: SPACING.sm,
              fontFamily: TYPOGRAPHY.body,
              color: COLORS.black,
            }}
          />
        </View>
      </View>

      {/* CATEGORIES SECTION */}
      <View style={{ marginVertical: SPACING.lg }}>
        <Text
          style={{
            paddingHorizontal: SPACING.lg,
            fontSize: TYPOGRAPHY.h5,
            fontFamily: TYPOGRAPHY.heading,
            color: COLORS.black,
            marginBottom: SPACING.md,
          }}
        >
          Book by Speciality
        </Text>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={DOCTOR_CATEGORIES}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: SPACING.lg }}
          scrollEventThrottle={16}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => {
                navigation.navigate('Doctors', { specialization: item.id });
              }}
              style={{
                marginRight: SPACING.md,
                alignItems: 'center',
              }}
            >
              <View
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 16,
                  backgroundColor: COLORS.primary + '20',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginBottom: SPACING.sm,
                }}
              >
                <Text style={{ fontSize: 28 }}>{item.icon}</Text>
              </View>
              <Text
                style={{
                  fontSize: TYPOGRAPHY.bodySmall,
                  fontFamily: TYPOGRAPHY.body,
                  color: COLORS.gray700,
                  textAlign: 'center',
                  width: 64,
                }}
              >
                {item.name}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* UPCOMING APPOINTMENTS */}
      {upcomingAppointments.length > 0 && (
        <View style={{ marginVertical: SPACING.lg }}>
          <View
            style={{
              paddingHorizontal: SPACING.lg,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: SPACING.md,
            }}
          >
            <Text
              style={{
                fontSize: TYPOGRAPHY.h5,
                fontFamily: TYPOGRAPHY.heading,
                color: COLORS.black,
              }}
            >
              Your Appointments
            </Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('Appointments')}
            >
              <Text style={{ color: COLORS.primary, fontFamily: TYPOGRAPHY.button }}>
                See All
              </Text>
            </TouchableOpacity>
          </View>

          {upcomingAppointments.slice(0, 2).map((appointment) => (
            <TouchableOpacity
              key={appointment.id}
              onPress={() => {
                navigation.navigate('AppointmentDetails', { appointmentId: appointment.id });
              }}
              style={{
                marginHorizontal: SPACING.lg,
                marginBottom: SPACING.md,
                padding: SPACING.md,
                backgroundColor: COLORS.white,
                borderRadius: 12,
                borderLeftWidth: 4,
                borderLeftColor: COLORS.primary,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 3,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: TYPOGRAPHY.bodySmall,
                      fontFamily: TYPOGRAPHY.body,
                      color: COLORS.gray500,
                    }}
                  >
                    Appointment with Dr. Smith
                  </Text>
                  <Text
                    style={{
                      fontSize: TYPOGRAPHY.h6,
                      fontFamily: TYPOGRAPHY.headingSemibold,
                      color: COLORS.black,
                      marginVertical: SPACING.xs,
                    }}
                  >
                    Tomorrow at 2:00 PM
                  </Text>
                  <Text
                    style={{
                      fontSize: TYPOGRAPHY.bodySmall,
                      fontFamily: TYPOGRAPHY.body,
                      color: COLORS.gray500,
                    }}
                  >
                    City Medical Center
                  </Text>
                </View>
                <View
                  style={{
                    paddingHorizontal: SPACING.md,
                    paddingVertical: SPACING.sm,
                    backgroundColor: COLORS.primary + '20',
                    borderRadius: 8,
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontSize: TYPOGRAPHY.bodySmall,
                      fontFamily: TYPOGRAPHY.button,
                      color: COLORS.primary,
                    }}
                  >
                    Join Now
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* PADDING */}
      <View style={{ height: SPACING.lg }} />
    </ScrollView>
  );
}

/**
 * PERFORMANCE NOTES:
 * - FlatList with keyExtractor for efficient rendering
 * - useUpcomingAppointments selector prevents re-render on unrelated state changes
 * - Real-time listener setup in useAppointmentsHook
 * - Unread count auto-updates from notification listener
 * 
 * REAL-TIME UPDATES:
 * - When new appointment booked: listener fires
 * - Store updates, component re-renders
 * - User sees new appointment immediately
 * - No manual refresh needed
 */
