export type DepartmentName =
  | 'Emergency'
  | 'ICU'
  | 'Cardiology'
  | 'Pediatrics'
  | 'General Medicine'
  | 'Surgery';

export const DEPARTMENTS: DepartmentName[] = [
  'Emergency',
  'ICU',
  'Cardiology',
  'Pediatrics',
  'General Medicine',
  'Surgery',
];

export type PatientStatus = 'Waiting' | 'Admitted' | 'Discharged';
export type PatientPriority = 'Critical' | 'High' | 'Standard';

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  department: DepartmentName;
  diagnosis: string;
  priority: PatientPriority;
  status: PatientStatus;
  admissionDate: string; // ISO date string YYYY-MM-DD
  dischargeDate?: string;
  waitMinutes: number; // Waiting time in minutes before bed/consultation
  bedId?: string;
  assignedDoctorId?: string;
  phone: string;
  notes?: string;
}

export type BedStatus = 'Available' | 'Occupied' | 'Cleaning';
export type BedType = 'Emergency' | 'ICU' | 'Telemetry' | 'Pediatric' | 'General' | 'Surgical';

export interface Bed {
  id: string; // e.g., ICU-01
  room: string;
  department: DepartmentName;
  type: BedType;
  status: BedStatus;
  patientId?: string;
}

export type StaffRole = 'Doctor' | 'Nurse';
export type ShiftType = 'Morning' | 'Evening' | 'Night';
export type StaffStatus = 'Available' | 'On Duty' | 'On Break' | 'Off Shift';

export interface StaffMember {
  id: string;
  name: string;
  role: StaffRole;
  specialty: string;
  department: DepartmentName;
  shift: ShiftType;
  status: StaffStatus;
  phone: string;
  experienceYears: number;
}

export interface DailyMetric {
  date: string; // YYYY-MM-DD
  label: string; // e.g., "Dec 15"
  admissions: number;
  discharges: number;
  emergencyVisits: number;
}

export type AgentId =
  | 'patient-flow'
  | 'bed-capacity'
  | 'staff-availability'
  | 'demand-forecasting'
  | 'resource-optimization'
  | 'operations-coordination';

export type AgentSeverity = 'normal' | 'warning' | 'critical';

export interface AgentAlert {
  id: string;
  agentId: AgentId;
  agentName: string;
  severity: AgentSeverity;
  title: string;
  message: string;
  department?: DepartmentName | 'Hospital-wide';
  timestamp: string;
}

export interface AgentMetric {
  label: string;
  value: string;
}

export interface ForecastPoint {
  date: string;
  label: string;
  historical?: number;
  forecast?: number;
  lowerBound?: number;
  upperBound?: number;
}

export interface AgentResult {
  id: AgentId;
  name: string;
  shortName: string;
  description: string;
  methodNote: string;
  status: AgentSeverity;
  lastRun: string;
  summary: string;
  metrics: AgentMetric[];
  recommendations: string[];
  alerts: AgentAlert[];
  reasoningSteps: string[];
  forecastData?: ForecastPoint[];
  reportText?: string;
}

export interface AgentLogEntry {
  id: string;
  agentId: AgentId;
  agentName: string;
  status: AgentSeverity;
  summary: string;
  alertCount: number;
  timestamp: string;
  durationMs: number;
}

export type PageRoute =
  | 'dashboard'
  | 'ai-agents'
  | 'patients'
  | 'beds'
  | 'staff'
  | 'departments'
  | 'analytics';

export interface HospitalState {
  patients: Patient[];
  beds: Bed[];
  staff: StaffMember[];
  dailyHistory: DailyMetric[];
  agentResults: Record<AgentId, AgentResult>;
  agentLogs: AgentLogEntry[];
  lastCoordinatedAt: string;
}
