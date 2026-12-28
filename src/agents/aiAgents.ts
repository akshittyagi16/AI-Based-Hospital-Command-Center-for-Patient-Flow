import {
  AgentAlert,
  AgentId,
  AgentLogEntry,
  AgentResult,
  AgentSeverity,
  Bed,
  DailyMetric,
  DEPARTMENTS,
  DepartmentName,
  ForecastPoint,
  HospitalState,
  Patient,
  StaffMember,
} from '../types/hospital';
import { DEPARTMENT_INFO } from '../data/seedData';

type AgentContextInput = Pick<HospitalState, 'patients' | 'beds' | 'staff' | 'dailyHistory'>;

function nowTimeString(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function makeAlert(
  agentId: AgentId,
  agentName: string,
  severity: AgentSeverity,
  title: string,
  message: string,
  department: DepartmentName | 'Hospital-wide' = 'Hospital-wide',
  idx = 0
): AgentAlert {
  return {
    id: `${agentId}-${Date.now()}-${idx}`,
    agentId,
    agentName,
    severity,
    title,
    message,
    department,
    timestamp: nowTimeString(),
  };
}

function highestSeverity(values: AgentSeverity[]): AgentSeverity {
  if (values.includes('critical')) return 'critical';
  if (values.includes('warning')) return 'warning';
  return 'normal';
}

/**
 * Simple linear regression (y = slope * x + intercept) for Demand Forecasting Agent
 */
function linearRegression(values: number[]): { slope: number; intercept: number } {
  const n = values.length;
  if (n === 0) return { slope: 0, intercept: 0 };
  if (n === 1) return { slope: 0, intercept: values[0] };

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }
  const denom = n * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  return { slope, intercept };
}

/* -------------------------------------------------------------------------- */
/* 1. Patient Flow Monitoring Agent                                           */
/* -------------------------------------------------------------------------- */
export function runPatientFlowAgent(data: AgentContextInput): AgentResult {
  const name = 'Patient Flow Monitoring Agent';
  const waiting = data.patients.filter((p) => p.status === 'Waiting');
  const admitted = data.patients.filter((p) => p.status === 'Admitted');
  const discharged = data.patients.filter((p) => p.status === 'Discharged');
  const active = [...waiting, ...admitted];

  const avgWait = active.length
    ? Math.round(active.reduce((sum, p) => sum + p.waitMinutes, 0) / active.length)
    : 0;
  const waitingAvgWait = waiting.length
    ? Math.round(waiting.reduce((sum, p) => sum + p.waitMinutes, 0) / waiting.length)
    : 0;

  const latestDay: DailyMetric | undefined = data.dailyHistory[data.dailyHistory.length - 1];
  const admissionsToday = latestDay ? latestDay.admissions : admitted.length;
  const dischargesToday = latestDay ? latestDay.discharges : discharged.length;
  const netFlow = admissionsToday - dischargesToday;

  const alerts: AgentAlert[] = [];
  const recommendations: string[] = [];
  const reasoningSteps: string[] = [
    `Scanned ${data.patients.length} patient records (${admitted.length} admitted, ${waiting.length} waiting, ${discharged.length} discharged).`,
    `Computed overall average wait time of ${avgWait} min (waiting queue average: ${waitingAvgWait} min).`,
    `Compared daily admissions (${admissionsToday}) vs discharges (${dischargesToday}); net intake is ${netFlow >= 0 ? `+${netFlow}` : netFlow} patients.`,
  ];

  let status: AgentSeverity = 'normal';

  // Detect urgent waiting patients breaching target wait times
  const delayedUrgent = waiting.filter(
    (p) =>
      (p.priority === 'Critical' || p.priority === 'High') &&
      p.waitMinutes > DEPARTMENT_INFO[p.department].targetWaitMin
  );

  if (delayedUrgent.length > 0) {
    status = 'critical';
    const top = delayedUrgent.sort((a, b) => b.waitMinutes - a.waitMinutes)[0];
    alerts.push(
      makeAlert(
        'patient-flow',
        name,
        'critical',
        'Priority Queue Delay Detected',
        `${delayedUrgent.length} high-priority/critical waiting patient(s) exceed department target wait time. Longest: ${top.name} (${top.department}, ${top.waitMinutes} min).`,
        top.department,
        1
      )
    );
    recommendations.push(
      `Expedite triage and bed assignment for ${delayedUrgent.map((p) => p.name).slice(0, 3).join(', ')} in ${top.department}.`
    );
  }

  // Detect department overcrowding by queue size
  for (const dept of DEPARTMENTS) {
    const deptWaiting = waiting.filter((p) => p.department === dept);
    if (deptWaiting.length >= 2) {
      if (status === 'normal') status = 'warning';
      alerts.push(
        makeAlert(
          'patient-flow',
          name,
          dept === 'Emergency' ? 'critical' : 'warning',
          `${dept} Queue Congestion`,
          `${deptWaiting.length} patients currently waiting in ${dept} (target max wait: ${DEPARTMENT_INFO[dept].targetWaitMin} min).`,
          dept,
          alerts.length + 1
        )
      );
      if (dept === 'Emergency') status = 'critical';
      recommendations.push(
        `Activate fast-track triage lane in ${dept} to clear ${deptWaiting.length} queued patients.`
      );
    }
  }

  if (netFlow >= 6) {
    if (status === 'normal') status = 'warning';
    recommendations.push(
      `Net positive flow (+${netFlow} today): accelerate routine discharge summaries for stable General Medicine and Cardiology patients.`
    );
  }

  if (waitingAvgWait > 30) {
    if (status === 'normal') status = 'warning';
    recommendations.push(
      `Waiting queue average (${waitingAvgWait} min) exceeds 30-min benchmark. Rebalance intake nurses during peak window.`
    );
  }

  if (recommendations.length === 0) {
    recommendations.push('Patient flow is balanced within target wait thresholds. Continue standard hourly queue monitoring.');
  }

  reasoningSteps.push(
    `Identified ${delayedUrgent.length} delayed high-priority patient(s) and assigned status "${status.toUpperCase()}".`
  );

  const summary =
    status === 'critical'
      ? `Overcrowding risk: ${waiting.length} waiting with ${waitingAvgWait} min queue avg and ${delayedUrgent.length} delayed priority case(s).`
      : status === 'warning'
      ? `Moderate intake pressure: ${waiting.length} queued patients and net flow of ${netFlow >= 0 ? `+${netFlow}` : netFlow} today.`
      : `Healthy patient flow with ${waiting.length} waiting and ${avgWait} min average wait time.`;

  return {
    id: 'patient-flow',
    name,
    shortName: 'Patient Flow',
    description: 'Monitors patient queues, tracks admissions vs discharges, computes waiting times, and detects overcrowding.',
    methodNote: 'Rule-based threshold engine comparing live queue depth and wait minutes against per-department SLA targets.',
    status,
    lastRun: nowTimeString(),
    summary,
    metrics: [
      { label: 'Waiting Queue', value: `${waiting.length}` },
      { label: 'Avg Wait', value: `${avgWait} min` },
      { label: 'Net Flow Today', value: netFlow >= 0 ? `+${netFlow}` : `${netFlow}` },
    ],
    recommendations,
    alerts,
    reasoningSteps,
  };
}

