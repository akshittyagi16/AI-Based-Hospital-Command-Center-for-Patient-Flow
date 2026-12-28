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
import { ArrowRight, Play } from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import { DEPARTMENTS } from '../types/hospital';
import { severityColorClass, severityLabel } from '../components/StatusText';

export function Dashboard() {
  const { state, setActivePage, allAlerts, runAllAgents, runningAgentId } = useHospital();
  const { patients, beds, staff, dailyHistory, agentResults } = state;

  // Live KPI calculations
  const totalPatients = patients.length;
  const admittedPatients = patients.filter((p) => p.status === 'Admitted').length;
  const waitingPatients = patients.filter((p) => p.status === 'Waiting').length;
  const emergencyPatients = patients.filter(
    (p) => p.department === 'Emergency' && p.status !== 'Discharged'
  ).length;

  const totalBeds = beds.length;
  const occupiedBeds = beds.filter((b) => b.status === 'Occupied').length;
  const availableBeds = beds.filter((b) => b.status === 'Available').length;
  const occupancyPct = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  const availableDoctors = staff.filter(
    (s) => s.role === 'Doctor' && (s.status === 'Available' || s.status === 'On Duty')
  ).length;
  const availableNurses = staff.filter(
    (s) => s.role === 'Nurse' && (s.status === 'Available' || s.status === 'On Duty')
  ).length;

  const activePatients = patients.filter((p) => p.status !== 'Discharged');
  const avgWaitMinutes = activePatients.length
    ? Math.round(activePatients.reduce((sum, p) => sum + p.waitMinutes, 0) / activePatients.length)
    : 0;

  // Chart 1: Admissions vs Discharges (last 10 days)
  const flowChartData = dailyHistory.slice(-10);

  // Chart 2: Department-wise Patient Distribution
  const deptPatientData = DEPARTMENTS.map((dept) => {
    const shortName = dept === 'General Medicine' ? 'Gen. Med' : dept;
    return {
      department: shortName,
      Admitted: patients.filter((p) => p.department === dept && p.status === 'Admitted').length,
      Waiting: patients.filter((p) => p.department === dept && p.status === 'Waiting').length,
    };
  });

  // Chart 3: Bed Occupancy by Department
  const bedOccupancyData = DEPARTMENTS.map((dept) => {
    const shortName = dept === 'General Medicine' ? 'Gen. Med' : dept;
    const deptBeds = beds.filter((b) => b.department === dept);
    return {
      department: shortName,
      Occupied: deptBeds.filter((b) => b.status === 'Occupied').length,
      Available: deptBeds.filter((b) => b.status === 'Available').length,
      Cleaning: deptBeds.filter((b) => b.status === 'Cleaning').length,
    };
  });

  // Chart 4: Staff Availability by Department
  const staffChartData = DEPARTMENTS.map((dept) => {
    const shortName = dept === 'General Medicine' ? 'Gen. Med' : dept;
    const deptStaff = staff.filter((s) => s.department === dept);
    return {
      department: shortName,
      Doctors: deptStaff.filter(
        (s) => s.role === 'Doctor' && (s.status === 'Available' || s.status === 'On Duty')
      ).length,
      Nurses: deptStaff.filter(
        (s) => s.role === 'Nurse' && (s.status === 'Available' || s.status === 'On Duty')
      ).length,
      OffShift: deptStaff.filter((s) => s.status === 'Off Shift' || s.status === 'On Break').length,
    };
  });

  // Chart 5: Demand Forecast Trend from Demand Forecasting Agent
  const forecastData = agentResults['demand-forecasting']?.forecastData ?? [];
  const coordinator = agentResults['operations-coordination'];

  const kpis = [
    { label: 'Total Patients', value: totalPatients, meta: `${waitingPatients} waiting` },
    { label: 'Admitted Patients', value: admittedPatients, meta: 'Currently inpatient' },
    { label: 'Available Beds', value: availableBeds, meta: `Of ${totalBeds} total beds` },
    { label: 'Occupied Beds', value: occupiedBeds, meta: `${beds.filter((b) => b.status === 'Cleaning').length} cleaning` },
    { label: 'Active Doctors & Nurses', value: availableDoctors + availableNurses, meta: `${availableDoctors} doctors · ${availableNurses} nurses` },
    { label: 'Emergency Patients', value: emergencyPatients, meta: 'Active in ER' },
    { label: 'Bed Occupancy', value: `${occupancyPct}%`, meta: occupancyPct >= 85 ? 'Critical level' : occupancyPct >= 72 ? 'Elevated' : 'Healthy range' },
    { label: 'Avg Waiting Time', value: `${avgWaitMinutes} min`, meta: 'Active patient avg' },
  ];

  return (
    <div className="space-y-6">
      {/* Intro Line + Quick Coordinator Summary */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-600">
            Real-time overview of patient flow, bed capacity, staffing, and coordinated AI insights.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span>
            Operations Status:{' '}
            <span className={severityColorClass(coordinator.status)}>
              {severityLabel(coordinator.status)}
            </span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">Last sync {state.lastCoordinatedAt}</span>
        </div>
      </div>

      {/* 8-Metric KPI Grid (Single-elevation, clean hairline dividers) */}
      <section aria-label="Key hospital metrics" className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {kpis.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white px-5 py-4 transition-colors hover:border-blue-200"
          >
            <p className="text-xs font-medium text-slate-500">{item.label}</p>
            <p className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0E2240] tabular-nums">
              {item.value}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">{item.meta}</p>
          </div>
        ))}
      </section>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Admissions & Discharges */}
        <section className="xl:col-span-7 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0E2240]">
                Patient Admissions & Discharges
              </h2>
              <p className="text-xs text-slate-500">Rolling 10-day inpatient flow</p>
            </div>
            <button
              onClick={() => setActivePage('analytics')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              Full analytics
            </button>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={flowChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="admGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="disGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Area
                  type="monotone"
                  dataKey="admissions"
                  name="Admissions"
                  stroke="#1D4ED8"
                  strokeWidth={2}
                  fill="url(#admGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="discharges"
                  name="Discharges"
                  stroke="#0EA5E9"
                  strokeWidth={2}
                  fill="url(#disGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Department-wise Patient Distribution */}
        <section className="xl:col-span-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[#0E2240]">
              Department Patient Distribution
            </h2>
            <p className="text-xs text-slate-500">Admitted vs waiting patients</p>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptPatientData} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="Admitted" stackId="p" fill="#0E2240" radius={[0, 0, 0, 0]} maxBarSize={32} />
                <Bar dataKey="Waiting" stackId="p" fill="#60A5FA" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Bed Occupancy */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[#0E2240]">
              Bed Occupancy
            </h2>
            <p className="text-xs text-slate-500">Occupied, available, and cleaning beds</p>
          </div>
          <div className="h-[235px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bedOccupancyData} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                <Bar dataKey="Occupied" stackId="b" fill="#1E40AF" maxBarSize={24} />
                <Bar dataKey="Cleaning" stackId="b" fill="#F59E0B" maxBarSize={24} />
                <Bar dataKey="Available" stackId="b" fill="#BFDBFE" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Staff Availability */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[#0E2240]">
              Staff Availability
            </h2>
            <p className="text-xs text-slate-500">Active doctors and nurses per unit</p>
          </div>
          <div className="h-[235px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={staffChartData} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                <Bar dataKey="Doctors" fill="#0E2240" radius={[3, 3, 0, 0]} maxBarSize={14} />
                <Bar dataKey="Nurses" fill="#3B82F6" radius={[3, 3, 0, 0]} maxBarSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Patient Demand Trend & Forecast */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[#0E2240]">
              Patient Demand Trend
            </h2>
            <p className="text-xs text-slate-500">Historical intake + 7-day forecast</p>
          </div>
          <div className="h-[235px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={forecastData} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} interval={3} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                <Area type="monotone" dataKey="upperBound" name="Upper Range" stroke="none" fill="#DBEAFE" fillOpacity={0.6} />
                <Line type="monotone" dataKey="historical" name="Historical" stroke="#0E2240" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="forecast" name="Forecast" stroke="#2563EB" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 2.5 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* AI Insights & Recommendations Section */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0E2240]">
              AI Insights & Coordinated Recommendations
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Synthesized by Operations Coordination Agent from all five monitoring agents
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={runAllAgents}
              disabled={runningAgentId !== null}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
            >
              <Play className="h-3 w-3" />
              Re-analyze Now
            </button>
            <button
              onClick={() => setActivePage('ai-agents')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              Open AI Command Center
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Active Alerts Column */}
          <div className="lg:col-span-6">
            <h3 className="text-xs font-semibold text-slate-500 mb-3">
              Active Alerts ({allAlerts.length})
            </h3>
            {allAlerts.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                No active alerts. All six agents report nominal hospital operations.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {allAlerts.slice(0, 5).map((alert) => (
                  <li key={alert.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className={severityColorClass(alert.severity)}>
                        {severityLabel(alert.severity)}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-slate-500">{alert.department}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-slate-500">{alert.agentName}</span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-slate-900">{alert.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{alert.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Recommendations Column */}
          <div className="lg:col-span-6 lg:border-l lg:border-slate-100 lg:pl-6">
            <h3 className="text-xs font-semibold text-slate-500 mb-3">
              Prioritized Action Plan
            </h3>
            <ul className="divide-y divide-slate-100">
              {coordinator.recommendations.slice(0, 5).map((rec, i) => (
                <li key={i} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="mt-0.5 font-mono text-xs font-semibold text-blue-700 tabular-nums">
                    0{i + 1}
                  </span>
                  <p className="text-sm leading-relaxed text-slate-700">{rec}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
