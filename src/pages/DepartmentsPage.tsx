import { ArrowRight } from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import { DEPARTMENTS, DepartmentName, PageRoute } from '../types/hospital';
import { DEPARTMENT_INFO } from '../data/seedData';

export function DepartmentsPage() {
  const { state, setActivePage, setDepartmentFilter } = useHospital();

  const jumpTo = (page: PageRoute, dept: DepartmentName) => {
    setDepartmentFilter(dept);
    setActivePage(page);
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-600">
        Operational snapshot of all six core clinical departments including live patient count, available beds, and on-shift staff coverage.
      </p>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {DEPARTMENTS.map((dept) => {
          const info = DEPARTMENT_INFO[dept];
          const activePatients = state.patients.filter(
            (p) => p.department === dept && p.status !== 'Discharged'
          );
          const waitingCount = activePatients.filter((p) => p.status === 'Waiting').length;
          const deptBeds = state.beds.filter((b) => b.department === dept);
          const occupiedBeds = deptBeds.filter((b) => b.status === 'Occupied').length;
          const availableBeds = deptBeds.filter((b) => b.status === 'Available').length;
          const occupancyPct = deptBeds.length ? Math.round((occupiedBeds / deptBeds.length) * 100) : 0;

          const activeDoctors = state.staff.filter(
            (s) =>
              s.department === dept &&
              s.role === 'Doctor' &&
              (s.status === 'Available' || s.status === 'On Duty')
          ).length;
          const activeNurses = state.staff.filter(
            (s) =>
              s.department === dept &&
              s.role === 'Nurse' &&
              (s.status === 'Available' || s.status === 'On Duty')
          ).length;

          const statusText =
            occupancyPct >= 85 || (waitingCount >= 2 && dept === 'Emergency')
              ? { label: 'High Load', color: 'text-red-700 font-semibold', bar: 'bg-red-600' }
              : occupancyPct >= 70 || waitingCount >= 1
              ? { label: 'Busy', color: 'text-amber-700 font-semibold', bar: 'bg-amber-500' }
              : { label: 'Normal', color: 'text-emerald-700 font-medium', bar: 'bg-blue-700' };

          return (
            <section
              key={dept}
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#0E2240]">{dept}</h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {info.floor} · {info.head}
                  </p>
                </div>
                <span className={`text-xs shrink-0 ${statusText.color}`}>{statusText.label}</span>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-600">{info.description}</p>

              {/* Bed Occupancy Progress */}
              <div className="mt-5">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">Bed Occupancy</span>
                  <span className="font-mono text-slate-600 tabular-nums">
                    {occupiedBeds}/{deptBeds.length} ({occupancyPct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${statusText.bar}`}
                    style={{ width: `${occupancyPct}%` }}
                  />
                </div>
              </div>

              {/* Clean Metric Grid with hairline border */}
              <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-xs">
                <div>
                  <dt className="text-slate-500">Patients</dt>
                  <dd className="mt-1 font-display text-base font-bold text-[#0E2240] tabular-nums">
                    {activePatients.length}
                    {waitingCount > 0 && (
                      <span className="ml-1 text-[11px] font-normal text-amber-700">
                        ({waitingCount} wait)
                      </span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Open Beds</dt>
                  <dd className="mt-1 font-display text-base font-bold text-emerald-700 tabular-nums">
                    {availableBeds}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Active Staff</dt>
                  <dd className="mt-1 font-display text-base font-bold text-[#0E2240] tabular-nums">
                    {activeDoctors}D · {activeNurses}N
                  </dd>
                </div>
              </dl>

              {/* Quick Drill-Down Links */}
              <div className="mt-5 flex items-center gap-4 border-t border-slate-100 pt-3.5 text-xs font-medium text-blue-700">
                <button
                  onClick={() => jumpTo('patients', dept)}
                  className="inline-flex items-center gap-1 hover:text-blue-900"
                >
                  Patients <ArrowRight className="h-3 w-3" />
                </button>
                <button
                  onClick={() => jumpTo('beds', dept)}
                  className="inline-flex items-center gap-1 hover:text-blue-900"
                >
                  Beds <ArrowRight className="h-3 w-3" />
                </button>
                <button
                  onClick={() => jumpTo('staff', dept)}
                  className="inline-flex items-center gap-1 hover:text-blue-900"
                >
                  Staff <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