/* -------------------------------------------------------------------------- */
/* 2. Bed Capacity Agent                                                      */
/* -------------------------------------------------------------------------- */
export function runBedCapacityAgent(data: AgentContextInput): AgentResult {
  const name = 'Bed Capacity Agent';
  const total = data.beds.length;
  const occupied = data.beds.filter((b) => b.status === 'Occupied').length;
  const available = data.beds.filter((b) => b.status === 'Available').length;
  const cleaning = data.beds.filter((b) => b.status === 'Cleaning').length;
  const occupancyPct = total > 0 ? Math.round((occupied / total) * 100) : 0;

  const icuBeds = data.beds.filter((b) => b.department === 'ICU');
  const icuOccupied = icuBeds.filter((b) => b.status === 'Occupied').length;
  const icuFree = icuBeds.filter((b) => b.status === 'Available').length;
  const icuPct = icuBeds.length ? Math.round((icuOccupied / icuBeds.length) * 100) : 0;

  const erBeds = data.beds.filter((b) => b.department === 'Emergency');
  const erOccupied = erBeds.filter((b) => b.status === 'Occupied').length;
  const erFree = erBeds.filter((b) => b.status === 'Available').length;
  const erPct = erBeds.length ? Math.round((erOccupied / erBeds.length) * 100) : 0;

  const alerts: AgentAlert[] = [];
  const recommendations: string[] = [];
  const reasoningSteps: string[] = [
    `Evaluated ${total} beds: ${occupied} occupied (${occupancyPct}%), ${available} available, ${cleaning} cleaning.`,
    `Checked critical units: ICU at ${icuPct}% (${icuFree} free), Emergency at ${erPct}% (${erFree} free).`,
  ];

  let status: AgentSeverity = 'normal';

  if (icuPct >= 80) {
    status = icuPct >= 90 || icuFree <= 1 ? 'critical' : 'warning';
    alerts.push(
      makeAlert(
        'bed-capacity',
        name,
        status,
        'ICU Bed Capacity Tight',
        `ICU is at ${icuPct}% occupancy (${icuOccupied}/${icuBeds.length} beds used, only ${icuFree} available).`,
        'ICU',
        1
      )
    );
    recommendations.push(
      `Hold remaining ICU bed(s) for critical arrivals and evaluate step-down transfer to Cardiology/General Medicine for stabilizing patients.`
    );
  }

  if (erPct >= 75) {
    if (status === 'normal') status = 'warning';
    if (erPct >= 90) status = 'critical';
    alerts.push(
      makeAlert(
        'bed-capacity',
        name,
        erPct >= 90 ? 'critical' : 'warning',
        'Emergency Bay Utilization Elevated',
        `Emergency bays are ${erPct}% full (${erOccupied}/${erBeds.length}). ${erFree} bay(s) open for incoming trauma.`,
        'Emergency',
        alerts.length + 1
      )
    );
    recommendations.push(
      `Transfer admitted Emergency boarders to open General Medicine or Cardiology beds to keep ER bays available.`
    );
  }

  // Recommend concrete bed matches for waiting patients
  const waiting = data.patients.filter((p) => p.status === 'Waiting');
  for (const patient of waiting.slice(0, 3)) {
    const match = data.beds.find((b) => b.department === patient.department && b.status === 'Available');
    if (match) {
      recommendations.push(
        `Assign waiting patient ${patient.name} (${patient.department}) to available bed ${match.id} (${match.room}).`
      );
    } else {
      const fallback = data.beds.find((b) => b.department === 'General Medicine' && b.status === 'Available');
      if (fallback) {
        recommendations.push(
          `No open ${patient.department} bed for ${patient.name}; consider temporary overflow bed ${fallback.id} in General Medicine.`
        );
      }
    }
  }

  if (cleaning > 0) {
    const cleaningList = data.beds.filter((b) => b.status === 'Cleaning').map((b) => b.id).join(', ');
    recommendations.push(
      `Prioritize housekeeping turnover for ${cleaning} cleaning bed(s) (${cleaningList}) to expand usable capacity.`
    );
  }

  if (occupancyPct >= 85) {
    status = 'critical';
  } else if (occupancyPct >= 72 && status === 'normal') {
    status = 'warning';
  }

  reasoningSteps.push(
    `Generated bed allocation matches for ${Math.min(waiting.length, 3)} waiting patient(s) and flagged ${cleaning} bed(s) awaiting turnover.`
  );

  const summary =
    status === 'critical'
      ? `Critical bed pressure: hospital at ${occupancyPct}%, ICU has ${icuFree} free bed(s), Emergency has ${erFree} free.`
      : status === 'warning'
      ? `Elevated bed utilization at ${occupancyPct}% (${available} open, ${cleaning} cleaning).`
      : `Capacity healthy at ${occupancyPct}% occupancy with ${available} available beds across departments.`;

  return {
    id: 'bed-capacity',
    name,
    shortName: 'Bed Capacity',
    description: 'Tracks occupied, available, and cleaning beds, monitors ICU and ER thresholds, and recommends bed allocations.',
    methodNote: 'Rule-based capacity checks (>75% warning, >85% critical) with direct waiting-patient-to-bed matching.',
    status,
    lastRun: nowTimeString(),
    summary,
    metrics: [
      { label: 'Occupancy', value: `${occupancyPct}%` },
      { label: 'Available Beds', value: `${available}` },
      { label: 'ICU Free', value: `${icuFree}/${icuBeds.length}` },
    ],
    recommendations: recommendations.length
      ? recommendations
      : ['Bed capacity is comfortably distributed across all departments.'],
    alerts,
    reasoningSteps,
  };
}

