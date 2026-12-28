import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  AgentAlert,
  AgentId,
  BedStatus,
  DepartmentName,
  HospitalState,
  PageRoute,
  Patient,
  StaffMember,
  StaffStatus,
} from '../types/hospital';
import { loadHospitalState, resetHospitalState, saveHospitalState } from '../store/storage';
import { runAllHospitalAgents, runSingleHospitalAgent } from '../agents/aiAgents';

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warning';
}

interface HospitalContextValue {
  state: HospitalState;
  activePage: PageRoute;
  setActivePage: (page: PageRoute) => void;
  departmentFilter: DepartmentName | 'All';
  setDepartmentFilter: (dept: DepartmentName | 'All') => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;

  // Derived hospital alerts across all 6 agents
  allAlerts: AgentAlert[];
  runningAgentId: AgentId | 'all' | null;

  // Patient CRUD
  addPatient: (input: Omit<Patient, 'id'>) => void;
  updatePatient: (id: string, updates: Partial<Patient>) => void;
  deletePatient: (id: string) => void;
  dischargePatient: (id: string) => void;

  // Bed Operations
  allocateBed: (bedId: string, patientId: string) => void;
  releaseBed: (bedId: string, markCleaning?: boolean) => void;
  setBedStatus: (bedId: string, status: BedStatus) => void;

  // Staff CRUD
  addStaff: (input: Omit<StaffMember, 'id'>) => void;
  updateStaff: (id: string, updates: Partial<StaffMember>) => void;
  setStaffStatus: (id: string, status: StaffStatus) => void;
  deleteStaff: (id: string) => void;

  // AI Agent Actions
  runAgent: (agentId: AgentId) => void;
  runAllAgents: () => void;

  // Demo Data Reset
  resetDemoData: () => void;
}

const HospitalContext = createContext<HospitalContextValue | null>(null);

