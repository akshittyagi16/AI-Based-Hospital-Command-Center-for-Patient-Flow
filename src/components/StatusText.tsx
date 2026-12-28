import { AgentSeverity, BedStatus, PatientPriority, PatientStatus, StaffStatus } from '../types/hospital';

export function severityLabel(severity: AgentSeverity): string {
  if (severity === 'critical') return 'Critical';
  if (severity === 'warning') return 'Warning';
  return 'Normal';
}

export function severityColorClass(severity: AgentSeverity): string {
  if (severity === 'critical') return 'text-red-700 font-semibold';
  if (severity === 'warning') return 'text-amber-700 font-semibold';
  return 'text-emerald-700 font-medium';
}

export function patientStatusClass(status: PatientStatus): string {
  if (status === 'Waiting') return 'text-amber-700 font-semibold';
  if (status === 'Admitted') return 'text-blue-700 font-medium';
  return 'text-slate-500 font-medium';
}

export function priorityClass(priority: PatientPriority): string {
  if (priority === 'Critical') return 'text-red-700 font-semibold';
  if (priority === 'High') return 'text-amber-700 font-medium';
  return 'text-slate-600';
}

export function bedStatusTextClass(status: BedStatus): string {
  if (status === 'Available') return 'text-emerald-700 font-medium';
  if (status === 'Occupied') return 'text-blue-800 font-medium';
  return 'text-amber-700 font-medium';
}

export function staffStatusClass(status: StaffStatus): string {
  if (status === 'Available') return 'text-emerald-700 font-medium';
  if (status === 'On Duty') return 'text-blue-700 font-medium';
  if (status === 'On Break') return 'text-amber-700 font-medium';
  return 'text-slate-500';
}