/* -------------------------------------------------------------------------- */
/* 3. Staff Availability Agent                                                */
/* -------------------------------------------------------------------------- */
export function runStaffAvailabilityAgent(data: AgentContextInput): AgentResult {
  const name = 'Staff Availability Agent';
  const doctors = data.staff.filter((s) => s.role === 'Doctor');
  const nurses = data.staff.filter((s) => s.role === 'Nurse');

  const activeDoctors = doctors.filter((s) => s.status === 'Available' || s.status === 'On Duty');
  const activeNurses = nurses.filter((s) => s.status === 'Available' || s.status === 'On Duty');
  const availableNow = data.staff.filter((s) => s.status === 'Available').length;

  const alerts: AgentAlert[] = [];
  const recommendations: string[] = [];
  const reasoningSteps: string[] = [
    `Audited ${data.staff.length} staff (${activeDoctors.length}/${doctors.length} doctors active, ${activeNurses.length}/${nurses.length} nurses active).`,
  ];

  let status: AgentSeverity = 'normal';
  const surplusDepts: Array<{ dept: DepartmentName; nurseCount: number; patientCount: number }> = [];

  for (const dept of DEPARTMENTS) {
    const deptActivePatients = data.patients.filter(
      (p) => p.department === dept && p.status !== 'Discharged'
    ).length;
    const deptDoctors = activeDoctors.filter((s) => s.department === dept).length;
    const deptNurses = activeNurses.filter((s) => s.department === dept).length;

    const maxPatientsPerNurse = dept === 'ICU' ? 2 : dept === 'Emergency' ? 3 : 4;
    const ratio = deptNurses > 0 ? deptActivePatients / deptNurses : deptActivePatients;

    if (deptActivePatients > 0 && (deptNurses === 0 || ratio > maxPatientsPerNurse)) {
      const severity: AgentSeverity = dept === 'ICU' || dept === 'Emergency' || deptNurses === 0 ? 'critical' : 'warning';
      if (severity === 'critical' || status === 'normal') status = severity;
      alerts.push(
        makeAlert(
          'staff-availability',
          name,
          severity,
          `${dept} Nurse Shortage`,
          `${dept} has ${deptActivePatients} active patients with only ${deptNurses} active nurse(s) (ratio ${deptNurses ? ratio.toFixed(1) : '∞'}:1, target ≤ ${maxPatientsPerNurse}:1).`,
          dept,
          alerts.length + 1
        )
      );
      recommendations.push(
        `Add at least 1 nurse to ${dept} immediately to bring ratio back near ${maxPatientsPerNurse}:1.`
      );
    } else if (deptNurses >= 2 && ratio <= 2.5 && dept !== 'ICU') {
      surplusDepts.push({ dept, nurseCount: deptNurses, patientCount: deptActivePatients });
    }

    if (deptActivePatients > 0 && deptDoctors === 0) {
      status = 'critical';
      alerts.push(
        makeAlert(
          'staff-availability',
          name,
          'critical',
          `No Active Doctor in ${dept}`,
          `${dept} has ${deptActivePatients} active patient(s) and 0 active doctors on shift.`,
          dept,
          alerts.length + 1
        )
      );
      recommendations.push(`Call in an on-call physician to cover ${dept} immediately.`);
    }
  }

  // Shift coverage check
  const morningStaff = data.staff.filter((s) => s.shift === 'Morning').length;
  const nightStaff = data.staff.filter((s) => s.shift === 'Night').length;
  if (nightStaff < Math.max(3, Math.round(morningStaff * 0.35))) {
    if (status === 'normal') status = 'warning';
    recommendations.push(
      `Night shift has only ${nightStaff} assigned staff vs ${morningStaff} on morning shift. Schedule cross-trained relief for overnight coverage.`
    );
  }

  if (surplusDepts.length > 0 && alerts.length > 0) {
    const donor = surplusDepts[0];
    recommendations.push(
      `${donor.dept} currently has light nursing load (${donor.patientCount} patients / ${donor.nurseCount} nurses) and can supply a float nurse.`
    );
  }

  reasoningSteps.push(
    `Checked patient-to-nurse ratios across all 6 departments (ICU target ≤ 2:1, Emergency ≤ 3:1, wards ≤ 4:1).`
  );
  reasoningSteps.push(`Checked shift balance: Morning=${morningStaff}, Night=${nightStaff}.`);

  const summary =
    status === 'critical'
      ? `Staffing shortage detected: ${alerts.length} department alert(s) require rapid shift cover.`
      : status === 'warning'
      ? `Tight shift coverage in key areas; ${availableNow} staff currently marked Available.`
      : `All departments meet safe doctor and nurse staffing ratios (${activeDoctors.length} doctors, ${activeNurses.length} nurses active).`;

  return {
    id: 'staff-availability',
    name,
    shortName: 'Staff Availability',
    description: 'Monitors doctors and nurses, checks shift balance, and flags understaffed departments using care ratios.',
    methodNote: 'Rule-based acuity ratio engine checking active doctors/nurses against department patient counts and shifts.',
    status,
    lastRun: nowTimeString(),
    summary,
    metrics: [
      { label: 'Active Doctors', value: `${activeDoctors.length}/${doctors.length}` },
      { label: 'Active Nurses', value: `${activeNurses.length}/${nurses.length}` },
      { label: 'Available Now', value: `${availableNow}` },
    ],
    recommendations: recommendations.length
      ? recommendations
      : ['Staffing coverage and shift distribution are balanced across all units.'],
    alerts,
    reasoningSteps,
  };
}

