import React, { useMemo, useState } from 'react';
import { Eye, LogOut, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import {
  DEPARTMENTS,
  DepartmentName,
  Patient,
  PatientPriority,
  PatientStatus,
} from '../types/hospital';
import { Modal } from '../components/Modal';
import { patientStatusClass, priorityClass } from '../components/StatusText';

interface PatientFormState {
  name: string;
  age: string;
  gender: 'Male' | 'Female' | 'Other';
  department: DepartmentName;
  diagnosis: string;
  priority: PatientPriority;
  status: PatientStatus;
  waitMinutes: string;
  bedId: string;
  assignedDoctorId: string;
  phone: string;
  notes: string;
}

function emptyForm(defaultDept: DepartmentName = 'Emergency'): PatientFormState {
  return {
    name: '',
    age: '',
    gender: 'Male',
    department: defaultDept,
    diagnosis: '',
    priority: 'Standard',
    status: 'Waiting',
    waitMinutes: '15',
    bedId: '',
    assignedDoctorId: '',
    phone: '',
    notes: '',
  };
}

export function PatientsPage() {
  const {
    state,
    departmentFilter,
    setDepartmentFilter,
    addPatient,
    updatePatient,
    deletePatient,
    dischargePatient,
  } = useHospital();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PatientStatus | 'All'>('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [viewingPatient, setViewingPatient] = useState<Patient | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<PatientFormState>(() => emptyForm());
  const [errors, setErrors] = useState<Record<string, string>>({});

  const filteredPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.patients.filter((p) => {
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (departmentFilter !== 'All' && p.department !== departmentFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.diagnosis.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q) ||
        (p.bedId ?? '').toLowerCase().includes(q)
      );
    });
  }, [state.patients, search, statusFilter, departmentFilter]);

  const availableBedsForDept = useMemo(() => {
    return state.beds.filter(
      (b) =>
        b.department === form.department &&
        (b.status === 'Available' || (editingPatient && b.id === editingPatient.bedId))
    );
  }, [state.beds, form.department, editingPatient]);

  const doctorsForDept = useMemo(() => {
    return state.staff.filter((s) => s.role === 'Doctor' && s.department === form.department);
  }, [state.staff, form.department]);

  const openCreateModal = () => {
    setEditingPatient(null);
    setForm(emptyForm(departmentFilter === 'All' ? 'Emergency' : departmentFilter));
    setErrors({});
    setFormOpen(true);
  };

  const openEditModal = (patient: Patient) => {
    setEditingPatient(patient);
    setForm({
      name: patient.name,
      age: String(patient.age),
      gender: patient.gender,
      department: patient.department,
      diagnosis: patient.diagnosis,
      priority: patient.priority,
      status: patient.status,
      waitMinutes: String(patient.waitMinutes),
      bedId: patient.bedId ?? '',
      assignedDoctorId: patient.assignedDoctorId ?? '',
      phone: patient.phone,
      notes: patient.notes ?? '',
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.name.trim()) nextErrors.name = 'Patient name is required.';
    const ageNum = Number(form.age);
    if (!form.age || Number.isNaN(ageNum) || ageNum < 0 || ageNum > 125) {
      nextErrors.age = 'Enter a valid age between 0 and 125.';
    }
    if (!form.diagnosis.trim()) nextErrors.diagnosis = 'Diagnosis or reason is required.';
    if (!form.phone.trim()) nextErrors.phone = 'Contact number is required.';
    const waitNum = Number(form.waitMinutes);
    if (Number.isNaN(waitNum) || waitNum < 0 || waitNum > 600) {
      nextErrors.waitMinutes = 'Enter wait time between 0 and 600 minutes.';
    }
    if (form.status === 'Admitted' && form.bedId === '') {
      // Optional, allow admission without immediate bed or warn gently? Better to allow and show Unassigned
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const payload = {
      name: form.name.trim(),
      age: Math.round(ageNum),
      gender: form.gender,
      department: form.department,
      diagnosis: form.diagnosis.trim(),
      priority: form.priority,
      status: form.status,
      admissionDate: editingPatient?.admissionDate ?? new Date().toISOString().split('T')[0],
      dischargeDate:
        form.status === 'Discharged'
          ? editingPatient?.dischargeDate ?? new Date().toISOString().split('T')[0]
          : undefined,
      waitMinutes: Math.round(waitNum),
      bedId: form.status === 'Admitted' && form.bedId ? form.bedId : undefined,
      assignedDoctorId: form.assignedDoctorId || undefined,
      phone: form.phone.trim(),
      notes: form.notes.trim() || undefined,
    };

    if (editingPatient) {
      updatePatient(editingPatient.id, payload);
    } else {
      addPatient(payload);
    }
    setFormOpen(false);
  };

  const doctorName = (id?: string) =>
    state.staff.find((s) => s.id === id)?.name ?? 'Unassigned';

  const statusTabs: Array<PatientStatus | 'All'> = ['All', 'Admitted', 'Waiting', 'Discharged'];

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          {/* Status segmented filter */}
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
            {statusTabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === tab
                    ? 'bg-white text-[#0E2240] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value as DepartmentName | 'All')}
            aria-label="Filter by department"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="All">All Departments</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ID, diagnosis..."
              className="w-full sm:w-64 rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0E2240] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#16335B] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Register Patient
          </button>
        </div>
      </div>

      {/* Summary line */}
      <div className="flex items-center gap-3 text-xs text-slate-500">
        <span className="tabular-nums">Showing {filteredPatients.length} of {state.patients.length} patients</span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">{state.patients.filter((p) => p.status === 'Waiting').length} waiting</span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">{state.patients.filter((p) => p.status === 'Admitted').length} admitted</span>
      </div>

      {/* Patient Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Diagnosis</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Bed</th>
                <th className="px-4 py-3 text-right">Wait</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPatients.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                    No matching patients found. Try adjusting your search or filters.
                  </td>
                </tr>
              ) : (
                filteredPatients.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{p.name}</div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums">
                        {p.id} · {p.age}y {p.gender[0]}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{p.department}</td>
                    <td className="px-4 py-3 text-slate-600 max-w-[200px] truncate" title={p.diagnosis}>
                      {p.diagnosis}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs ${priorityClass(p.priority)}`}>{p.priority}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs ${patientStatusClass(p.status)}`}>{p.status}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700 tabular-nums">
                      {p.bedId ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {p.waitMinutes}m
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setViewingPatient(p)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          title="View patient details"
                          aria-label={`View ${p.name}`}
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(p)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700"
                          title="Edit patient"
                          aria-label={`Edit ${p.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {p.status !== 'Discharged' && (
                          <button
                            onClick={() => dischargePatient(p.id)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                            title="Discharge patient & release bed"
                            aria-label={`Discharge ${p.name}`}
                          >
                            <LogOut className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => setDeletingId(p.id)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                          title="Delete patient"
                          aria-label={`Delete ${p.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Register / Edit Patient Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingPatient ? `Edit Patient · ${editingPatient.id}` : 'Register New Patient'}
        subtitle="Enter patient details and optional admission bed assignment."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                placeholder="e.g., Arjun Sharma"
              />
              {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Age *</label>
                <input
                  type="number"
                  min={0}
                  max={125}
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
                {errors.age && <p className="mt-1 text-xs text-red-600">{errors.age}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Gender</label>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value as Patient['gender'] })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Department *</label>
              <select
                value={form.department}
                onChange={(e) =>
                  setForm({
                    ...form,
                    department: e.target.value as DepartmentName,
                    bedId: '',
                    assignedDoctorId: '',
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone *</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                placeholder="555-0199"
              />
              {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Diagnosis / Chief Complaint *</label>
            <input
              type="text"
              value={form.diagnosis}
              onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              placeholder="e.g., Acute chest discomfort"
            />
            {errors.diagnosis && <p className="mt-1 text-xs text-red-600">{errors.diagnosis}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as PatientPriority })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="Standard">Standard</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as PatientStatus })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="Waiting">Waiting</option>
                <option value="Admitted">Admitted</option>
                <option value="Discharged">Discharged</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Wait Time (min)</label>
              <input
                type="number"
                min={0}
                max={600}
                value={form.waitMinutes}
                onChange={(e) => setForm({ ...form, waitMinutes: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
              {errors.waitMinutes && <p className="mt-1 text-xs text-red-600">{errors.waitMinutes}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Assign Bed {form.status !== 'Admitted' && '(Admitted only)'}
              </label>
              <select
                value={form.bedId}
                disabled={form.status !== 'Admitted'}
                onChange={(e) => setForm({ ...form, bedId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option value="">No bed assigned</option>
                {availableBedsForDept.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.id} · {b.room}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Assigned Doctor</label>
              <select
                value={form.assignedDoctorId}
                onChange={(e) => setForm({ ...form, assignedDoctorId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="">Unassigned</option>
                {doctorsForDept.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Clinical Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              placeholder="Optional triage or observation notes..."
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF]"
            >
              {editingPatient ? 'Save Changes' : 'Register Patient'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Patient Details Modal */}
      <Modal
        open={Boolean(viewingPatient)}
        onClose={() => setViewingPatient(null)}
        title={viewingPatient?.name ?? 'Patient Record'}
        subtitle={viewingPatient ? `${viewingPatient.id} · ${viewingPatient.department}` : undefined}
      >
        {viewingPatient && (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Status</dt>
                <dd className={patientStatusClass(viewingPatient.status)}>{viewingPatient.status}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Priority</dt>
                <dd className={priorityClass(viewingPatient.priority)}>{viewingPatient.priority}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Age / Gender</dt>
                <dd className="text-slate-900 tabular-nums">{viewingPatient.age} years · {viewingPatient.gender}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Contact</dt>
                <dd className="font-mono text-slate-900">{viewingPatient.phone}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Bed Assignment</dt>
                <dd className="font-mono text-slate-900">{viewingPatient.bedId ?? 'Not assigned'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Wait Time</dt>
                <dd className="font-mono text-slate-900 tabular-nums">{viewingPatient.waitMinutes} min</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Admission Date</dt>
                <dd className="font-mono text-slate-900">{viewingPatient.admissionDate}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Assigned Doctor</dt>
                <dd className="text-slate-900">{doctorName(viewingPatient.assignedDoctorId)}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-slate-500">Diagnosis</dt>
                <dd className="text-slate-900">{viewingPatient.diagnosis}</dd>
              </div>
              {viewingPatient.notes && (
                <div className="col-span-2">
                  <dt className="text-xs text-slate-500">Clinical Notes</dt>
                  <dd className="text-slate-700 leading-relaxed">{viewingPatient.notes}</dd>
                </div>
              )}
            </dl>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              {viewingPatient.status !== 'Discharged' && (
                <button
                  onClick={() => {
                    dischargePatient(viewingPatient.id);
                    setViewingPatient(null);
                  }}
                  className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-800 hover:bg-blue-100"
                >
                  Discharge Patient
                </button>
              )}
              <button
                onClick={() => {
                  const target = viewingPatient;
                  setViewingPatient(null);
                  openEditModal(target);
                }}
                className="rounded-lg bg-[#0E2240] px-4 py-2 text-sm font-medium text-white hover:bg-[#16335B]"
              >
                Edit Record
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deletingId)}
        onClose={() => setDeletingId(null)}
        title="Delete Patient Record"
        maxWidthClass="max-w-md"
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to permanently remove this patient record? Any assigned bed will automatically become Available.
        </p>
        <div className="mt-5 flex items-center justify-end gap-3">
          <button
            onClick={() => setDeletingId(null)}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              if (deletingId) deletePatient(deletingId);
              setDeletingId(null);
            }}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            Delete Record
          </button>
        </div>
      </Modal>
    </div>
  );
}
