import { HospitalState } from '../types/hospital';
import {
  createSeedBeds,
  createSeedDailyHistory,
  createSeedPatients,
  createSeedStaff,
  syncBedsWithPatients,
} from '../data/seedData';
import { runAllHospitalAgents } from '../agents/aiAgents';

const STORAGE_KEY = 'medicommand_ai_state_v1';

export function createInitialHospitalState(): HospitalState {
  const patients = createSeedPatients();
  const beds = syncBedsWithPatients(createSeedBeds(), patients);
  const staff = createSeedStaff();
  const dailyHistory = createSeedDailyHistory();

  const { results, logs, coordinatedAt } = runAllHospitalAgents({
    patients,
    beds,
    staff,
    dailyHistory,
  });

  return {
    patients,
    beds,
    staff,
    dailyHistory,
    agentResults: results,
    agentLogs: logs,
    lastCoordinatedAt: coordinatedAt,
  };
}

export function loadHospitalState(): HospitalState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialHospitalState();
    }
    const parsed = JSON.parse(raw) as HospitalState;
    if (
      !parsed ||
      !Array.isArray(parsed.patients) ||
      !Array.isArray(parsed.beds) ||
      !Array.isArray(parsed.staff) ||
      !Array.isArray(parsed.dailyHistory) ||
      !parsed.agentResults
    ) {
      return createInitialHospitalState();
    }
    return parsed;
  } catch {
    return createInitialHospitalState();
  }
}

export function saveHospitalState(state: HospitalState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetHospitalState(): HospitalState {
  const fresh = createInitialHospitalState();
  saveHospitalState(fresh);
  return fresh;
}