/* -------------------------------------------------------------------------- */
/* 4. Demand Forecasting Agent                                                */
/* -------------------------------------------------------------------------- */
export function runDemandForecastingAgent(data: AgentContextInput): AgentResult {
  const name = 'Demand Forecasting Agent';
  const history = data.dailyHistory;
  const admissionsSeries = history.map((d) => d.admissions);
  const { slope, intercept } = linearRegression(admissionsSeries);

  // Recent 3-day weighted average for short-term blending
  const len = admissionsSeries.length;
  const wma3 =
    len >= 3
      ? Math.round(
          admissionsSeries[len - 1] * 0.5 +
            admissionsSeries[len - 2] * 0.3 +
            admissionsSeries[len - 3] * 0.2
        )
      : admissionsSeries[len - 1] || 20;

  const forecastData: ForecastPoint[] = [];

  // Last 10 historical points for clean chart readability
  const recentHistory = history.slice(-10);
  recentHistory.forEach((entry, index) => {
    const isLast = index === recentHistory.length - 1;
    forecastData.push({
      date: entry.date,
      label: entry.label,
      historical: entry.admissions,
      ...(isLast ? { forecast: entry.admissions, upperBound: entry.admissions, lowerBound: entry.admissions } : {}),
    });
  });

  // Next 7 days statistical forecast
  const lastDate = history.length
    ? new Date(history[history.length - 1].date + 'T12:00:00')
    : new Date();
  const futurePredictions: number[] = [];

  for (let step = 1; step <= 7; step++) {
    const nextDate = new Date(lastDate);
    nextDate.setDate(nextDate.getDate() + step);
    const iso = nextDate.toISOString().split('T')[0];
    const label = nextDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const dayOfWeek = nextDate.getDay();
    const weekendFactor = dayOfWeek === 0 || dayOfWeek === 6 ? -1.5 : 0.8;

    const regVal = intercept + slope * (len - 1 + step);
    // Blend linear regression (65%) with 3-day weighted moving average (35%)
    const raw = regVal * 0.65 + wma3 * 0.35 + weekendFactor;
    const predicted = Math.max(10, Math.round(raw));
    futurePredictions.push(predicted);

    forecastData.push({
      date: iso,
      label,
      forecast: predicted,
      lowerBound: Math.max(8, predicted - 3),
      upperBound: predicted + 3,
    });
  }

  const avgForecast = Math.round(
    futurePredictions.reduce((sum, v) => sum + v, 0) / futurePredictions.length
  );
  const peakForecast = Math.max(...futurePredictions);
  const peakIdx = futurePredictions.indexOf(peakForecast);
  const peakLabel = forecastData[forecastData.length - 7 + peakIdx]?.label || 'Upcoming';
  const latestAdmission = admissionsSeries[len - 1] || 0;
  const pctChange =
    latestAdmission > 0 ? Math.round(((avgForecast - latestAdmission) / latestAdmission) * 100) : 0;

  const alerts: AgentAlert[] = [];
  const recommendations: string[] = [];
  let status: AgentSeverity = 'normal';

  if (slope > 0.6 || peakForecast >= 35) {
    status = peakForecast >= 38 ? 'critical' : 'warning';
    alerts.push(
      makeAlert(
        'demand-forecasting',
        name,
        status,
        'Upward Patient Demand Forecast',
        `Model projects peak of ${peakForecast} daily admissions on ${peakLabel} (trend slope: +${slope.toFixed(2)} patients/day).`,
        'Hospital-wide',
        1
      )
    );
    recommendations.push(
      `Prepare surge staffing and pre-clean reserve beds ahead of peak projected demand on ${peakLabel} (${peakForecast} admissions).`
    );
  }

  recommendations.push(
    `7-day projected average is ${avgForecast} admissions/day (${pctChange >= 0 ? `+${pctChange}%` : `${pctChange}%`} vs latest day).`
  );
  if (slope > 0.3) {
    recommendations.push(
      `Trend shows steady upward inflow (+${slope.toFixed(2)}/day). Coordinate discharge planning 24 hours earlier for stable wards.`
    );
  }

  const reasoningSteps: string[] = [
    `Analyzed ${history.length} days of historical admission records.`,
    `Fitted OLS linear regression: y = ${slope.toFixed(2)}x + ${intercept.toFixed(1)}.`,
    `Computed 3-day weighted moving average (${wma3} admissions/day) and blended 65% regression / 35% WMA with mild weekday/weekend adjustment.`,
    `Projected next 7 days averaging ${avgForecast}/day with peak ${peakForecast} on ${peakLabel}.`,
  ];

  const summary =
    status === 'critical'
      ? `High surge projected: peak ${peakForecast} admissions on ${peakLabel} (+${slope.toFixed(2)}/day trend).`
      : status === 'warning'
      ? `Rising demand trend: 7-day avg ${avgForecast}/day, peaking at ${peakForecast} on ${peakLabel}.`
      : `Stable demand outlook: ${avgForecast} predicted admissions/day over the next 7 days.`;

  return {
    id: 'demand-forecasting',
    name,
    shortName: 'Demand Forecasting',
    description: 'Analyzes historical admission patterns using regression and moving averages to predict 7-day patient demand.',
    methodNote: 'Statistical forecast blending OLS linear regression (65%) and 3-day weighted moving average (35%).',
    status,
    lastRun: nowTimeString(),
    summary,
    metrics: [
      { label: '7-Day Avg', value: `${avgForecast}/day` },
      { label: 'Peak Forecast', value: `${peakForecast} (${peakLabel})` },
      { label: 'Daily Trend', value: slope >= 0 ? `+${slope.toFixed(2)}` : slope.toFixed(2) },
    ],
    recommendations,
    alerts,
    reasoningSteps,
    forecastData,
  };
}

