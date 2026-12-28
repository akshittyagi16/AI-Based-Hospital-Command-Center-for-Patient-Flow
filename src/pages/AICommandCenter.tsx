import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  BedDouble,
  Bot,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Layers,
  Play,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useHospital } from '../context/HospitalContext';
import { AGENT_ORDER } from '../agents/aiAgents';
import { AgentId, AgentSeverity } from '../types/hospital';
import { severityColorClass, severityLabel } from '../components/StatusText';

const AGENT_ICONS: Record<AgentId, typeof Activity> = {
  'patient-flow': Activity,
  'bed-capacity': BedDouble,
  'staff-availability': UserCheck,
  'demand-forecasting': TrendingUp,
  'resource-optimization': Layers,
  'operations-coordination': Bot,
};

export function AICommandCenter() {
  const { state, allAlerts, runAgent, runAllAgents, runningAgentId } = useHospital();
  const [expandedTrace, setExpandedTrace] = useState<Partial<Record<AgentId, boolean>>>({});
  const [alertFilter, setAlertFilter] = useState<'all' | AgentSeverity>('all');
  const [copiedReport, setCopiedReport] = useState(false);

  const toggleTrace = (id: AgentId) => {
    setExpandedTrace((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const coordinator = state.agentResults['operations-coordination'];
  const forecastData = state.agentResults['demand-forecasting'].forecastData ?? [];

  const filteredAlerts = allAlerts.filter(
    (a) => alertFilter === 'all' || a.severity === alertFilter
  );

  const handleCopyReport = async () => {
    if (!coordinator.reportText) return;
    try {
      await navigator.clipboard.writeText(coordinator.reportText);
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const handleDownloadReport = () => {
    if (!coordinator.reportText) return;
    const blob = new Blob([coordinator.reportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `medicommand-operations-report-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const specializedIds = AGENT_ORDER.filter((id) => id !== 'operations-coordination');

  return (
    <div className="space-y-6">
      {/* Central Orchestrator Overview Banner */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#0E2240]">
              Multi-Agent Coordination Hub
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              Six independent rule-based and statistical AI agents analyze live hospital data stored in your browser. Outputs flow into the central Operations Coordinator to produce unified alerts and recommendations.
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span>
                Overall Status:{' '}
                <span className={severityColorClass(coordinator.status)}>
                  {severityLabel(coordinator.status)}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{allAlerts.length} active alert(s)</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Last coordinated {state.lastCoordinatedAt}</span>
            </div>
          </div>
          <button
            onClick={runAllAgents}
            disabled={runningAgentId !== null}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Play className="h-4 w-4 fill-current" />
            {runningAgentId === 'all' ? 'Coordinating All 6 Agents...' : 'Run All Agents'}
          </button>
        </div>

        {/* Visual Orchestration Data Flow */}
        <div className="mt-6 border-t border-slate-100 pt-5">
          <p className="mb-3 text-xs font-medium text-slate-500">
            Central Orchestrator Pipeline (click any agent to run)
          </p>
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
            <div className="grid flex-1 grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {specializedIds.map((id) => {
                const agent = state.agentResults[id];
                return (
                  <button
                    key={id}
                    onClick={() => runAgent(id)}
                    disabled={runningAgentId !== null}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40 disabled:opacity-60"
                  >
                    <div className="truncate text-xs font-semibold text-[#0E2240]">
                      {agent.shortName}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px]">
                      <span className={severityColorClass(agent.status)}>
                        {severityLabel(agent.status)}
                      </span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {agent.alerts.length} alerts
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="hidden xl:flex shrink-0 items-center text-slate-400">
              <ArrowRight className="h-5 w-5" />
            </div>

            <button
              onClick={() => runAgent('operations-coordination')}
              disabled={runningAgentId !== null}
              className="rounded-lg border border-[#16335B] bg-[#0E2240] px-4 py-2.5 text-left text-white transition-colors hover:bg-[#16335B] disabled:opacity-60 xl:w-56 shrink-0"
            >
              <div className="text-xs font-semibold text-blue-200">
                Central Orchestrator
              </div>
              <div className="mt-0.5 flex items-center justify-between text-xs">
                <span className="font-medium">Operations Report</span>
                <span className="font-mono text-blue-200 tabular-nums">5/5 synced</span>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Six Independent AI Agent Cards */}
      <section aria-label="Hospital AI Agents" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {AGENT_ORDER.map((id, index) => {
          const agent = state.agentResults[id];
          const Icon = AGENT_ICONS[id];
          const isRunning = runningAgentId === id || runningAgentId === 'all';
          const isExpanded = Boolean(expandedTrace[id]);

          return (
            <article
              key={id}
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8]">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-semibold text-[#0E2240]">
                      0{index + 1}. {agent.name}
                    </h3>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className={severityColorClass(agent.status)}>
                        {severityLabel(agent.status)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">Last run {agent.lastRun}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => runAgent(id)}
                  disabled={runningAgentId !== null}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0E2240] transition-colors hover:border-blue-300 hover:bg-blue-50 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Play className="h-3 w-3 fill-current" />
                  {isRunning ? 'Running...' : 'Run Agent'}
                </button>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600">{agent.description}</p>
              <p className="mt-1 text-xs text-slate-400">{agent.methodNote}</p>

              {/* Key Metrics Row (clean dividers, no nested box soup) */}
              <dl className="mt-4 grid grid-cols-3 gap-3 border-y border-slate-100 py-3">
                {agent.metrics.map((metric) => (
                  <div key={metric.label} className="min-w-0">
                    <dt className="text-[11px] text-slate-500 truncate">{metric.label}</dt>
                    <dd className="mt-0.5 font-mono text-sm font-semibold text-[#0E2240] tabular-nums truncate">
                      {metric.value}
                    </dd>
                  </div>
                ))}
              </dl>

              {/* Summary & Recommendations */}
              <div className="mt-4 flex-1">
                <p className="text-xs font-semibold text-slate-700">Assessment</p>
                <p className="mt-1 text-sm text-slate-700 leading-relaxed">{agent.summary}</p>

                <p className="mt-3 text-xs font-semibold text-slate-700">Recommendations</p>
                <ul className="mt-1.5 space-y-1.5">
                  {agent.recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-slate-600">
                      <span className="mt-0.5 text-blue-600 font-semibold">—</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Expandable Rule-Based Reasoning Trace */}
              <div className="mt-4 border-t border-slate-100 pt-3">
                <button
                  onClick={() => toggleTrace(id)}
                  className="flex w-full items-center justify-between text-xs font-medium text-slate-500 hover:text-[#0E2240]"
                >
                  <span>Rule-based logic trace ({agent.reasoningSteps.length} steps)</span>
                  {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
                {isExpanded && (
                  <ol className="mt-2.5 space-y-1.5 pl-4 text-xs text-slate-600 list-decimal">
                    {agent.reasoningSteps.map((step, i) => (
                      <li key={i} className="leading-relaxed">{step}</li>
                    ))}
                  </ol>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {/* Operations Report & Forecast Chart */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Summarized Hospital Operations Report */}
        <section className="xl:col-span-7 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0E2240]">
                Hospital Operations Report
              </h2>
              <p className="text-xs text-slate-500">
                Generated automatically by Operations Coordination Agent
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyReport}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedReport ? 'Copied' : 'Copy'}
              </button>
              <button
                onClick={handleDownloadReport}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E2240] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#16335B] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Export Report
              </button>
            </div>
          </div>

          <pre className="overflow-x-auto rounded-lg bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
            {coordinator.reportText}
          </pre>
        </section>

        {/* Demand Forecast Visualization */}
        <section className="xl:col-span-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[#0E2240]">
              7-Day Demand Forecast Chart
            </h2>
            <p className="text-xs text-slate-500">
              Statistical output from Demand Forecasting Agent
            </p>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={forecastData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} interval={2} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#CBD5E1', borderRadius: '8px', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="upperBound" name="Upper Range" stroke="none" fill="#DBEAFE" fillOpacity={0.7} />
                <Line type="monotone" dataKey="historical" name="Historical" stroke="#0E2240" strokeWidth={2} dot={{ r: 2 }} />
                <Line type="monotone" dataKey="forecast" name="Forecast" stroke="#2563EB" strokeWidth={2.5} strokeDasharray="4 4" dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Alert Notifications & Execution History */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Alert Notifications */}
        <section className="xl:col-span-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#0E2240]">
              Alert Notifications ({filteredAlerts.length})
            </h2>
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(['all', 'critical', 'warning'] as const).map((level) => (
                <button
                  key={level}
                  onClick={() => setAlertFilter(level)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize ${
                    alertFilter === level ? 'bg-white text-[#0E2240] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          {filteredAlerts.length === 0 ? (
            <p className="py-6 text-sm text-slate-500">No alerts match this severity level.</p>
          ) : (
            <ul className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto pr-1">
              {filteredAlerts.map((alert) => (
                <li key={alert.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className={severityColorClass(alert.severity)}>
                      {severityLabel(alert.severity)}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-slate-500">{alert.department}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-mono text-slate-400">{alert.timestamp}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-slate-900">{alert.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{alert.message}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Agent Activity History Log */}
        <section className="xl:col-span-7 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2 className="font-display text-base font-semibold text-[#0E2240]">
              Agent Activity History
            </h2>
            <p className="text-xs text-slate-500">Most recent {state.agentLogs.length} executions</p>
          </div>
          <div className="max-h-[360px] overflow-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead className="sticky top-0 bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Time</th>
                  <th className="px-4 py-2.5 font-semibold">Agent</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Alerts</th>
                  <th className="px-4 py-2.5 font-semibold">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.agentLogs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono text-slate-500 whitespace-nowrap tabular-nums">
                      {entry.timestamp}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-900 whitespace-nowrap">
                      {entry.agentName.replace(' Agent', '')}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className={severityColorClass(entry.status)}>
                        {severityLabel(entry.status)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {entry.alertCount}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 max-w-[260px] truncate" title={entry.summary}>
                      {entry.summary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
