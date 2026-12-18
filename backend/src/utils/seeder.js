const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');
const MedicationReminder = require('../models/MedicationReminder');
const Notification = require('../models/Notification');
const { formatLocalDate: formatDateStr } = require('./dateUtils');

/**
 * Seeds the database with default Indian-origin demo profiles, doctor directory, and sample clinical data.
 */
const seedDatabase = async () => {
  try {
    // Demo Doctors List (Indian-origin profiles)
    const doctorsList = [
      {
        email: 'doctor@smartcare.com', // Primary Demo Doctor
        name: 'Dr. Ananya Sharma',
        phone: '+91 98201 28310',
        specialization: 'Cardiology',
        qualification: 'MBBS, MD, DM (AIIMS New Delhi)',
        experience: 12,
        workingDays: [1, 2, 3, 4, 5],
        workingHours: { start: '09:00', end: '17:00' },
        profilePhoto: '/doctors/sarah.png'
      },
      {
        email: 'aarav.mehta@smartcare.com',
        name: 'Dr. Aarav Mehta',
        phone: '+91 98201 88110',
        specialization: 'Neurology',
        qualification: 'MBBS, MD, DM (NIMHANS Bengaluru)',
        experience: 8,
        workingDays: [1, 2, 3, 4],
        workingHours: { start: '10:00', end: '16:00' },
        profilePhoto: '/doctors/james.png'
      },
      {
        email: 'priya.nair@smartcare.com',
        name: 'Dr. Priya Nair',
        phone: '+91 98201 33220',
        specialization: 'Dermatology',
        qualification: 'MBBS, MD (CMC Vellore)',
        experience: 10,
        workingDays: [2, 3, 4, 5],
        workingHours: { start: '09:00', end: '15:30' },
        profilePhoto: '/doctors/emily.png'
      },
      {
        email: 'rajesh.kulkarni@smartcare.com',
        name: 'Dr. Rajesh Kulkarni',
        phone: '+91 98201 44550',
        specialization: 'General Medicine',
        qualification: 'MBBS, MD (KEM Hospital Mumbai)',
        experience: 15,
        workingDays: [1, 2, 3, 4, 5],
        workingHours: { start: '08:30', end: '17:30' },
        profilePhoto: '/doctors/michael.png'
      },
      {
        email: 'sneha.deshmukh@smartcare.com',
        name: 'Dr. Sneha Deshmukh',
        phone: '+91 98201 55660',
        specialization: 'Pediatrics',
        qualification: 'MBBS, MD Pediatrics (BJMC Pune)',
        experience: 7,
        workingDays: [1, 2, 3, 5],
        workingHours: { start: '09:00', end: '16:30' },
        profilePhoto: '/doctors/sophia.png'
      },
      {
        email: 'vikram.malhotra@smartcare.com',
        name: 'Dr. Vikram Malhotra',
        phone: '+91 98201 77880',
        specialization: 'Orthopedics',
        qualification: 'MBBS, MS Ortho (PGIMER Chandigarh)',
        experience: 11,
        workingDays: [1, 3, 5],
        workingHours: { start: '09:00', end: '15:00' },
        profilePhoto: '/doctors/david.png'
      },
      {
        email: 'kavita.iyer@smartcare.com',
        name: 'Dr. Kavita Iyer',
        phone: '+91 98201 12340',
        specialization: 'Psychiatry',
        qualification: 'MBBS, MD Psychiatry (Madras Medical College)',
        experience: 9,
        workingDays: [1, 2, 4, 5],
        workingHours: { start: '09:30', end: '17:00' },
        profilePhoto: '/doctors/olivia.png'
      },
      {
        email: 'rohan.joshi@smartcare.com',
        name: 'Dr. Rohan Joshi',
        phone: '+91 98201 56780',
        specialization: 'Gynecology',
        qualification: 'MBBS, MS OB-GYN (MAMC New Delhi)',
        experience: 14,
        workingDays: [1, 2, 3, 4],
        workingHours: { start: '08:00', end: '16:00' },
        profilePhoto: '/doctors/daniel.png'
      },
      {
        email: 'aditya.verma@smartcare.com',
        name: 'Dr. Aditya Verma',
        phone: '+91 98201 90120',
        specialization: 'Dentistry',
        qualification: 'BDS, MDS (Maulana Azad Dental Delhi)',
        experience: 6,
        workingDays: [1, 2, 4, 5],
        workingHours: { start: '09:00', end: '17:00' },
        profilePhoto: '/doctors/matthew.png'
      },
      {
        email: 'meera.krishnan@smartcare.com',
        name: 'Dr. Meera Krishnan',
        phone: '+91 98201 34560',
        specialization: 'ENT',
        qualification: 'MBBS, MS ENT (JIPMER Puducherry)',
        experience: 13,
        workingDays: [2, 3, 5],
        workingHours: { start: '09:00', end: '17:00' },
        profilePhoto: '/doctors/elizabeth.png'
      },
      {
        email: 'siddharth.patel@smartcare.com',
        name: 'Dr. Siddharth Patel',
        phone: '+91 98201 78900',
        specialization: 'Cardiology',
        qualification: 'MBBS, MD, DM (UN Mehta Institute Ahmedabad)',
        experience: 16,
        workingDays: [1, 2, 3, 5],
        workingHours: { start: '09:00', end: '16:00' },
        profilePhoto: '/doctors/christopher.png'
      },
      {
        email: 'divya.rao@smartcare.com',
        name: 'Dr. Divya Rao',
        phone: '+91 98201 21430',
        specialization: 'General Medicine',
        qualification: 'MBBS, MD (KMC Manipal)',
        experience: 5,
        workingDays: [1, 2, 3, 4, 5],
        workingHours: { start: '09:00', end: '17:00' },
        profilePhoto: '/doctors/isabella.png'
      }
    ];

    console.log('[Seeder] Starting database seeding for Smart Care...');

    // 1. Ensure Admin account
    const adminUser = await User.findOne({ role: 'admin' });
    if (!adminUser) {
      await User.create({
        email: 'admin@smartcare.com',
        password: 'SmartCare123',
        role: 'admin',
      });
      console.log('[Seeder] Admin account seeded: admin@smartcare.com');
    } else {
      if (!(await adminUser.comparePassword('SmartCare123'))) {
        adminUser.password = 'SmartCare123';
        await adminUser.save();
        console.log('[Seeder] Admin account password reset to SmartCare123');
      }
    }

    // 2. Ensure Demo Patient account exists, password is correct, and uses Indian-origin profile
    let patientUser = await User.findOne({ email: 'patient@smartcare.com' });
    let demoPatientProfile = null;
    if (!patientUser) {
      patientUser = await User.create({
        email: 'patient@smartcare.com',
        password: 'SmartCare123',
        role: 'patient',
      });
      demoPatientProfile = await Patient.create({
        userId: patientUser._id,
        name: 'Arjun Deshpande',
        phone: '+91 98201 99880',
        gender: 'male',
        dateOfBirth: new Date('1994-04-12'),
        medicalHistory: 'Diagnosed with mild seasonal asthma in 2021. Penicillin allergy.',
      });
      console.log('[Seeder] Demo Patient seeded: patient@smartcare.com');
    } else {
      if (!(await patientUser.comparePassword('SmartCare123'))) {
        patientUser.password = 'SmartCare123';
        await patientUser.save();
        console.log('[Seeder] Patient account password reset to SmartCare123');
      }
      demoPatientProfile = await Patient.findOne({ userId: patientUser._id });
      if (demoPatientProfile && demoPatientProfile.name === 'Alex Mercer') {
        demoPatientProfile.name = 'Arjun Deshpande';
        demoPatientProfile.phone = '+91 98201 99880';
        await demoPatientProfile.save();
        console.log('[Seeder] Demo Patient updated to Arjun Deshpande');
      }
    }

    // Remove legacy non-Indian demo doctors if present from an earlier seed
    const legacyDoctorEmails = [
      'james.brown@smartcare.com',
      'emily.davis@smartcare.com',
      'michael.johnson@smartcare.com',
      'sophia.lee@smartcare.com',
      'david.miller@smartcare.com',
      'olivia.taylor@smartcare.com',
      'daniel.harris@smartcare.com',
      'matthew.clark@smartcare.com',
      'elizabeth.lewis@smartcare.com',
      'christopher.robinson@smartcare.com',
      'isabella.walker@smartcare.com'
    ];
    for (const legacyEmail of legacyDoctorEmails) {
      const legacyUser = await User.findOne({ email: legacyEmail });
      if (legacyUser) {
        const legacyDoc = await Doctor.findOne({ userId: legacyUser._id });
        if (legacyDoc) await Doctor.findByIdAndDelete(legacyDoc._id);
        await User.findByIdAndDelete(legacyUser._id);
        console.log(`[Seeder] Removed legacy demo doctor: ${legacyEmail}`);
      }
    }

    const createDemoDoctor = async (doc) => {
      const user = await User.create({
        email: doc.email,
        password: 'SmartCare123',
        role: 'doctor',
      });

      const doctorProfile = await Doctor.create({
        userId: user._id,
        name: doc.name,
        phone: doc.phone,
        specialization: doc.specialization,
        qualification: doc.qualification,
        experience: doc.experience,
        workingDays: doc.workingDays,
        workingHours: doc.workingHours,
        slotDuration: 30,
        maxPatientsPerDay: 15,
        profilePhoto: doc.profilePhoto,
        isActive: true,
      });
      console.log(`[Seeder] Seeded Doctor: ${doc.email}`);
      return doctorProfile;
    };

    // 3. Check doctors and create/update as needed
    const docCount = await Doctor.countDocuments();
    if (docCount === 0) {
      for (const doc of doctorsList) {
        await createDemoDoctor(doc);
      }
      console.log('[Seeder] All demo doctors successfully seeded.');
    } else {
      // Update existing demo doctors and create any missing ones
      for (const doc of doctorsList) {
        const doctorUser = await User.findOne({ email: doc.email });

        if (doctorUser) {
          if (!(await doctorUser.comparePassword('SmartCare123'))) {
            doctorUser.password = 'SmartCare123';
            await doctorUser.save();
          }

          await Doctor.findOneAndUpdate(
            { userId: doctorUser._id },
            {
              name: doc.name,
              phone: doc.phone,
              specialization: doc.specialization,
              qualification: doc.qualification,
              experience: doc.experience,
              workingDays: doc.workingDays,
              workingHours: doc.workingHours,
              profilePhoto: doc.profilePhoto,
            }
          );

          console.log(`[Seeder] Updated ${doc.name}`);
        } else {
          await createDemoDoctor(doc);
        }
      }

      console.log('[Seeder] Existing doctor profiles updated.');
    }

    // 4. Seed sample appointments, medication reminders, and notifications if clinical demo data is absent
    const reminderCount = await MedicationReminder.countDocuments();
    if (reminderCount === 0 && demoPatientProfile) {
      const primaryDoctorUser = await User.findOne({ email: 'doctor@smartcare.com' });
      const neuroDoctorUser = await User.findOne({ email: 'aarav.mehta@smartcare.com' });
      const primaryDoctor = primaryDoctorUser ? await Doctor.findOne({ userId: primaryDoctorUser._id }) : null;
      const neuroDoctor = neuroDoctorUser ? await Doctor.findOne({ userId: neuroDoctorUser._id }) : null;

      if (primaryDoctor && neuroDoctor) {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        const twoDaysAgo = new Date(today);
        twoDaysAgo.setDate(today.getDate() - 2);
        const fiveDaysLater = new Date(today);
        fiveDaysLater.setDate(today.getDate() + 5);

        const todayStr = formatDateStr(today);
        const tomorrowStr = formatDateStr(tomorrow);
        const twoDaysAgoStr = formatDateStr(twoDaysAgo);

        // Completed past appointment with clinical notes + AI post-visit summary
        const completedAppt = await Appointment.create({
          patientId: demoPatientProfile._id,
          doctorId: primaryDoctor._id,
          date: twoDaysAgoStr,
          time: '11:00',
          symptoms: {
            text: 'Occasional chest tightness and mild breathlessness after brisk walking',
            duration: '5 days',
            severity: 'medium',
            currentMedication: 'Salbutamol inhaler as needed',
            allergies: 'Penicillin',
            notes: 'No fever or radiating pain.',
          },
          aiPreVisitSummary: {
            urgencyLevel: 'Medium',
            chiefComplaint: 'Exertional chest tightness with mild dyspnea in a patient with mild seasonal asthma.',
            suggestedQuestions: [
              'Does the tightness worsen with cold air or allergens?',
              'Have you needed your rescue inhaler more frequently this week?',
              'Are you experiencing palpitations or dizziness during exertion?',
            ],
          },
          status: 'completed',
          diagnosis: 'Mild exercise-induced bronchospasm with borderline blood pressure',
          prescription: 'Montelukast 10mg - 1 tablet - Night\nParacetamol 500mg - 1 tablet - Twice Daily',
          clinicalNotes: 'Lungs clear on auscultation, SpO2 98%, BP 128/82 mmHg. Advised steam inhalation and follow-up ECG if symptoms recur.',
          aiPostVisitSummary: {
            diagnosisExplanation: 'Your symptoms point to mild airway sensitivity during physical exertion along with slightly elevated blood pressure.',
            medicationSchedule: 'Take Montelukast 10mg at night and Paracetamol 500mg twice daily after meals for 7 days.',
            precautions: 'Avoid cold dusty air during morning walks and keep your rescue inhaler accessible.',
            followUpInstructions: 'Return for a routine cardiology checkup in 2 weeks or earlier if chest discomfort increases.',
          },
        });

        // Today's booked appointment
        await Appointment.create({
          patientId: demoPatientProfile._id,
          doctorId: neuroDoctor._id,
          date: todayStr,
          time: '14:00',
          symptoms: {
            text: 'Tension headache and mild eye strain after long screen hours',
            duration: '3 days',
            severity: 'low',
            currentMedication: 'None',
            allergies: 'Penicillin',
            notes: 'Better after rest.',
          },
          aiPreVisitSummary: {
            urgencyLevel: 'Low',
            chiefComplaint: 'Recurrent tension-type headache associated with prolonged screen exposure.',
            suggestedQuestions: [
              'How many hours per day do you spend on screens?',
              'Is the headache accompanied by nausea or light sensitivity?',
              'Have hydration and sleep patterns been regular this week?',
            ],
          },
          status: 'booked',
        });

        // Upcoming tomorrow appointment
        await Appointment.create({
          patientId: demoPatientProfile._id,
          doctorId: primaryDoctor._id,
          date: tomorrowStr,
          time: '10:30',
          symptoms: {
            text: 'Routine cardiology follow-up and blood pressure review',
            duration: '1 week',
            severity: 'low',
            currentMedication: 'Montelukast 10mg',
            allergies: 'Penicillin',
            notes: 'Feeling much better since last visit.',
          },
          aiPreVisitSummary: {
            urgencyLevel: 'Low',
            chiefComplaint: 'Scheduled post-visit cardiology follow-up and blood pressure monitoring.',
            suggestedQuestions: [
              'Have your morning blood pressure readings remained stable?',
              'Have you noticed any side effects from the prescribed medication?',
              'Are you able to complete light walks comfortably?',
            ],
          },
          status: 'booked',
        });

        // Seed active medication reminders from completed consultation
        await MedicationReminder.create({
          appointmentId: completedAppt._id,
          patientId: demoPatientProfile._id,
          medicineName: 'Montelukast 10mg',
          dosage: '1 tablet',
          frequency: 'Night',
          startDate: twoDaysAgo,
          endDate: fiveDaysLater,
          isActive: true,
        });

        await MedicationReminder.create({
          appointmentId: completedAppt._id,
          patientId: demoPatientProfile._id,
          medicineName: 'Paracetamol 500mg',
          dosage: '1 tablet',
          frequency: 'Twice Daily',
          startDate: twoDaysAgo,
          endDate: fiveDaysLater,
          isActive: true,
        });

        // Seed sample notifications
        await Notification.create({
          userId: patientUser._id,
          title: 'Appointment Confirmed',
          message: `Your follow-up with ${primaryDoctor.name} is scheduled for ${tomorrowStr} at 10:30.`,
          type: 'appointment',
          isRead: false,
        });

        await Notification.create({
          userId: patientUser._id,
          title: 'Medication Schedule Active',
          message: 'Daily reminders for Montelukast 10mg and Paracetamol 500mg have been added.',
          type: 'reminder',
          isRead: false,
        });

        await Notification.create({
          userId: primaryDoctorUser._id,
          title: 'Upcoming Consultation',
          message: `Arjun Deshpande is scheduled with you on ${tomorrowStr} at 10:30.`,
          type: 'appointment',
          isRead: false,
        });

        console.log('[Seeder] Sample appointments, medication reminders, and notifications seeded.');
      }
    }
  } catch (error) {
    console.error('[Seeder Error] Failed database seeding:', error.message);
  }
};

module.exports = {
  seedDatabase,
};