/* -------------------------------------------------------------------------- */
/* 5. Resource Optimization Agent                                             */
/* -------------------------------------------------------------------------- */
export function runResourceOptimizationAgent(data: AgentContextInput): AgentResult {
  const name = 'Resource Optimization Agent';
  const deptStats = DEPARTMENTS.map((dept) => {
    const patients = data.patients.filter((p) => p.department === dept && p.status !== 'Discharged');
    const waiting = patients.filter((p) => p.status === 'Waiting').length;
    const beds = data.beds.filter((b) => b.department === dept);
    const occBeds = beds.filter((b) => b.status === 'Occupied').length;
    const freeBeds = beds.filter((b) => b.status === 'Available').length;
    const bedPct = beds.length ? Math.round((occBeds / beds.length) * 100) : 0;

    const activeNurses = data.staff.filter(
      (s) => s.department === dept && s.role === 'Nurse' && (s.status === 'Available' || s.status === 'On Duty')
    ).length;
    const activeDoctors = data.staff.filter(
      (s) => s.department === dept && s.role === 'Doctor' && (s.status === 'Available' || s.status === 'On Duty')
    ).length;

    // Composite load index (0–100+): 55% bed utilization + 30% patient/nurse load + 15% queue pressure
    const nurseLoad = activeNurses > 0 ? Math.min(120, (patients.length / (activeNurses * 3)) * 100) : 100;
    const queueLoad = Math.min(100, waiting * 35);
    const loadScore = Math.round(bedPct * 0.55 + nurseLoad * 0.3 + queueLoad * 0.15);

    return {
      dept,
      patients: patients.length,
      waiting,
      bedPct,
      freeBeds,
      activeNurses,
      activeDoctors,
      loadScore,
    };
  });

  const sorted = [...deptStats].sort((a, b) => b.loadScore - a.loadScore);
  const highest = sorted[0];
  const lowest = sorted[sorted.length - 1];
  const imbalance = highest.loadScore - lowest.loadScore;

  const alerts: AgentAlert[] = [];
  const recommendations: string[] = [];
  let status: AgentSeverity = 'normal';

  if (highest.loadScore >= 80) {
    status = highest.loadScore >= 92 ? 'critical' : 'warning';
    alerts.push(
      makeAlert(
        'resource-optimization',
        name,
        status,
        `High Workload in ${highest.dept}`,
        `${highest.dept} carries the highest operational load (${highest.loadScore}/100 index) while ${lowest.dept} operates at ${lowest.loadScore}/100.`,
        highest.dept,
        1
      )
    );
  }

  if (imbalance >= 30) {
    if (status === 'normal') status = 'warning';
    recommendations.push(
      `Reallocate 1 float nurse from ${lowest.dept} (${lowest.loadScore}/100 load) to ${highest.dept} (${highest.loadScore}/100 load) for the current shift.`
    );
  }

  const cleaningBeds = data.beds.filter((b) => b.status === 'Cleaning');
  if (cleaningBeds.length > 0 && highest.freeBeds <= 2) {
    recommendations.push(
      `Fast-track housekeeping turnover for ${cleaningBeds.map((b) => b.id).join(', ')} to relieve pressure near ${highest.dept}.`
    );
  }

  // Overflow bed transfer suggestion
  const overflowDonor = sorted.find((d) => d.dept !== highest.dept && d.freeBeds >= 2 && d.loadScore < 65);
  if (overflowDonor && highest.freeBeds <= 2) {
    recommendations.push(
      `Route stable non-critical admissions away from ${highest.dept} to ${overflowDonor.dept}, which has ${overflowDonor.freeBeds} open beds.`
    );
  }

  if (recommendations.length === 0) {
    recommendations.push('Department workloads are well-balanced; no immediate staff or bed redistribution is required.');
  }

  const reasoningSteps: string[] = [
    `Computed composite workload index per department (55% bed utilization + 30% nurse workload + 15% waiting queue).`,
    `Highest pressure: ${highest.dept} (${highest.loadScore}/100). Lowest pressure: ${lowest.dept} (${lowest.loadScore}/100).`,
    `Workload spread across hospital: ${imbalance} points.`,
  ];

  const summary =
    status === 'critical'
      ? `Severe imbalance (${imbalance} pt spread): redistribute resources from ${lowest.dept} to ${highest.dept}.`
      : status === 'warning'
      ? `Moderate imbalance (${imbalance} pt spread): ${highest.dept} needs support from lighter departments.`
      : `Balanced resource utilization across all 6 departments (spread: ${imbalance} pts).`;

  return {
    id: 'resource-optimization',
    name,
    shortName: 'Resource Optimization',
    description: 'Cross-analyzes beds, staff, and queues to detect workload imbalances and recommend resource redistribution.',
    methodNote: 'Weighted composite load-balancing heuristic across all six departments.',
    status,
    lastRun: nowTimeString(),
    summary,
    metrics: [
      { label: 'Peak Load Dept', value: `${highest.dept}` },
      { label: 'Lightest Dept', value: `${lowest.dept}` },
      { label: 'Load Spread', value: `${imbalance} pts` },
    ],
    recommendations,
    alerts,
    reasoningSteps,
  };
}

