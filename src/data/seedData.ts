import {
  Bed,
  BedType,
  DailyMetric,
  DepartmentName,
  Patient,
  StaffMember,
} from '../types/hospital';

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().split('T')[0];
}

function formatShortDate(iso: string): string {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export const DEPARTMENT_INFO: Record<
  DepartmentName,
  { floor: string; head: string; description: string; targetWaitMin: number; bedType: BedType }
> = {
  Emergency: {
    floor: 'Ground Floor · Wing A',
    head: 'Dr. Priya Nair',
    description: '24/7 trauma care, acute stabilization, and urgent triage intake.',
    targetWaitMin: 15,
    bedType: 'Emergency',
  },
  ICU: {
    floor: '3rd Floor · Wing B',
    head: 'Dr. Marcus Holloway',
    description: 'Intensive critical care monitoring with ventilator-equipped suites.',
    targetWaitMin: 10,
    bedType: 'ICU',
  },
  Cardiology: {
    floor: '2nd Floor · Wing A',
    head: 'Dr. Elena Rostova',
    description: 'Cardiac telemetry, interventional heart care, and recovery units.',
    targetWaitMin: 25,
    bedType: 'Telemetry',
  },
  Pediatrics: {
    floor: '4th Floor · Wing A',
    head: 'Dr. Samuel Osei',
    description: 'Comprehensive inpatient and emergency care for infants and children.',
    targetWaitMin: 20,
    bedType: 'Pediatric',
  },
  'General Medicine': {
    floor: '2nd Floor · Wing B',
    head: 'Dr. Ananya Sharma',
    description: 'Internal medicine, observation wards, and chronic condition management.',
    targetWaitMin: 30,
    bedType: 'General',
  },
  Surgery: {
    floor: '3rd Floor · Wing A',
    head: 'Dr. David Kim',
    description: 'Pre-operative preparation and post-surgical inpatient recovery bays.',
    targetWaitMin: 25,
    bedType: 'Surgical',
  },
};

export function createSeedBeds(): Bed[] {
  const beds: Bed[] = [];
  const specs: Array<{ dept: DepartmentName; prefix: string; count: number; roomStart: number; type: BedType }> = [
    { dept: 'Emergency', prefix: 'ER', count: 8, roomStart: 101, type: 'Emergency' },
    { dept: 'ICU', prefix: 'ICU', count: 6, roomStart: 301, type: 'ICU' },
    { dept: 'Cardiology', prefix: 'CARD', count: 8, roomStart: 201, type: 'Telemetry' },
    { dept: 'Pediatrics', prefix: 'PED', count: 6, roomStart: 401, type: 'Pediatric' },
    { dept: 'General Medicine', prefix: 'GEN', count: 8, roomStart: 221, type: 'General' },
    { dept: 'Surgery', prefix: 'SURG', count: 6, roomStart: 321, type: 'Surgical' },
  ];

  for (const s of specs) {
    for (let i = 1; i <= s.count; i++) {
      beds.push({
        id: `${s.prefix}-${String(i).padStart(2, '0')}`,
        room: `Room ${s.roomStart + i - 1}`,
        department: s.dept,
        type: s.type,
        status: 'Available',
      });
    }
  }

  // Mark 2 beds as Cleaning for realism
  const cleaningIds = ['GEN-08', 'CARD-08'];
  for (const b of beds) {
    if (cleaningIds.includes(b.id)) {
      b.status = 'Cleaning';
    }
  }

  return beds;
}

export function createSeedStaff(): StaffMember[] {
  return [
    // Emergency (2 doctors, 3 nurses)
    { id: 'STF-01', name: 'Dr. Priya Nair', role: 'Doctor', specialty: 'Emergency Medicine', department: 'Emergency', shift: 'Morning', status: 'On Duty', phone: '555-0101', experienceYears: 11 },
    { id: 'STF-02', name: 'Dr. Lucas Bennett', role: 'Doctor', specialty: 'Trauma Care', department: 'Emergency', shift: 'Evening', status: 'Available', phone: '555-0102', experienceYears: 7 },
    { id: 'STF-03', name: 'Hannah Brooks', role: 'Nurse', specialty: 'Triage Nursing', department: 'Emergency', shift: 'Morning', status: 'On Duty', phone: '555-0103', experienceYears: 6 },
    { id: 'STF-04', name: 'Rohan Patel', role: 'Nurse', specialty: 'Acute Care', department: 'Emergency', shift: 'Morning', status: 'On Break', phone: '555-0104', experienceYears: 4 },
    { id: 'STF-05', name: 'Megan Diaz', role: 'Nurse', specialty: 'Emergency RN', department: 'Emergency', shift: 'Night', status: 'Off Shift', phone: '555-0105', experienceYears: 5 },

    // ICU (2 doctors, 2 nurses — intentionally tight for AI Staff Agent demo!)
    { id: 'STF-06', name: 'Dr. Marcus Holloway', role: 'Doctor', specialty: 'Critical Care', department: 'ICU', shift: 'Morning', status: 'On Duty', phone: '555-0106', experienceYears: 14 },
    { id: 'STF-07', name: 'Dr. Neha Kulkarni', role: 'Doctor', specialty: 'Pulmonology', department: 'ICU', shift: 'Night', status: 'Off Shift', phone: '555-0107', experienceYears: 9 },
    { id: 'STF-08', name: 'Claire Watson', role: 'Nurse', specialty: 'ICU Specialist RN', department: 'ICU', shift: 'Morning', status: 'On Duty', phone: '555-0108', experienceYears: 8 },
    { id: 'STF-09', name: 'Omar Hassan', role: 'Nurse', specialty: 'Critical Care RN', department: 'ICU', shift: 'Evening', status: 'Available', phone: '555-0109', experienceYears: 6 },

    // Cardiology (2 doctors, 2 nurses)
    { id: 'STF-10', name: 'Dr. Elena Rostova', role: 'Doctor', specialty: 'Interventional Cardiology', department: 'Cardiology', shift: 'Morning', status: 'Available', phone: '555-0110', experienceYears: 13 },
    { id: 'STF-11', name: 'Dr. Arjun Mehta', role: 'Doctor', specialty: 'Heart Failure', department: 'Cardiology', shift: 'Evening', status: 'On Duty', phone: '555-0111', experienceYears: 8 },
    { id: 'STF-12', name: 'Sofia Alvarez', role: 'Nurse', specialty: 'Telemetry RN', department: 'Cardiology', shift: 'Morning', status: 'Available', phone: '555-0112', experienceYears: 7 },
    { id: 'STF-13', name: 'Noah Lindqvist', role: 'Nurse', specialty: 'Cardiac Care RN', department: 'Cardiology', shift: 'Morning', status: 'On Duty', phone: '555-0113', experienceYears: 4 },

    // Pediatrics (2 doctors, 2 nurses)
    { id: 'STF-14', name: 'Dr. Samuel Osei', role: 'Doctor', specialty: 'General Pediatrics', department: 'Pediatrics', shift: 'Morning', status: 'Available', phone: '555-0114', experienceYears: 10 },
    { id: 'STF-15', name: 'Dr. Chloe Park', role: 'Doctor', specialty: 'Pediatric Emergency', department: 'Pediatrics', shift: 'Evening', status: 'Available', phone: '555-0115', experienceYears: 6 },
    { id: 'STF-16', name: 'Grace Miller', role: 'Nurse', specialty: 'Pediatric RN', department: 'Pediatrics', shift: 'Morning', status: 'Available', phone: '555-0116', experienceYears: 5 },
    { id: 'STF-17', name: 'Daniel Ortiz', role: 'Nurse', specialty: 'NICU/Peds RN', department: 'Pediatrics', shift: 'Night', status: 'Off Shift', phone: '555-0117', experienceYears: 6 },

    // General Medicine (2 doctors, 3 nurses)
    { id: 'STF-18', name: 'Dr. Ananya Sharma', role: 'Doctor', specialty: 'Internal Medicine', department: 'General Medicine', shift: 'Morning', status: 'Available', phone: '555-0118', experienceYears: 12 },
    { id: 'STF-19', name: 'Dr. Thomas Wright', role: 'Doctor', specialty: 'Hospitalist', department: 'General Medicine', shift: 'Evening', status: 'On Duty', phone: '555-0119', experienceYears: 7 },
    { id: 'STF-20', name: 'Olivia Chen', role: 'Nurse', specialty: 'Med-Surg RN', department: 'General Medicine', shift: 'Morning', status: 'Available', phone: '555-0120', experienceYears: 5 },
    { id: 'STF-21', name: 'Ethan Foster', role: 'Nurse', specialty: 'Charge Nurse', department: 'General Medicine', shift: 'Morning', status: 'On Duty', phone: '555-0121', experienceYears: 9 },
    { id: 'STF-22', name: 'Fatima Zahra', role: 'Nurse', specialty: 'General Ward RN', department: 'General Medicine', shift: 'Evening', status: 'Available', phone: '555-0122', experienceYears: 3 },

    // Surgery (2 doctors, 2 nurses)
    { id: 'STF-23', name: 'Dr. David Kim', role: 'Doctor', specialty: 'General Surgery', department: 'Surgery', shift: 'Morning', status: 'On Duty', phone: '555-0123', experienceYears: 15 },
    { id: 'STF-24', name: 'Dr. Rachel Green', role: 'Doctor', specialty: 'Orthopedic Surgery', department: 'Surgery', shift: 'Evening', status: 'Available', phone: '555-0124', experienceYears: 10 },
    { id: 'STF-25', name: 'Ben Carter', role: 'Nurse', specialty: 'Pre/Post-Op RN', department: 'Surgery', shift: 'Morning', status: 'On Duty', phone: '555-0125', experienceYears: 6 },
    { id: 'STF-26', name: 'Kavya Rao', role: 'Nurse', specialty: 'Surgical RN', department: 'Surgery', shift: 'Morning', status: 'Available', phone: '555-0126', experienceYears: 4 },
  ];
}

export function createSeedPatients(): Patient[] {
  return [
    // Emergency (6 admitted + 2 waiting -> high pressure!)
    { id: 'PT-1001', name: 'Vikram Deshmukh', age: 58, gender: 'Male', department: 'Emergency', diagnosis: 'Acute chest discomfort', priority: 'Critical', status: 'Admitted', admissionDate: daysAgoIso(0), waitMinutes: 12, bedId: 'ER-01', assignedDoctorId: 'STF-01', phone: '555-2101', notes: 'ECG continuous monitoring ordered.' },
    { id: 'PT-1002', name: 'Sarah Jenkins', age: 34, gender: 'Female', department: 'Emergency', diagnosis: 'Fractured wrist (fall)', priority: 'High', status: 'Admitted', admissionDate: daysAgoIso(0), waitMinutes: 28, bedId: 'ER-02', assignedDoctorId: 'STF-01', phone: '555-2102' },
    { id: 'PT-1003', name: 'Miguel Torres', age: 47, gender: 'Male', department: 'Emergency', diagnosis: 'Severe asthma exacerbation', priority: 'Critical', status: 'Admitted', admissionDate: daysAgoIso(0), waitMinutes: 9, bedId: 'ER-03', assignedDoctorId: 'STF-02', phone: '555-2103' },
    { id: 'PT-1004', name: 'Emily Novak', age: 29, gender: 'Female', department: 'Emergency', diagnosis: 'Dehydration & high fever', priority: 'Standard', status: 'Admitted', admissionDate: daysAgoIso(1), waitMinutes: 34, bedId: 'ER-04', assignedDoctorId: 'STF-01', phone: '555-2104' },
    { id: 'PT-1005', name: 'Harsh Verma', age: 62, gender: 'Male', department: 'Emergency', diagnosis: 'Head trauma observation', priority: 'High', status: 'Admitted', admissionDate: daysAgoIso(0), waitMinutes: 19, bedId: 'ER-05', assignedDoctorId: 'STF-02', phone: '555-2105' },
    { id: 'PT-1006', name: 'Laura Bennett', age: 41, gender: 'Female', department: 'Emergency', diagnosis: 'Abdominal pain evaluation', priority: 'High', status: 'Admitted', admissionDate: daysAgoIso(0), waitMinutes: 24, bedId: 'ER-06', assignedDoctorId: 'STF-01', phone: '555-2106' },
    { id: 'PT-1007', name: 'Jason Reed', age: 53, gender: 'Male', department: 'Emergency', diagnosis: 'Hypertensive spike', priority: 'High', status: 'Waiting', admissionDate: daysAgoIso(0), waitMinutes: 46, phone: '555-2107', notes: 'Waiting for ER bay stabilization.' },
    { id: 'PT-1008', name: 'Meera Krishnan', age: 25, gender: 'Female', department: 'Emergency', diagnosis: 'Allergic reaction', priority: 'High', status: 'Waiting', admissionDate: daysAgoIso(0), waitMinutes: 38, phone: '555-2108' },

    // ICU (5 admitted out of 6 beds -> 83.3% occupancy, near critical!)
    { id: 'PT-1009', name: 'Arthur Pendelton', age: 71, gender: 'Male', department: 'ICU', diagnosis: 'Respiratory failure', priority: 'Critical', status: 'Admitted', admissionDate: daysAgoIso(3), waitMinutes: 6, bedId: 'ICU-01', assignedDoctorId: 'STF-06', phone: '555-2109', notes: 'Mechanical ventilation active.' },
    { id: 'PT-1010', name: 'Sunita Kapoor', age: 64, gender: 'Female', department: 'ICU', diagnosis: 'Septic shock recovery', priority: 'Critical', status: 'Admitted', admissionDate: daysAgoIso(2), waitMinutes: 8, bedId: 'ICU-02', assignedDoctorId: 'STF-06', phone: '555-2110' },
    { id: 'PT-1011', name: 'Robert Alvarez', age: 69, gender: 'Male', department: 'ICU', diagnosis: 'Post-cardiac arrest care', priority: 'Critical', status: 'Admitted', admissionDate: daysAgoIso(4), waitMinutes: 5, bedId: 'ICU-03', assignedDoctorId: 'STF-07', phone: '555-2111' },
    { id: 'PT-1012', name: 'Diana Cooper', age: 56, gender: 'Female', department: 'ICU', diagnosis: 'Acute stroke monitoring', priority: 'Critical', status: 'Admitted', admissionDate: daysAgoIso(1), waitMinutes: 10, bedId: 'ICU-04', assignedDoctorId: 'STF-06', phone: '555-2112' },
    { id: 'PT-1013', name: 'Kenneth Wu', age: 74, gender: 'Male', department: 'ICU', diagnosis: 'Severe pneumonia', priority: 'Critical', status: 'Admitted', admissionDate: daysAgoIso(2), waitMinutes: 14, bedId: 'ICU-05', assignedDoctorId: 'STF-06', phone: '555-2113' },

    // Cardiology (5 admitted + 1 waiting)
    { id: 'PT-1014', name: 'Rajesh Iyer', age: 60, gender: 'Male', department: 'Cardiology', diagnosis: 'Atrial fibrillation', priority: 'High', status: 'Admitted', admissionDate: daysAgoIso(2), waitMinutes: 22, bedId: 'CARD-01', assignedDoctorId: 'STF-10', phone: '555-2114' },
    { id: 'PT-1015', name: 'Evelyn Hayes', age: 67, gender: 'Female', department: 'Cardiology', diagnosis: 'Congestive heart failure', priority: 'High', status: 'Admitted', admissionDate: daysAgoIso(3), waitMinutes: 18, bedId: 'CARD-02', assignedDoctorId: 'STF-11', phone: '555-2115' },
    { id: 'PT-1016', name: 'George Morales', age: 55, gender: 'Male', department: 'Cardiology', diagnosis: 'Post-angioplasty watch', priority: 'Standard', status: 'Admitted', admissionDate: daysAgoIso(1), waitMinutes: 25, bedId: 'CARD-03', assignedDoctorId: 'STF-10', phone: '555-2116' },
    { id: 'PT-1017', name: 'Nadia Ivanova', age: 62, gender: 'Female', department: 'Cardiology', diagnosis: 'Stable angina workup', priority: 'Standard', status: 'Admitted', admissionDate: daysAgoIso(2), waitMinutes: 30, bedId: 'CARD-04', assignedDoctorId: 'STF-11', phone: '555-2117' },
    { id: 'PT-1018', name: 'Peter Lawson', age: 59, gender: 'Male', department: 'Cardiology', diagnosis: 'Arrhythmia evaluation', priority: 'High', status: 'Admitted', admissionDate: daysAgoIso(0), waitMinutes: 27, bedId: 'CARD-05', assignedDoctorId: 'STF-10', phone: '555-2118' },
    { id: 'PT-1019', name: 'Kavita Menon', age: 52, gender: 'Female', department: 'Cardiology', diagnosis: 'Palpitations & dizziness', priority: 'Standard', status: 'Waiting', admissionDate: daysAgoIso(0), waitMinutes: 33, phone: '555-2119' },

    // Pediatrics (3 admitted)
    { id: 'PT-1020', name: 'Aarav Singh', age: 7, gender: 'Male', department: 'Pediatrics', diagnosis: 'Viral gastroenteritis', priority: 'Standard', status: 'Admitted', admissionDate: daysAgoIso(1), waitMinutes: 15, bedId: 'PED-01', assignedDoctorId: 'STF-14', phone: '555-2120' },
    { id: 'PT-1021', name: 'Lily Thompson', age: 5, gender: 'Female', department: 'Pediatrics', diagnosis: 'Acute bronchitis', priority: 'High', status: 'Admitted', admissionDate: daysAgoIso(2), waitMinutes: 12, bedId: 'PED-02', assignedDoctorId: 'STF-15', phone: '555-2121' },
    { id: 'PT-1022', name: 'Zain Malik', age: 11, gender: 'Male', department: 'Pediatrics', diagnosis: 'Observation post-concussion', priority: 'Standard', status: 'Admitted', admissionDate: daysAgoIso(0), waitMinutes: 18, bedId: 'PED-03', assignedDoctorId: 'STF-14', phone: '555-2122' },

    // General Medicine (4 admitted + 1 waiting)
    { id: 'PT-1023', name: 'Margaret Shaw', age: 70, gender: 'Female', department: 'General Medicine', diagnosis: 'Diabetic ketoacidosis recovery', priority: 'High', status: 'Admitted', admissionDate: daysAgoIso(3), waitMinutes: 26, bedId: 'GEN-01', assignedDoctorId: 'STF-18', phone: '555-2123' },
    { id: 'PT-1024', name: 'Siddharth Joshi', age: 44, gender: 'Male', department: 'General Medicine', diagnosis: 'Dengue fever monitoring', priority: 'High', status: 'Admitted', admissionDate: daysAgoIso(2), waitMinutes: 21, bedId: 'GEN-02', assignedDoctorId: 'STF-19', phone: '555-2124' },
    { id: 'PT-1025', name: 'Rachel Kim', age: 38, gender: 'Female', department: 'General Medicine', diagnosis: 'Severe migraine & vertigo', priority: 'Standard', status: 'Admitted', admissionDate: daysAgoIso(1), waitMinutes: 29, bedId: 'GEN-03', assignedDoctorId: 'STF-18', phone: '555-2125' },
    { id: 'PT-1026', name: 'Anthony Russo', age: 63, gender: 'Male', department: 'General Medicine', diagnosis: 'Renal infection IV therapy', priority: 'Standard', status: 'Admitted', admissionDate: daysAgoIso(2), waitMinutes: 24, bedId: 'GEN-04', assignedDoctorId: 'STF-19', phone: '555-2126' },
    { id: 'PT-1027', name: 'Priyanka Das', age: 31, gender: 'Female', department: 'General Medicine', diagnosis: 'Persistent viral fever', priority: 'Standard', status: 'Waiting', admissionDate: daysAgoIso(0), waitMinutes: 31, phone: '555-2127' },

    // Surgery (4 admitted)
    { id: 'PT-1028', name: 'James Holloway', age: 49, gender: 'Male', department: 'Surgery', diagnosis: 'Post-appendectomy recovery', priority: 'Standard', status: 'Admitted', admissionDate: daysAgoIso(1), waitMinutes: 16, bedId: 'SURG-01', assignedDoctorId: 'STF-23', phone: '555-2128' },
    { id: 'PT-1029', name: 'Sophia Patel', age: 57, gender: 'Female', department: 'Surgery', diagnosis: 'Knee replacement recovery', priority: 'Standard', status: 'Admitted', admissionDate: daysAgoIso(2), waitMinutes: 20, bedId: 'SURG-02', assignedDoctorId: 'STF-24', phone: '555-2129' },
    { id: 'PT-1030', name: 'William Price', age: 66, gender: 'Male', department: 'Surgery', diagnosis: 'Gallbladder surgery prep', priority: 'High', status: 'Admitted', admissionDate: daysAgoIso(0), waitMinutes: 22, bedId: 'SURG-03', assignedDoctorId: 'STF-23', phone: '555-2130' },
    { id: 'PT-1031', name: 'Aisha Rahman', age: 42, gender: 'Female', department: 'Surgery', diagnosis: 'Hernia repair observation', priority: 'Standard', status: 'Admitted', admissionDate: daysAgoIso(1), waitMinutes: 19, bedId: 'SURG-04', assignedDoctorId: 'STF-24', phone: '555-2131' },

    // Recently Discharged (3)
    { id: 'PT-1032', name: 'Benjamin Cole', age: 36, gender: 'Male', department: 'General Medicine', diagnosis: 'Mild pneumonia (resolved)', priority: 'Standard', status: 'Discharged', admissionDate: daysAgoIso(4), dischargeDate: daysAgoIso(0), waitMinutes: 22, assignedDoctorId: 'STF-18', phone: '555-2132' },
    { id: 'PT-1033', name: 'Isabella Moore', age: 9, gender: 'Female', department: 'Pediatrics', diagnosis: 'Febrile seizure (cleared)', priority: 'High', status: 'Discharged', admissionDate: daysAgoIso(2), dischargeDate: daysAgoIso(0), waitMinutes: 11, assignedDoctorId: 'STF-14', phone: '555-2133' },
    { id: 'PT-1034', name: 'Victor Alvarez', age: 51, gender: 'Male', department: 'Cardiology', diagnosis: 'Chest pain ruled out', priority: 'Standard', status: 'Discharged', admissionDate: daysAgoIso(3), dischargeDate: daysAgoIso(1), waitMinutes: 17, assignedDoctorId: 'STF-10', phone: '555-2134' },
  ];
}

export function syncBedsWithPatients(beds: Bed[], patients: Patient[]): Bed[] {
  const occupiedMap = new Map<string, string>();
  for (const p of patients) {
    if (p.status === 'Admitted' && p.bedId) {
      occupiedMap.set(p.bedId, p.id);
    }
  }
  return beds.map((b) => {
    const pid = occupiedMap.get(b.id);
    if (pid) {
      return { ...b, status: 'Occupied', patientId: pid };
    }
    if (b.status === 'Occupied') {
      return { ...b, status: 'Available', patientId: undefined };
    }
    return b;
  });
}

export function createSeedDailyHistory(): DailyMetric[] {
  // 14-day synthetic history showing a realistic gradual upward demand trend
  const admissionsPattern = [18, 21, 19, 23, 25, 22, 20, 24, 27, 26, 29, 31, 28, 33];
  const dischargesPattern = [16, 18, 20, 19, 22, 24, 21, 20, 23, 25, 24, 26, 27, 25];
  const emergencyPattern =  [8,  10,  9, 11, 13, 12, 10, 12, 14, 13, 16, 17, 15, 19];

  return admissionsPattern.map((admissions, idx) => {
    const daysBack = 13 - idx;
    const date = daysAgoIso(daysBack);
    return {
      date,
      label: formatShortDate(date),
      admissions,
      discharges: dischargesPattern[idx],
      emergencyVisits: emergencyPattern[idx],
    };
  });
}
