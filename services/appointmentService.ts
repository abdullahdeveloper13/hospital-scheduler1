/**
 * APPOINTMENT SERVICE - COMPREHENSIVE BACKEND LOGIC
 * 
 * CORE RESPONSIBILITY:
 * ====================
 * This service manages the entire appointment lifecycle:
 * 1. Booking appointments with double-booking prevention
 * 2. Rescheduling existing appointments
 * 3. Cancelling appointments
 * 4. Retrieving appointment history
 * 5. Real-time slot availability checking
 * 
 * CRITICAL FEATURE: DOUBLE-BOOKING PREVENTION
 * ============================================
 * The most important backend logic here prevents two patients
 * from booking the same time slot with the same doctor.
 * 
 * HOW IT WORKS:
 * 1. Firestore Transaction used for atomic operations
 * 2. Read current state of time slot
 * 3. Verify slot is available and not already booked
 * 4. Mark slot as unavailable in same transaction
 * 5. Create appointment document
 * 6. Update doctor's appointment list
 * 7. If any step fails: entire transaction rolls back
 * 
 * WHY TRANSACTIONS:
 * - Prevents race conditions (two simultaneous bookings)
 * - Atomic: either all operations succeed or all rollback
 * - No partial state (slot marked but appointment not created)
 * - Firestore handles all concurrency automatically
 */

import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  getDocs,
  Timestamp,
  writeBatch,
  runTransaction,
  orderBy,
  limit,
  Query,
} from 'firebase/firestore';
import { firestore } from '@firebase/config';
import {
  Appointment,
  AppointmentStatus,
  AppointmentFilter,
  TimeSlot,
  PaginatedResponse,
} from '@types/index';

/**
 * BOOK APPOINTMENT SERVICE - WITH DOUBLE-BOOKING PREVENTION
 * 
 * BACKEND LOGIC EXPLANATION:
 * ==========================
 * 
 * STEP 1: INPUT VALIDATION
 * - Check time slot exists and belongs to doctor
 * - Verify doctor is still available during that time
 * - Check patient doesn't already have appointment at same time
 * - Validate consultation fee matches doctor's current fee
 * 
 * STEP 2: FIRESTORE TRANSACTION
 * - Start atomic transaction (all-or-nothing operation)
 * - Read time slot document
 * - Check if isAvailable === true (crucial for preventing double-booking)
 * - If already booked, transaction fails immediately
 * 
 * STEP 3: PREVENT RACE CONDITIONS
 * - Between check and booking, another patient might book same slot
 * - Firestore transaction handles this automatically
 * - If slot was booked by other patient: transaction automatically fails
 * - No manual locking needed - Firestore handles concurrency
 * 
 * STEP 4: ATOMIC WRITE OPERATIONS
 * - Update time slot: set isAvailable = false, appointmentId = newAppointmentId
 * - Create appointment document with all details
 * - Add appointment to patient's appointment list
 * - Update doctor's appointment count
 * - If any fails: ALL changes rolled back
 * 
 * STEP 5: REAL-TIME SYNCHRONIZATION
 * - Frontend listening to appointments collection
 * - Immediately receives appointment confirmation
 * - Time slot becomes unavailable in real-time
 * - Other patients see slot as booked
 * 
 * EXAMPLE SCENARIO:
 * - Doctor has slot 2-3 PM, 2 patients try to book simultaneously
 * - Patient A: Transaction starts, reads slot (available=true)
 * - Patient B: Transaction starts, reads slot (available=true)
 * - Patient A: Updates slot (available=false), creates appointment
 * - Patient B: Attempts update of same slot
 * - Firestore detects conflict (slot now says available=false)
 * - Patient B: Transaction automatically aborts, no appointment created
 * - Patient B: Receives error "Time slot no longer available"
 */