/* -------------------------------------------------------------------------- */
/* 6. Operations Coordination Agent (Central Orchestrator)                    */
/* -------------------------------------------------------------------------- */
export function runOperationsCoordinationAgent(
  data: AgentContextInput,
  otherResults: Record<Exclude<AgentId, 'operations-coordination'>, AgentResult>
): AgentResult {
  const name = 'Operations Coordination Agent';
  const agents = Object.values(otherResults);
  const allAlerts = agents.flatMap((a) => a.alerts);
  const criticalAlerts = allAlerts.filter((a) => a.severity === 'critical');
  const warningAlerts = allAlerts.filter((a) => a.severity === 'warning');

  const overallStatus = highestSeverity(agents.map((a) => a.status));
  const combinedAlerts: AgentAlert[] = [];
  const recommendations: string[] = [];

  // Detect compound cross-agent risks
  const bedCritical = otherResults['bed-capacity'].status !== 'normal';
  const staffCritical = otherResults['staff-availability'].status !== 'normal';
  const flowCritical = otherResults['patient-flow'].status !== 'normal';
  const demandRising = otherResults['demand-forecasting'].status !== 'normal';

  if (bedCritical && demandRising) {
    combinedAlerts.push(
      makeAlert(
        'operations-coordination',
        name,
        'critical',
        'Compound Risk: Rising Demand vs Tight Beds',
        'Bed Capacity Agent reports tight beds while Demand Forecasting Agent projects rising admissions over the next 7 days.',
        'Hospital-wide',
        1
      )
    );
    recommendations.push(
      'Escalate discharge review cycle and hold reserve step-down capacity to absorb forecasted admission surge.'
    );
  }

  if (flowCritical && staffCritical) {
    combinedAlerts.push(
      makeAlert(
        'operations-coordination',
        name,
        'critical',
        'Compound Risk: Queue Congestion & Staff Shortage',
        'Patient Flow delays coincide with active nurse/doctor ratio warnings. Combined response recommended.',
        'Hospital-wide',
        2
      )
    );
    recommendations.push(
      'Prioritize float staff redeployment from Resource Optimization Agent to clear urgent waiting queues first.'
    );
  }

  // Synthesize top prioritized action from each specialized agent
  for (const agent of agents) {
    if (agent.status !== 'normal' && agent.recommendations[0]) {
      recommendations.push(`[${agent.shortName}] ${agent.recommendations[0]}`);
    }
  }

  if (recommendations.length === 0) {
    recommendations.push(
      'All five operational agents report nominal conditions. Maintain standard shift monitoring and run hourly syncs.'
    );
  }

  const totalBeds = data.beds.length;
  const occBeds = data.beds.filter((b) => b.status === 'Occupied').length;
  const waitingCount = data.patients.filter((p) => p.status === 'Waiting').length;
  const activeDoctors = data.staff.filter(
    (s) => s.role === 'Doctor' && (s.status === 'Available' || s.status === 'On Duty')
  ).length;
  const activeNurses = data.staff.filter(
    (s) => s.role === 'Nurse' && (s.status === 'Available' || s.status === 'On Duty')
  ).length;

  const timestamp = nowTimeString();
  const statusLabel =
    overallStatus === 'critical'
      ? 'ACTION REQUIRED'
      : overallStatus === 'warning'
      ? 'ELEVATED PRESSURE'
      : 'STABLE OPERATIONS';

  const reportLines = [
    `MEDICOMMAND AI — HOSPITAL OPERATIONS REPORT`,
    `Generated: ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} at ${timestamp}`,
    `Overall Hospital Status: ${statusLabel}`,
    ``,
    `1. LIVE SNAPSHOT`,
    `   • Bed Occupancy: ${occBeds}/${totalBeds} (${Math.round((occBeds / totalBeds) * 100)}%)`,
    `   • Patients Waiting: ${waitingCount}`,
    `   • Active Clinical Staff: ${activeDoctors} doctors, ${activeNurses} nurses`,
    `   • Active Agent Alerts: ${criticalAlerts.length} critical, ${warningAlerts.length} warning`,
    ``,
    `2. AGENT-BY-AGENT SUMMARY`,
    ...agents.map((a) => `   • ${a.name} [${a.status.toUpperCase()}]: ${a.summary}`),
    ``,
    `3. PRIORITIZED ACTION PLAN`,
    ...recommendations.slice(0, 6).map((r, i) => `   ${i + 1}. ${r}`),
  ];

  const reasoningSteps: string[] = [
    `Collected live findings from all 5 operational agents (${agents.length} reports aggregated).`,
    `Counted ${criticalAlerts.length} critical and ${warningAlerts.length} warning alerts across departments.`,
    `Checked cross-agent compound rules (Demand+Beds, Flow+Staff) and generated ${combinedAlerts.length} escalation alert(s).`,
    `Compiled unified Operations Report with status "${statusLabel}".`,
  ];

  const summary =
    overallStatus === 'critical'
      ? `Coordinated alert: ${criticalAlerts.length} critical and ${warningAlerts.length} warning findings require immediate attention.`
      : overallStatus === 'warning'
      ? `Elevated hospital pressure: ${warningAlerts.length} warning(s) flagged across operational agents.`
      : `All 5 monitoring agents report stable operations with no critical bottlenecks.`;

  return {
    id: 'operations-coordination',
    name,
    shortName: 'Operations Coordinator',
    description: 'Central orchestrator that collects findings from all five agents, detects compound risks, and compiles the operations report.',
    methodNote: 'Multi-agent rule aggregator detecting cross-department bottlenecks and synthesizing action plans.',
    status: overallStatus,
    lastRun: timestamp,
    summary,
    metrics: [
      { label: 'Critical Alerts', value: `${criticalAlerts.length + combinedAlerts.filter((a) => a.severity === 'critical').length}` },
      { label: 'Warnings', value: `${warningAlerts.length}` },
      { label: 'Agents Synced', value: `5/5` },
    ],
    recommendations,
    alerts: combinedAlerts,
    reasoningSteps,
    reportText: reportLines.join('\n'),
  };
}