export function HospitalProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<HospitalState>(() => loadHospitalState());
  const [activePage, setActivePage] = useState<PageRoute>('dashboard');
  const [departmentFilter, setDepartmentFilter] = useState<DepartmentName | 'All'>('All');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [runningAgentId, setRunningAgentId] = useState<AgentId | 'all' | null>(null);

  // Persist every state change to LocalStorage
  useEffect(() => {
    saveHospitalState(state);
  }, [state]);

  const pushToast = (message: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Helper to update today's daily history counters when admissions/discharges change
  const bumpDailyHistory = (
    history: HospitalState['dailyHistory'],
    field: 'admissions' | 'discharges' | 'emergencyVisits',
    delta: number
  ) => {
    if (history.length === 0) return history;
    const updated = [...history];
    const last = { ...updated[updated.length - 1] };
    last[field] = Math.max(0, last[field] + delta);
    updated[updated.length - 1] = last;
    return updated;
  };

  const addPatient = (input: Omit<Patient, 'id'>) => {
    setState((prev) => {
      const nextNum =
        prev.patients.reduce((max, p) => {
          const parsed = parseInt(p.id.replace('PT-', ''), 10);
          return Number.isNaN(parsed) ? max : Math.max(max, parsed);
        }, 1000) + 1;
      const newId = `PT-${nextNum}`;
      const newPatient: Patient = { ...input, id: newId };

      let beds = prev.beds;
      if (newPatient.status === 'Admitted' && newPatient.bedId) {
        beds = prev.beds.map((b) =>
          b.id === newPatient.bedId ? { ...b, status: 'Occupied', patientId: newId } : b
        );
      }

      let dailyHistory = prev.dailyHistory;
      if (newPatient.status === 'Admitted') {
        dailyHistory = bumpDailyHistory(dailyHistory, 'admissions', 1);
      }
      if (newPatient.department === 'Emergency') {
        dailyHistory = bumpDailyHistory(dailyHistory, 'emergencyVisits', 1);
      }

      return {
        ...prev,
        patients: [newPatient, ...prev.patients],
        beds,
        dailyHistory,
      };
    });
    pushToast(`Registered patient ${input.name}.`, 'success');
  };

  const updatePatient = (id: string, updates: Partial<Patient>) => {
    setState((prev) => {
      const existing = prev.patients.find((p) => p.id === id);
      if (!existing) return prev;

      const updatedPatient: Patient = { ...existing, ...updates };
      let beds = [...prev.beds];

      // Release old bed if changed or patient is no longer admitted
      if (existing.bedId && (existing.bedId !== updatedPatient.bedId || updatedPatient.status !== 'Admitted')) {
        beds = beds.map((b) =>
          b.id === existing.bedId && b.patientId === id
            ? { ...b, status: 'Available', patientId: undefined }
            : b
        );
      }

      // Occupy new bed if admitted with a bedId
      if (updatedPatient.status === 'Admitted' && updatedPatient.bedId) {
        beds = beds.map((b) =>
          b.id === updatedPatient.bedId ? { ...b, status: 'Occupied', patientId: id } : b
        );
      } else if (updatedPatient.status !== 'Admitted') {
        updatedPatient.bedId = undefined;
      }

      return {
        ...prev,
        patients: prev.patients.map((p) => (p.id === id ? updatedPatient : p)),
        beds,
      };
    });
    pushToast('Patient record updated.', 'success');
  };

  const deletePatient = (id: string) => {
    setState((prev) => {
      const existing = prev.patients.find((p) => p.id === id);
      const beds = existing?.bedId
        ? prev.beds.map((b) =>
            b.id === existing.bedId ? { ...b, status: 'Available' as BedStatus, patientId: undefined } : b
          )
        : prev.beds;
      return {
        ...prev,
        patients: prev.patients.filter((p) => p.id !== id),
        beds,
      };
    });
    pushToast('Patient record removed.', 'info');
  };

  const dischargePatient = (id: string) => {
    const today = new Date().toISOString().split('T')[0];
    setState((prev) => {
      const existing = prev.patients.find((p) => p.id === id);
      if (!existing) return prev;

      const beds = existing.bedId
        ? prev.beds.map((b) =>
            b.id === existing.bedId ? { ...b, status: 'Cleaning' as BedStatus, patientId: undefined } : b
          )
        : prev.beds;

      return {
        ...prev,
        patients: prev.patients.map((p) =>
          p.id === id ? { ...p, status: 'Discharged', dischargeDate: today, bedId: undefined } : p
        ),
        beds,
        dailyHistory: bumpDailyHistory(prev.dailyHistory, 'discharges', 1),
      };
    });
    pushToast('Patient discharged. Assigned bed moved to Cleaning.', 'success');
  };

  const allocateBed = (bedId: string, patientId: string) => {
    setState((prev) => {
      const patient = prev.patients.find((p) => p.id === patientId);
      const targetBed = prev.beds.find((b) => b.id === bedId);
      if (!patient || !targetBed) return prev;

      const wasWaiting = patient.status === 'Waiting';

      const beds = prev.beds.map((b) => {
        if (b.id === bedId) return { ...b, status: 'Occupied' as BedStatus, patientId };
        if (b.patientId === patientId && b.id !== bedId) {
          return { ...b, status: 'Available' as BedStatus, patientId: undefined };
        }
        return b;
      });

      const patients = prev.patients.map((p) =>
        p.id === patientId
          ? { ...p, status: 'Admitted' as const, bedId, department: targetBed.department }
          : p
      );

      const dailyHistory = wasWaiting
        ? bumpDailyHistory(prev.dailyHistory, 'admissions', 1)
        : prev.dailyHistory;

      return { ...prev, beds, patients, dailyHistory };
    });
    pushToast(`Bed ${bedId} allocated successfully.`, 'success');
  };

  const releaseBed = (bedId: string, markCleaning = true) => {
    setState((prev) => {
      const bed = prev.beds.find((b) => b.id === bedId);
      if (!bed) return prev;
      const pid = bed.patientId;

      const beds = prev.beds.map((b) =>
        b.id === bedId
          ? { ...b, status: (markCleaning ? 'Cleaning' : 'Available') as BedStatus, patientId: undefined }
          : b
      );

      const patients = pid
        ? prev.patients.map((p) => (p.id === pid ? { ...p, bedId: undefined } : p))
        : prev.patients;

      return { ...prev, beds, patients };
    });
    pushToast(`Bed ${bedId} released (${markCleaning ? 'marked Cleaning' : 'now Available'}).`, 'info');
  };

  const setBedStatus = (bedId: string, status: BedStatus) => {
    setState((prev) => ({
      ...prev,
      beds: prev.beds.map((b) =>
        b.id === bedId ? { ...b, status, patientId: status === 'Occupied' ? b.patientId : undefined } : b
      ),
    }));
    pushToast(`Bed ${bedId} status set to ${status}.`, 'info');
  };

  const addStaff = (input: Omit<StaffMember, 'id'>) => {
    setState((prev) => {
      const nextNum =
        prev.staff.reduce((max, s) => {
          const parsed = parseInt(s.id.replace('STF-', ''), 10);
          return Number.isNaN(parsed) ? max : Math.max(max, parsed);
        }, 0) + 1;
      const id = `STF-${String(nextNum).padStart(2, '0')}`;
      return {
        ...prev,
        staff: [{ ...input, id }, ...prev.staff],
      };
    });
    pushToast(`Added ${input.role.toLowerCase()} ${input.name}.`, 'success');
  };

  const updateStaff = (id: string, updates: Partial<StaffMember>) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    }));
    pushToast('Staff record updated.', 'success');
  };

  const setStaffStatus = (id: string, status: StaffStatus) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === id ? { ...s, status } : s)),
    }));
  };

  const deleteStaff = (id: string) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.filter((s) => s.id !== id),
    }));
    pushToast('Staff member removed.', 'info');
  };

  const runAgent = (agentId: AgentId) => {
    setRunningAgentId(agentId);
    window.setTimeout(() => {
      setState((prev) => {
        const { updatedResults, log, coordinatedAt } = runSingleHospitalAgent(
          agentId,
          {
            patients: prev.patients,
            beds: prev.beds,
            staff: prev.staff,
            dailyHistory: prev.dailyHistory,
          },
          prev.agentResults
        );
        return {
          ...prev,
          agentResults: updatedResults,
          agentLogs: [log, ...prev.agentLogs].slice(0, 40),
          lastCoordinatedAt: coordinatedAt ?? prev.lastCoordinatedAt,
        };
      });
      setRunningAgentId(null);
      pushToast('Agent execution complete and synced with coordinator.', 'success');
    }, 260);
  };

  const runAllAgents = () => {
    setRunningAgentId('all');
    window.setTimeout(() => {
      setState((prev) => {
        const { results, logs, coordinatedAt } = runAllHospitalAgents({
          patients: prev.patients,
          beds: prev.beds,
          staff: prev.staff,
          dailyHistory: prev.dailyHistory,
        });
        return {
          ...prev,
          agentResults: results,
          agentLogs: [...logs, ...prev.agentLogs].slice(0, 40),
          lastCoordinatedAt: coordinatedAt,
        };
      });
      setRunningAgentId(null);
      pushToast('All 6 AI agents executed and operations report updated.', 'success');
    }, 380);
  };

  const resetDemoData = () => {
    const fresh = resetHospitalState();
    setState(fresh);
    pushToast('Demo hospital dataset restored to defaults.', 'info');
  };

  const allAlerts = useMemo(() => {
    const combined = Object.values(state.agentResults).flatMap((r) => r.alerts);
    const rank = { critical: 0, warning: 1, normal: 2 };
    return combined.sort((a, b) => rank[a.severity] - rank[b.severity]);
  }, [state.agentResults]);

  const value: HospitalContextValue = {
    state,
    activePage,
    setActivePage,
    departmentFilter,
    setDepartmentFilter,
    toasts,
    dismissToast,
    allAlerts,
    runningAgentId,
    addPatient,
    updatePatient,
    deletePatient,
    dischargePatient,
    allocateBed,
    releaseBed,
    setBedStatus,
    addStaff,
    updateStaff,
    setStaffStatus,
    deleteStaff,
    runAgent,
    runAllAgents,
    resetDemoData,
  };

  return <HospitalContext.Provider value={value}>{children}</HospitalContext.Provider>;
}

export function useHospital(): HospitalContextValue {
  const ctx = useContext(HospitalContext);
  if (!ctx) {
    throw new Error('useHospital must be used within a HospitalProvider');
  }
  return ctx;
}
