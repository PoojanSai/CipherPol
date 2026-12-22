import { EventEmitter } from 'events';
import type {
  AgentExecutionRecord,
  AgentExecutionState,
  AgentId,
  AnalysisJobStatus,
  PipelineStageNumber,
  PipelineStageRecord,
  VerificationReport,
} from '../../src/types/verification.ts';

const MAX_JOBS = 120;
const jobs = new Map<string, AnalysisJobStatus>();
const emitter = new EventEmitter();
emitter.setMaxListeners(200);

export const STAGE_DEFINITIONS: Array<{
  stageNumber: PipelineStageNumber;
  title: string;
  description: string;
}> = [
  {
    stageNumber: 1,
    title: 'Image and Metadata Forensics',
    description: 'Input validation, URL retrieval, file signature checks, hashing, and EXIF/C2PA inspection.',
  },
  {
    stageNumber: 2,
    title: 'Visual and Textual Intelligence',
    description: 'Computer vision scene/OCR analysis and NLP factual claim & entity extraction.',
  },
  {
    stageNumber: 3,
    title: 'Evidence Retrieval and Investigation',
    description: 'Live web research, historical image reuse lookup, and geolocation verification.',
  },
  {
    stageNumber: 4,
    title: 'Multimodal Reasoning and Verdict Synthesis',
    description: 'Cross-agent consistency checks, guardrail-calibrated verdict synthesis, and report generation.',
  },
];

export const AGENT_DEFINITIONS: Array<{
  id: AgentId;
  order: number;
  name: string;
  stageNumber: PipelineStageNumber;
}> = [
  { id: 'input_extraction', order: 1, name: 'Input and Content Extraction Agent', stageNumber: 1 },
  { id: 'image_forensics', order: 2, name: 'Image Forensics Agent', stageNumber: 1 },
  { id: 'visual_intelligence', order: 3, name: 'Visual Intelligence Agent', stageNumber: 2 },
  { id: 'nlp_claim_extraction', order: 4, name: 'NLP and Claim Extraction Agent', stageNumber: 2 },
  { id: 'web_research', order: 5, name: 'Web Research Agent', stageNumber: 3 },
  { id: 'historical_image', order: 6, name: 'Historical Image Investigation Agent', stageNumber: 3 },
  { id: 'geolocation', order: 7, name: 'Geolocation Investigation Agent', stageNumber: 3 },
  { id: 'cross_verification', order: 8, name: 'Cross-Verification Agent', stageNumber: 4 },
  { id: 'verdict_reasoning', order: 9, name: 'Verdict and Reasoning Agent', stageNumber: 4 },
  { id: 'report_generation', order: 10, name: 'Report Generation Agent', stageNumber: 4 },
];

export function createInitialStages(): PipelineStageRecord[] {
  return STAGE_DEFINITIONS.map((def) => ({
    ...def,
    status: 'pending',
  }));
}

export function createInitialAgents(): AgentExecutionRecord[] {
  return AGENT_DEFINITIONS.map((def) => ({
    ...def,
    status: 'pending',
    message: 'Waiting for prior stage',
  }));
}

function deriveStageStatus(agentsInStage: AgentExecutionRecord[]): AgentExecutionState {
  if (agentsInStage.some((a) => a.status === 'processing')) return 'processing';
  if (agentsInStage.some((a) => a.status === 'failed')) return 'failed';
  if (agentsInStage.every((a) => a.status === 'skipped')) return 'skipped';
  if (agentsInStage.every((a) => a.status === 'completed' || a.status === 'skipped')) {
    return 'completed';
  }
  if (agentsInStage.some((a) => a.status === 'completed' || a.status === 'skipped')) {
    return 'processing';
  }
  return 'pending';
}

function recomputeStages(job: AnalysisJobStatus): void {
  const now = new Date().toISOString();
  let highestActive: PipelineStageNumber = 1;

  job.stages = job.stages.map((st) => {
    const stageAgents = job.agents.filter((a) => a.stageNumber === st.stageNumber);
    const nextStatus = deriveStageStatus(stageAgents);
    if (nextStatus === 'processing' || nextStatus === 'completed' || nextStatus === 'failed') {
      if (st.stageNumber >= highestActive) {
        highestActive = st.stageNumber;
      }
    }
    return {
      ...st,
      status: nextStatus,
      startedAt: st.startedAt ?? (nextStatus !== 'pending' ? now : undefined),
      completedAt:
        nextStatus === 'completed' || nextStatus === 'skipped' || nextStatus === 'failed'
          ? st.completedAt ?? now
          : undefined,
    };
  });

  job.activeStageNumber = highestActive;
}

