import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import {
  DEPARTMENTS,
  DepartmentName,
  ShiftType,
  StaffMember,
  StaffRole,
  StaffStatus,
} from '../types/hospital';
import { Modal } from '../components/Modal';
import { staffStatusClass } from '../components/StatusText';

interface StaffFormState {
  name: string;
  role: StaffRole;
  specialty: string;
  department: DepartmentName;
  shift: ShiftType;
  status: StaffStatus;
  phone: string;
  experienceYears: string;
}

const EMPTY_STAFF: StaffFormState = {
  name: '',
  role: 'Doctor',
  specialty: '',
  department: 'Emergency',
  shift: 'Morning',
  status: 'Available',
  phone: '',
  experienceYears: '5',
};

export function StaffPage() {
  const {
    state,
    departmentFilter,
    setDepartmentFilter,
    addStaff,
    updateStaff,
    setStaffStatus,
    deleteStaff,
  } = useHospital();

  const [roleFilter, setRoleFilter] = useState<StaffRole | 'All'>('All');
  const [shiftFilter, setShiftFilter] = useState<ShiftType | 'All'>('All');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [form, setForm] = useState<StaffFormState>(EMPTY_STAFF);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.staff.filter((s) => {
      if (roleFilter !== 'All' && s.role !== roleFilter) return false;
      if (shiftFilter !== 'All' && s.shift !== shiftFilter) return false;
      if (departmentFilter !== 'All' && s.department !== departmentFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.specialty.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q)
      );
    });
  }, [state.staff, roleFilter, shiftFilter, departmentFilter, search]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...EMPTY_STAFF,
      department: departmentFilter === 'All' ? 'Emergency' : departmentFilter,
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (member: StaffMember) => {
    setEditing(member);
    setForm({
      name: member.name,
      role: member.role,
      specialty: member.specialty,
      department: member.department,
      shift: member.shift,
      status: member.status,
      phone: member.phone,
      experienceYears: String(member.experienceYears),
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.name.trim()) nextErrors.name = 'Name is required.';
    if (!form.specialty.trim()) nextErrors.specialty = 'Specialty is required.';
    if (!form.phone.trim()) nextErrors.phone = 'Phone is required.';
    const exp = Number(form.experienceYears);
    if (Number.isNaN(exp) || exp < 0 || exp > 60) nextErrors.experienceYears = 'Enter 0–60 years.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const payload = {
      name: form.name.trim(),
      role: form.role,
      specialty: form.specialty.trim(),
      department: form.department,
      shift: form.shift,
      status: form.status,
      phone: form.phone.trim(),
      experienceYears: Math.round(exp),
    };

    if (editing) {
      updateStaff(editing.id, payload);
    } else {
      addStaff(payload);
    }
    setModalOpen(false);
  };

  const doctorsCount = state.staff.filter((s) => s.role === 'Doctor').length;
  const nursesCount = state.staff.filter((s) => s.role === 'Nurse').length;
  const activeCount = state.staff.filter((s) => s.status === 'Available' || s.status === 'On Duty').length;

  return (
    <div className="space-y-5">
      {/* Quick Headcount Strip */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Doctors</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#0E2240] tabular-nums">{doctorsCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Nurses</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#0E2240] tabular-nums">{nursesCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Active This Shift</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-blue-700 tabular-nums">{activeCount}</p>
        </div>
      </div>

      {/* Filters & Action */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
            {(['All', 'Doctor', 'Nurse'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  roleFilter === r
                    ? 'bg-white text-[#0E2240] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r === 'All' ? 'All Staff' : `${r}s`}
              </button>
            ))}
          </div>

          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value as DepartmentName | 'All')}
            aria-label="Filter staff by department"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="All">All Departments</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>

          <select
            value={shiftFilter}
            onChange={(e) => setShiftFilter(e.target.value as ShiftType | 'All')}
            aria-label="Filter staff by shift"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="All">All Shifts</option>
            <option value="Morning">Morning</option>
            <option value="Evening">Evening</option>
            <option value="Night">Night</option>
          </select>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or specialty..."
              className="w-full sm:w-56 rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <button
            onClick={openAdd}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0E2240] px-4 py-2 text-sm font-medium text-white hover:bg-[#16335B] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Add Staff
          </button>
        </div>
      </div>

      {/* Staff Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Staff Member</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Shift</th>
                <th className="px-4 py-3">Availability Status</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                    No staff members match the current filter.
                  </td>
                </tr>
              ) : (
                filteredStaff.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{member.name}</div>
                      <div className="text-xs text-slate-500">
                        {member.specialty} · {member.experienceYears} yrs
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{member.role}</td>
                    <td className="px-4 py-3 text-slate-700">{member.department}</td>
                    <td className="px-4 py-3 text-slate-600">{member.shift}</td>
                    <td className="px-4 py-3">
                      <select
                        value={member.status}
                        onChange={(e) => setStaffStatus(member.id, e.target.value as StaffStatus)}
                        aria-label={`Change availability for ${member.name}`}
                        className={`rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs focus:border-blue-500 focus:outline-none ${staffStatusClass(
                          member.status
                        )}`}
                      >
                        <option value="Available">Available</option>
                        <option value="On Duty">On Duty</option>
                        <option value="On Break">On Break</option>
                        <option value="Off Shift">Off Shift</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{member.phone}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(member)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700"
                          title="Edit staff member"
                          aria-label={`Edit ${member.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => deleteStaff(member.id)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                          title="Remove staff member"
                          aria-label={`Remove ${member.name}`}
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

      {/* Add / Edit Staff Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Staff · ${editing.id}` : 'Add Doctor or Nurse'}
        subtitle="Changes immediately reflect in the Staff Availability AI Agent."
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
                placeholder="e.g., Dr. Kavita Rao"
              />
              {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as StaffRole })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="Doctor">Doctor</option>
                <option value="Nurse">Nurse</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Specialty *</label>
              <input
                type="text"
                value={form.specialty}
                onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                placeholder="e.g., Critical Care RN"
              />
              {errors.specialty && <p className="mt-1 text-xs text-red-600">{errors.specialty}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value as DepartmentName })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Shift</label>
              <select
                value={form.shift}
                onChange={(e) => setForm({ ...form, shift: e.target.value as ShiftType })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="Morning">Morning</option>
                <option value="Evening">Evening</option>
                <option value="Night">Night</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Availability</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as StaffStatus })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="Available">Available</option>
                <option value="On Duty">On Duty</option>
                <option value="On Break">On Break</option>
                <option value="Off Shift">Off Shift</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone *</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                placeholder="555-0144"
              />
              {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Experience (Years)</label>
              <input
                type="number"
                min={0}
                max={60}
                value={form.experienceYears}
                onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
              {errors.experienceYears && <p className="mt-1 text-xs text-red-600">{errors.experienceYears}</p>}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF]"
            >
              {editing ? 'Save Changes' : 'Add Staff Member'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