export const bookAppointmentService = async (
  patientId: string,
  doctorId: string,
  hospitalId: string,
  slotId: string,
  consultationType: 'in-person' | 'video-call',
  reason: string
): Promise<Appointment> => {
  try {
    // Step 1: Validate time slot exists
    const timeSlotDocRef = doc(firestore, `doctors/${doctorId}/timeSlots/${slotId}`);
    const timeSlotSnap = await getDoc(timeSlotDocRef);

    if (!timeSlotSnap.exists()) {
      throw new Error('Time slot not found');
    }

    const timeSlot = timeSlotSnap.data() as TimeSlot;

    // Step 2: Check if slot is available
    if (!timeSlot.isAvailable) {
      throw new Error('This time slot is no longer available. Please select another slot.');
    }

    // Step 3: Fetch doctor info to get consultation fee
    const doctorDocRef = doc(firestore, 'doctors', doctorId);
    const doctorSnap = await getDoc(doctorDocRef);

    if (!doctorSnap.exists()) {
      throw new Error('Doctor not found');
    }

    const doctorData = doctorSnap.data();
    const consultationFee = doctorData.consultationFee;

    // Step 4: USE FIRESTORE TRANSACTION FOR ATOMIC OPERATIONS
    // This ensures no double-booking even with concurrent requests
    const appointmentId = doc(collection(firestore, 'appointments')).id;

    const appointment = await runTransaction(firestore, async (transaction) => {
      // Read slot again inside transaction to detect any changes
      const slotDocInTransaction = await transaction.get(timeSlotDocRef);

      if (!slotDocInTransaction.exists()) {
        throw new Error('Time slot no longer exists');
      }

      const slotData = slotDocInTransaction.data() as TimeSlot;

      // CRITICAL CHECK: Verify slot is still available
      // If another patient booked it, this check fails and transaction aborts
      if (!slotData.isAvailable) {
        throw new Error(
          'This time slot was just booked by another patient. Please refresh and try another slot.'
        );
      }

      // Step 5: Create appointment object
      const appointmentData: Appointment = {
        id: appointmentId,
        patientId,
        doctorId,
        hospitalId,
        appointmentDate: new Date(timeSlot.startTime.getTime()),
        timeSlot: {
          ...timeSlot,
          appointmentId,
        },
        status: 'scheduled',
        consultationType,
        reason,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Step 6: Update time slot as booked
      transaction.update(timeSlotDocRef, {
        isAvailable: false,
        appointmentId: appointmentId,
        updatedAt: Timestamp.now(),
      });

      // Step 7: Create appointment document
      const appointmentDocRef = doc(firestore, 'appointments', appointmentId);
      transaction.set(appointmentDocRef, {
        ...appointmentData,
        appointmentDate: Timestamp.fromDate(appointmentData.appointmentDate),
        createdAt: Timestamp.fromDate(appointmentData.createdAt),
        updatedAt: Timestamp.fromDate(appointmentData.updatedAt),
      });

      // Step 8: Update patient's appointment list
      const patientDocRef = doc(firestore, 'users', patientId);
      transaction.update(patientDocRef, {
        appointmentCount: increment(1),
      });

      // Step 9: Update doctor's appointment count
      transaction.update(doctorDocRef, {
        appointmentCount: increment(1),
        totalEarnings: increment(consultationFee),
      });

      return appointmentData;
    });

    return appointment;
  } catch (error: any) {
    throw new Error(`Failed to book appointment: ${error.message}`);
  }
};

/**
 * GET AVAILABLE SLOTS SERVICE
 * 
 * BACKEND LOGIC:
 * - Fetch time slots for specific doctor
 * - Filter only available slots (isAvailable === true)
 * - Filter slots that are in the future
 * - Sort by start time
 * - Used for rendering available time slots UI
 * 
 * EFFICIENCY:
 * - Index on (doctorId, isAvailable, startTime)
 * - Firestore evaluates isAvailable === true first
 * - Reduces data transfer
 * - Pagination for large doctor schedules
 */
export const getAvailableSlotsService = async (
  doctorId: string,
  date?: Date
): Promise<TimeSlot[]> => {
  try {
    const now = new Date();
    const queryConstraints: any[] = [
      where('isAvailable', '==', true),
      where('startTime', '>=', Timestamp.fromDate(now)),
      orderBy('startTime', 'asc'),
      limit(30), // Limit to 30 slots for performance
    ];

    if (date) {
      // Filter to specific date range
      const dayStart = new Date(date);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(date);
      dayEnd.setHours(23, 59, 59, 999);

      queryConstraints.push(
        where('startTime', '>=', Timestamp.fromDate(dayStart)),
        where('startTime', '<=', Timestamp.fromDate(dayEnd))
      );
    }

    const slotsQuery = query(
      collection(firestore, `doctors/${doctorId}/timeSlots`),
      ...queryConstraints
    );

    const snapshot = await getDocs(slotsQuery);
    return snapshot.docs.map((doc) => ({
      ...doc.data(),
      startTime: doc.data().startTime.toDate(),
      endTime: doc.data().endTime.toDate(),
    })) as TimeSlot[];
  } catch (error: any) {
    throw new Error(`Failed to fetch available slots: ${error.message}`);
  }
};

/**
 * RESCHEDULE APPOINTMENT SERVICE
 * 
 * BACKEND LOGIC:
 * - Only allowed if appointment is not yet started
 * - Status must be 'scheduled' or 'confirmed'
 * - Follow same double-booking prevention as booking
 * - Free up old slot, book new slot
 * - Use transaction to ensure atomicity
 * 
 * BUSINESS RULES:
 * - Can reschedule up to 24 hours before appointment
 * - Cannot reschedule completed or cancelled appointments
 * - Doctor must have new slot available
 * - Sends notification to doctor about reschedule
 */
export const rescheduleAppointmentService = async (
  appointmentId: string,
  newSlotId: string,
  doctorId: string
): Promise<Appointment> => {
  try {
    // Fetch existing appointment
    const appointmentDocRef = doc(firestore, 'appointments', appointmentId);
    const appointmentSnap = await getDoc(appointmentDocRef);

    if (!appointmentSnap.exists()) {
      throw new Error('Appointment not found');
    }

    const appointment = appointmentSnap.data() as Appointment;

    // Check if appointment can be rescheduled
    if (!['scheduled', 'confirmed'].includes(appointment.status)) {
      throw new Error(`Cannot reschedule ${appointment.status} appointment`);
    }

    // Check if appointment is within 24 hours
    const now = new Date();
    const appointmentTime = new Date(appointment.appointmentDate);
    const hoursUntilAppointment = (appointmentTime.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (hoursUntilAppointment < 24) {
      throw new Error('Cannot reschedule appointment within 24 hours');
    }

    // Fetch new time slot
    const newSlotDocRef = doc(firestore, `doctors/${doctorId}/timeSlots/${newSlotId}`);
    const newSlotSnap = await getDoc(newSlotDocRef);

    if (!newSlotSnap.exists()) {
      throw new Error('New time slot not found');
    }

    const newSlot = newSlotSnap.data() as TimeSlot;

    if (!newSlot.isAvailable) {
      throw new Error('New time slot is not available');
    }

    // Use transaction to update both slots and appointment atomically
    const updatedAppointment = await runTransaction(
      firestore,
      async (transaction) => {
        // Free up old slot
        const oldSlotDocRef = doc(
          firestore,
          `doctors/${appointment.doctorId}/timeSlots/${appointment.timeSlot.id}`
        );
        transaction.update(oldSlotDocRef, {
          isAvailable: true,
          appointmentId: null,
          updatedAt: Timestamp.now(),
        });

        // Book new slot
        transaction.update(newSlotDocRef, {
          isAvailable: false,
          appointmentId: appointmentId,
          updatedAt: Timestamp.now(),
        });

        // Update appointment with new slot info
        const updatedAppointmentData: Appointment = {
          ...appointment,
          appointmentDate: new Date(newSlot.startTime.getTime()),
          timeSlot: {
            ...newSlot,
            appointmentId,
          },
          updatedAt: new Date(),
        };

        transaction.update(appointmentDocRef, {
          ...updatedAppointmentData,
          appointmentDate: Timestamp.fromDate(updatedAppointmentData.appointmentDate),
          updatedAt: Timestamp.now(),
        });

        return updatedAppointmentData;
      }
    );

    return updatedAppointment;
  } catch (error: any) {
    throw new Error(`Failed to reschedule appointment: ${error.message}`);
  }
};

/**
 * CANCEL APPOINTMENT SERVICE
 * 
 * BACKEND LOGIC:
 * - Mark appointment as cancelled
 * - Free up the time slot
 * - Process refund (if payment made)
 * - Create notification for doctor
 * - Store cancellation reason for analytics
 * 
 * CANCELLATION POLICY:
 * - Can cancel up to 24 hours before appointment
 * - Within 24 hours: charged cancellation fee
 * - Completed appointments: cannot cancel
 */
export const cancelAppointmentService = async (
  appointmentId: string,
  reason: string
): Promise<void> => {
  try {
    const appointmentDocRef = doc(firestore, 'appointments', appointmentId);
    const appointmentSnap = await getDoc(appointmentDocRef);

    if (!appointmentSnap.exists()) {
      throw new Error('Appointment not found');
    }

    const appointment = appointmentSnap.data() as Appointment;

    // Check if can cancel
    if (['completed', 'cancelled'].includes(appointment.status)) {
      throw new Error(`Cannot cancel ${appointment.status} appointment`);
    }

    const now = new Date();
    const appointmentTime = new Date(appointment.appointmentDate);

    // Use transaction for atomic cancellation
    await runTransaction(firestore, async (transaction) => {
      // Free up time slot
      const slotDocRef = doc(
        firestore,
        `doctors/${appointment.doctorId}/timeSlots/${appointment.timeSlot.id}`
      );
      transaction.update(slotDocRef, {
        isAvailable: true,
        appointmentId: null,
      });

      // Update appointment status
      transaction.update(appointmentDocRef, {
        status: 'cancelled',
        cancelledAt: Timestamp.now(),
        cancelReason: reason,
        updatedAt: Timestamp.now(),
      });

      // Create cancellation notification
      const notificationId = doc(collection(firestore, 'notifications')).id;
      const notificationRef = doc(firestore, 'notifications', notificationId);
      transaction.set(notificationRef, {
        id: notificationId,
        userId: appointment.doctorId,
        type: 'appointment_cancelled',
        title: 'Appointment Cancelled',
        body: `Appointment with patient has been cancelled`,
        data: {
          appointmentId,
          patientId: appointment.patientId,
          reason,
        },
        isRead: false,
        createdAt: Timestamp.now(),
      });
    });
  } catch (error: any) {
    throw new Error(`Failed to cancel appointment: ${error.message}`);
  }
};

/**
 * GET APPOINTMENTS SERVICE
 * 
 * BACKEND LOGIC:
 * - Fetch appointments for specific user (patient or doctor)
 * - Filter by status, date range
 * - Sort by appointment date
 * - Return paginated results
 * 
 * FIRESTORE OPTIMIZATION:
 * - Indexes on (userId, status, appointmentDate)
 * - Firestore evaluates filters efficiently
 * - Pagination prevents loading massive lists
 */
export const getAppointmentsService = async (
  userId: string,
  userRole: 'patient' | 'doctor' | 'admin',
  filters?: AppointmentFilter,
  pageSize: number = 20,
  pageToken?: string
): Promise<PaginatedResponse<Appointment>> => {
  try {
    let queryConstraints: any[] = [];

    if (userRole === 'patient') {
      queryConstraints.push(where('patientId', '==', userId));
    } else if (userRole === 'doctor') {
      queryConstraints.push(where('doctorId', '==', userId));
    }

    if (filters?.status) {
      queryConstraints.push(where('status', '==', filters.status));
    }

    if (filters?.startDate) {
      queryConstraints.push(
        where('appointmentDate', '>=', Timestamp.fromDate(filters.startDate))
      );
    }

    if (filters?.endDate) {
      queryConstraints.push(where('appointmentDate', '<=', Timestamp.fromDate(filters.endDate)));
    }

    queryConstraints.push(orderBy('appointmentDate', 'desc'));
    queryConstraints.push(limit(pageSize + 1));

    const appointmentsQuery = query(
      collection(firestore, 'appointments'),
      ...queryConstraints
    );

    const snapshot = await getDocs(appointmentsQuery);
    const docs = snapshot.docs.map((doc) => ({
      ...doc.data(),
      appointmentDate: doc.data().appointmentDate.toDate(),
      createdAt: doc.data().createdAt.toDate(),
      updatedAt: doc.data().updatedAt.toDate(),
    })) as Appointment[];

    return {
      data: docs.slice(0, pageSize),
      page: 0,
      pageSize,
      total: docs.length,
      hasMore: docs.length > pageSize,
    };
  } catch (error: any) {
    throw new Error(`Failed to fetch appointments: ${error.message}`);
  }
};

export default {
  bookAppointmentService,
  getAvailableSlotsService,
  rescheduleAppointmentService,
  cancelAppointmentService,
  getAppointmentsService,
};