/* -------------------------------------------------------------------------- */
/* Central Orchestrator Runners                                               */
/* -------------------------------------------------------------------------- */

export const AGENT_ORDER: AgentId[] = [
  'patient-flow',
  'bed-capacity',
  'staff-availability',
  'demand-forecasting',
  'resource-optimization',
  'operations-coordination',
];

export function runAllHospitalAgents(data: AgentContextInput): {
  results: Record<AgentId, AgentResult>;
  logs: AgentLogEntry[];
  coordinatedAt: string;
} {
  const t0 = performance.now();
  const patientFlow = runPatientFlowAgent(data);
  const bedCapacity = runBedCapacityAgent(data);
  const staffAvailability = runStaffAvailabilityAgent(data);
  const demandForecasting = runDemandForecastingAgent(data);
  const resourceOptimization = runResourceOptimizationAgent(data);

  const others = {
    'patient-flow': patientFlow,
    'bed-capacity': bedCapacity,
    'staff-availability': staffAvailability,
    'demand-forecasting': demandForecasting,
    'resource-optimization': resourceOptimization,
  };

  const operationsCoordination = runOperationsCoordinationAgent(data, others);
  const elapsed = Math.max(4, Math.round(performance.now() - t0));

  const results: Record<AgentId, AgentResult> = {
    ...others,
    'operations-coordination': operationsCoordination,
  };

  const logs: AgentLogEntry[] = AGENT_ORDER.map((id, i) => ({
    id: `log-${Date.now()}-${i}`,
    agentId: id,
    agentName: results[id].name,
    status: results[id].status,
    summary: results[id].summary,
    alertCount: results[id].alerts.length,
    timestamp: results[id].lastRun,
    durationMs: Math.max(1, Math.round(elapsed / 6)),
  }));

  return {
    results,
    logs: logs.reverse(),
    coordinatedAt: nowTimeString(),
  };
}

