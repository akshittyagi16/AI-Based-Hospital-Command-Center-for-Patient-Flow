import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useHospital } from '../context/HospitalContext';
import { DEPARTMENTS } from '../types/hospital';

export function AnalyticsPage() {
  const { state } = useHospital();
  const { patients, beds, staff, dailyHistory, agentResults } = state;

  const forecastData = agentResults['demand-forecasting']?.forecastData ?? [];

  // Bed utilization % by department
  const bedUtilData = DEPARTMENTS.map((dept) => {
    const deptBeds = beds.filter((b) => b.department === dept);
    const occupied = deptBeds.filter((b) => b.status === 'Occupied').length;
    const pct = deptBeds.length ? Math.round((occupied / deptBeds.length) * 100) : 0;
    return {
      department: dept === 'General Medicine' ? 'Gen. Med' : dept,
      utilization: pct,
      occupied,
      total: deptBeds.length,
    };
  });

  // Department workload score (matches Resource Optimization Agent formula)
  const workloadData = DEPARTMENTS.map((dept) => {
    const deptPatients = patients.filter((p) => p.department === dept && p.status !== 'Discharged');
    const waiting = deptPatients.filter((p) => p.status === 'Waiting').length;
    const deptBeds = beds.filter((b) => b.department === dept);
    const occBeds = deptBeds.filter((b) => b.status === 'Occupied').length;
    const bedPct = deptBeds.length ? Math.round((occBeds / deptBeds.length) * 100) : 0;
    const activeNurses = staff.filter(
      (s) => s.department === dept && s.role === 'Nurse' && (s.status === 'Available' || s.status === 'On Duty')
    ).length;
    const nurseLoad = activeNurses > 0 ? Math.min(120, (deptPatients.length / (activeNurses * 3)) * 100) : 100;
    const queueLoad = Math.min(100, waiting * 35);
    const workload = Math.round(bedPct * 0.55 + nurseLoad * 0.3 + queueLoad * 0.15);
    return {
      department: dept === 'General Medicine' ? 'Gen. Med' : dept,
      workload,
      patients: deptPatients.length,
    };
  });

  // Staff availability by shift
  const shiftData = (['Morning', 'Evening', 'Night'] as const).map((shift) => {
    const subset = staff.filter((s) => s.shift === shift);
    return {
      shift,
      Doctors: subset.filter((s) => s.role === 'Doctor').length,
      Nurses: subset.filter((s) => s.role === 'Nurse').length,
      Active: subset.filter((s) => s.status === 'Available' || s.status === 'On Duty').length,
    };
  });

  const avgDailyAdmissions = dailyHistory.length
    ? (dailyHistory.reduce((s, d) => s + d.admissions, 0) / dailyHistory.length).toFixed(1)
    : '0';
  const avgEmergency = dailyHistory.length
    ? (dailyHistory.reduce((s, d) => s + d.emergencyVisits, 0) / dailyHistory.length).toFixed(1)
    : '0';
  const peakWorkload = [...workloadData].sort((a, b) => b.workload - a.workload)[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <p className="text-sm text-slate-600">
          Live operational analytics derived directly from patient records, bed allocations, staffing shifts, and statistical demand forecasting.
        </p>
      </div>

      {/* Summary Metrics Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-slate-500">14-Day Avg Daily Admissions</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#0E2240] tabular-nums">
            {avgDailyAdmissions}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Patients admitted per day</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Avg Daily Emergency Visits</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#0E2240] tabular-nums">
            {avgEmergency}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Rolling 14-day baseline</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Highest Workload Unit</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#0E2240] tabular-nums">
            {peakWorkload?.department} ({peakWorkload?.workload})
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Composite workload index (0–100)</p>
        </div>
      </div>

      {/* Daily Admissions & Discharges */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="font-display text-base font-semibold text-[#0E2240]">
            Daily Patient Admissions, Discharges & Emergency Visits
          </h2>
          <p className="text-xs text-slate-500">Full 14-day operational history</p>
        </div>
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dailyHistory} margin={{ top: 10, right: 16, left: -14, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#CBD5E1', borderRadius: '8px', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
              <Area type="monotone" dataKey="admissions" name="Admissions" stroke="#1D4ED8" fill="#DBEAFE" fillOpacity={0.6} strokeWidth={2} />
              <Area type="monotone" dataKey="discharges" name="Discharges" stroke="#0E2240" fill="#E2E8F0" fillOpacity={0.4} strokeWidth={2} />
              <Line type="monotone" dataKey="emergencyVisits" name="Emergency Visits" stroke="#0284C7" strokeWidth={2} dot={{ r: 2 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Forecast & Bed Utilization */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[#0E2240]">
              Patient Demand & 7-Day Forecast
            </h2>
            <p className="text-xs text-slate-500">
              Blended linear regression + 3-day weighted moving average
            </p>
          </div>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={forecastData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} interval={2} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#CBD5E1', borderRadius: '8px', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Area type="monotone" dataKey="upperBound" name="Upper Band" stroke="none" fill="#DBEAFE" fillOpacity={0.7} />
                <Line type="monotone" dataKey="historical" name="Historical" stroke="#0E2240" strokeWidth={2} dot={{ r: 2 }} />
                <Line type="monotone" dataKey="forecast" name="Forecast" stroke="#2563EB" strokeWidth={2.5} strokeDasharray="5 4" dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[#0E2240]">
              Bed Utilization Rate (%)
            </h2>
            <p className="text-xs text-slate-500">Percentage of beds currently occupied per department</p>
          </div>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bedUtilData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip
                  formatter={(value) => [`${value}%`, 'Utilization']}
                  contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#CBD5E1', borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="utilization" name="Occupancy %" fill="#1D4ED8" radius={[4, 4, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Workload & Staff Availability */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[#0E2240]">
              Department Workload Index
            </h2>
            <p className="text-xs text-slate-500">Combined score of bed occupancy, nurse load, and queue pressure</p>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workloadData} layout="vertical" margin={{ top: 6, right: 20, left: 16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="department" tick={{ fontSize: 12, fill: '#334155' }} axisLine={false} tickLine={false} width={76} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#CBD5E1', borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="workload" name="Load Score" fill="#0E2240" radius={[0, 4, 4, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[#0E2240]">
              Staff Availability by Shift
            </h2>
            <p className="text-xs text-slate-500">Doctors, nurses, and currently active headcount per shift</p>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={shiftData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="shift" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#CBD5E1', borderRadius: '8px', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="Doctors" fill="#0E2240" radius={[3, 3, 0, 0]} maxBarSize={28} />
                <Bar dataKey="Nurses" fill="#3B82F6" radius={[3, 3, 0, 0]} maxBarSize={28} />
                <Bar dataKey="Active" name="Active Now" fill="#93C5FD" radius={[3, 3, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