function emitJobEvent(job: AnalysisJobStatus, eventType: 'update' | 'complete' | 'error'): void {
  emitter.emit(`job:${job.id}`, { eventType, job: structuredClone(job) });
}

export function createJob(id: string, stage = 'Initializing 10-agent verification pipeline'): AnalysisJobStatus {
  if (jobs.size >= MAX_JOBS) {
    const oldestKey = jobs.keys().next().value;
    if (oldestKey) jobs.delete(oldestKey);
  }
  const job: AnalysisJobStatus = {
    id,
    status: 'running',
    stage,
    activeStageNumber: 1,
    stages: createInitialStages(),
    agents: createInitialAgents(),
    createdAt: new Date().toISOString(),
  };
  jobs.set(id, job);
  emitJobEvent(job, 'update');
  return job;
}

export function setAgentStatus(
  jobId: string,
  agentId: AgentId,
  status: AgentExecutionState,
  message: string
): AnalysisJobStatus | undefined {
  const job = jobs.get(jobId);
  if (!job) return undefined;

  const now = new Date().toISOString();
  job.agents = job.agents.map((agent) => {
    if (agent.id !== agentId) return agent;
    const startedAt = agent.startedAt ?? (status !== 'pending' ? now : undefined);
    const isTerminal = status === 'completed' || status === 'failed' || status === 'skipped';
    const completedAt = isTerminal ? now : undefined;
    const durationMs =
      startedAt && completedAt
        ? Math.max(0, new Date(completedAt).getTime() - new Date(startedAt).getTime())
        : undefined;
    return {
      ...agent,
      status,
      message,
      startedAt,
      completedAt,
      durationMs,
    };
  });

  if (status === 'processing') {
    const activeAgent = job.agents.find((a) => a.id === agentId);
    if (activeAgent) {
      job.stage = `${activeAgent.name}: ${message}`;
    }
  }

  recomputeStages(job);
  jobs.set(jobId, job);
  emitJobEvent(job, 'update');
  return job;
}

export function updateJob(
  id: string,
  patch: Partial<Pick<AnalysisJobStatus, 'status' | 'stage' | 'error' | 'report' | 'completedAt'>>
): AnalysisJobStatus | undefined {
  const existing = jobs.get(id);
  if (!existing) return undefined;
  const updated: AnalysisJobStatus = { ...existing, ...patch };
  jobs.set(id, updated);
  emitJobEvent(updated, 'update');
  return updated;
}

export function getJob(id: string): AnalysisJobStatus | undefined {
  return jobs.get(id);
}

export function completeJob(id: string, report: VerificationReport): AnalysisJobStatus | undefined {
  const existing = jobs.get(id);
  if (!existing) return undefined;
  recomputeStages(existing);
  const updated: AnalysisJobStatus = {
    ...existing,
    status: 'completed',
    stage: 'Verification complete',
    completedAt: new Date().toISOString(),
    report,
  };
  jobs.set(id, updated);
  emitJobEvent(updated, 'complete');
  return updated;
}

export function failJob(id: string, error: string, failedAgentId?: AgentId): AnalysisJobStatus | undefined {
  const existing = jobs.get(id);
  if (!existing) return undefined;

  const now = new Date().toISOString();
  existing.agents = existing.agents.map((agent) => {
    if (failedAgentId && agent.id === failedAgentId) {
      return { ...agent, status: 'failed', message: error, completedAt: now };
    }
    if (agent.status === 'processing') {
      return { ...agent, status: 'failed', message: error, completedAt: now };
    }
    return agent;
  });

  recomputeStages(existing);
  const updated: AnalysisJobStatus = {
    ...existing,
    status: 'failed',
    stage: 'Verification failed',
    completedAt: now,
    error,
  };
  jobs.set(id, updated);
  emitJobEvent(updated, 'error');
  return updated;
}

export function subscribeToJob(
  id: string,
  listener: (payload: { eventType: 'update' | 'complete' | 'error'; job: AnalysisJobStatus }) => void
): () => void {
  const channel = `job:${id}`;
  emitter.on(channel, listener);
  return () => {
    emitter.off(channel, listener);
  };
}