export function runSingleHospitalAgent(
  agentId: AgentId,
  data: AgentContextInput,
  existing: Record<AgentId, AgentResult>
): { updatedResults: Record<AgentId, AgentResult>; log: AgentLogEntry; coordinatedAt?: string } {
  const t0 = performance.now();
  let result: AgentResult;

  switch (agentId) {
    case 'patient-flow':
      result = runPatientFlowAgent(data);
      break;
    case 'bed-capacity':
      result = runBedCapacityAgent(data);
      break;
    case 'staff-availability':
      result = runStaffAvailabilityAgent(data);
      break;
    case 'demand-forecasting':
      result = runDemandForecastingAgent(data);
      break;
    case 'resource-optimization':
      result = runResourceOptimizationAgent(data);
      break;
    case 'operations-coordination':
      result = runOperationsCoordinationAgent(data, {
        'patient-flow': existing['patient-flow'],
        'bed-capacity': existing['bed-capacity'],
        'staff-availability': existing['staff-availability'],
        'demand-forecasting': existing['demand-forecasting'],
        'resource-optimization': existing['resource-optimization'],
      });
      break;
  }

  const updatedResults = { ...existing, [agentId]: result };
  let coordinatedAt: string | undefined;

  // Whenever an individual monitoring agent runs, sync Operations Coordinator report automatically
  if (agentId !== 'operations-coordination') {
    const coord = runOperationsCoordinationAgent(data, {
      'patient-flow': updatedResults['patient-flow'],
      'bed-capacity': updatedResults['bed-capacity'],
      'staff-availability': updatedResults['staff-availability'],
      'demand-forecasting': updatedResults['demand-forecasting'],
      'resource-optimization': updatedResults['resource-optimization'],
    });
    updatedResults['operations-coordination'] = coord;
    coordinatedAt = coord.lastRun;
  } else {
    coordinatedAt = result.lastRun;
  }

  const durationMs = Math.max(1, Math.round(performance.now() - t0));
  const log: AgentLogEntry = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    agentId,
    agentName: result.name,
    status: result.status,
    summary: result.summary,
    alertCount: result.alerts.length,
    timestamp: result.lastRun,
    durationMs,
  };

  return { updatedResults, log, coordinatedAt };
}
