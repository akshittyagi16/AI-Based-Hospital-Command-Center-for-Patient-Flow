import { useMemo, useState } from 'react';
import { BedDouble } from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import { Bed, BedStatus, DEPARTMENTS, DepartmentName } from '../types/hospital';
import { Modal } from '../components/Modal';
import { bedStatusTextClass } from '../components/StatusText';

export function BedsPage() {
  const {
    state,
    departmentFilter,
    setDepartmentFilter,
    allocateBed,
    releaseBed,
    setBedStatus,
    dischargePatient,
  } = useHospital();

  const [statusFilter, setStatusFilter] = useState<BedStatus | 'All'>('All');
  const [selectedBed, setSelectedBed] = useState<Bed | null>(null);
  const [selectedPatientId, setSelectedPatientId] = useState('');

  const totalBeds = state.beds.length;
  const availableBeds = state.beds.filter((b) => b.status === 'Available').length;
  const occupiedBeds = state.beds.filter((b) => b.status === 'Occupied').length;
  const cleaningBeds = state.beds.filter((b) => b.status === 'Cleaning').length;

  const visibleDepartments = departmentFilter === 'All' ? DEPARTMENTS : [departmentFilter];

  // Patients eligible for bed allocation (Waiting first, then Admitted without a bed)
  const eligiblePatients = useMemo(() => {
    const waiting = state.patients.filter((p) => p.status === 'Waiting');
    const unassignedAdmitted = state.patients.filter((p) => p.status === 'Admitted' && !p.bedId);
    return [...waiting, ...unassignedAdmitted];
  }, [state.patients]);

  const activeBed = selectedBed
    ? state.beds.find((b) => b.id === selectedBed.id) ?? selectedBed
    : null;

  const assignedPatient = activeBed?.patientId
    ? state.patients.find((p) => p.id === activeBed.patientId)
    : undefined;

  const openBedModal = (bed: Bed) => {
    setSelectedBed(bed);
    const sameDeptPatient = eligiblePatients.find((p) => p.department === bed.department);
    setSelectedPatientId(sameDeptPatient?.id ?? eligiblePatients[0]?.id ?? '');
  };

  const bedSurfaceClass = (status: BedStatus) => {
    if (status === 'Available') {
      return 'bg-emerald-50/60 border-emerald-200 hover:border-emerald-400';
    }
    if (status === 'Occupied') {
      return 'bg-[#EFF6FF] border-blue-200 hover:border-blue-400';
    }
    return 'bg-amber-50/70 border-amber-200 hover:border-amber-400';
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Total Beds</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#0E2240] tabular-nums">{totalBeds}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Available</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-emerald-700 tabular-nums">{availableBeds}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Occupied</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-blue-800 tabular-nums">{occupiedBeds}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Cleaning</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-amber-700 tabular-nums">{cleaningBeds}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
            {(['All', 'Available', 'Occupied', 'Cleaning'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-white text-[#0E2240] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value as DepartmentName | 'All')}
            aria-label="Filter beds by department"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="All">All Departments</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>
        <p className="text-xs text-slate-500">
          Click any bed tile to allocate a patient, release the bed, or complete turnover.
        </p>
      </div>

      {/* Visual Bed Grid by Department */}
      <div className="space-y-6">
        {visibleDepartments.map((dept) => {
          const deptBeds = state.beds.filter(
            (b) => b.department === dept && (statusFilter === 'All' || b.status === statusFilter)
          );
          if (deptBeds.length === 0) return null;

          const allDeptBeds = state.beds.filter((b) => b.department === dept);
          const occ = allDeptBeds.filter((b) => b.status === 'Occupied').length;
          const pct = Math.round((occ / allDeptBeds.length) * 100);

          return (
            <section key={dept} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="font-display text-base font-semibold text-[#0E2240]">{dept}</h2>
                <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                  <span>{occ}/{allDeptBeds.length} occupied ({pct}%)</span>
                  <span aria-hidden="true">·</span>
                  <span>{allDeptBeds.filter((b) => b.status === 'Available').length} open</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
                {deptBeds.map((bed) => {
                  const patient = bed.patientId
                    ? state.patients.find((p) => p.id === bed.patientId)
                    : undefined;
                  return (
                    <button
                      key={bed.id}
                      onClick={() => openBedModal(bed)}
                      className={`flex flex-col items-start rounded-lg border p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${bedSurfaceClass(
                        bed.status
                      )}`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="font-mono text-xs font-semibold text-[#0E2240]">
                          {bed.id}
                        </span>
                        <BedDouble className="h-3.5 w-3.5 text-slate-400" />
                      </div>
                      <span className="mt-0.5 text-[11px] text-slate-500">{bed.room}</span>
                      <span className={`mt-2 text-xs ${bedStatusTextClass(bed.status)}`}>
                        {bed.status}
                      </span>
                      <span className="mt-0.5 w-full truncate text-[11px] text-slate-600">
                        {patient ? patient.name : bed.status === 'Cleaning' ? 'Turnover' : 'Ready'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Bed Action Modal */}
      <Modal
        open={Boolean(activeBed)}
        onClose={() => setSelectedBed(null)}
        title={activeBed ? `Bed ${activeBed.id} · ${activeBed.room}` : 'Bed Details'}
        subtitle={activeBed ? `${activeBed.department} · ${activeBed.type} Bed` : undefined}
        maxWidthClass="max-w-md"
      >
        {activeBed && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 text-sm">
              <span className="text-slate-500">Current Status</span>
              <span className={bedStatusTextClass(activeBed.status)}>{activeBed.status}</span>
            </div>

            {activeBed.status === 'Occupied' && (
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-slate-500">Assigned Patient</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {assignedPatient ? assignedPatient.name : 'Unknown Patient'}
                  </p>
                  {assignedPatient && (
                    <p className="text-xs text-slate-500 mt-0.5">
                      {assignedPatient.id} · {assignedPatient.diagnosis}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  {assignedPatient && (
                    <button
                      onClick={() => {
                        dischargePatient(assignedPatient.id);
                        setSelectedBed(null);
                      }}
                      className="w-full rounded-lg bg-[#0E2240] px-4 py-2 text-sm font-medium text-white hover:bg-[#16335B]"
                    >
                      Discharge Patient & Release Bed
                    </button>
                  )}
                  <button
                    onClick={() => {
                      releaseBed(activeBed.id, false);
                      setSelectedBed(null);
                    }}
                    className="w-full rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Release Bed (Mark Available)
                  </button>
                </div>
              </div>
            )}

            {activeBed.status === 'Available' && (
              <div className="space-y-4">
                {eligiblePatients.length > 0 ? (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Allocate Patient to {activeBed.id}
                      </label>
                      <select
                        value={selectedPatientId}
                        onChange={(e) => setSelectedPatientId(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                      >
                        {eligiblePatients.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.department} · {p.status})
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      onClick={() => {
                        if (selectedPatientId) {
                          allocateBed(activeBed.id, selectedPatientId);
                          setSelectedBed(null);
                        }
                      }}
                      className="w-full rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF]"
                    >
                      Allocate Bed
                    </button>
                  </>
                ) : (
                  <p className="text-sm text-slate-500">
                    All admitted and waiting patients currently have assigned beds.
                  </p>
                )}

                <button
                  onClick={() => {
                    setBedStatus(activeBed.id, 'Cleaning');
                    setSelectedBed(null);
                  }}
                  className="w-full rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Mark as Cleaning
                </button>
              </div>
            )}

            {activeBed.status === 'Cleaning' && (
              <div className="space-y-3">
                <p className="text-sm text-slate-600">
                  This bed is currently undergoing sanitization and housekeeping turnover.
                </p>
                <button
                  onClick={() => {
                    setBedStatus(activeBed.id, 'Available');
                    setSelectedBed(null);
                  }}
                  className="w-full rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
                >
                  Mark Bed Available
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
