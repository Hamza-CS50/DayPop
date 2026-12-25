import type {
  AspectRatio,
  TaskPriority,
  WorkspaceCategory,
  WriteAssistAction,
} from '../types';

export interface ParsedTaskResponse {
  title: string;
  priority: TaskPriority;
  category: WorkspaceCategory;
  estimateMinutes: number;
  dueDate: string;
  notes: string;
}

export interface WeeklyDigestResponse {
  headline: string;
  summary: string;
  suggestions: string[];
}

export interface VisualBriefResponse {
  title: string;
  mood: string;
  compositionTip: string;
  palette: string[];
  photoPrompt: string;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const message =
      payload && typeof payload === 'object' && 'error' in payload && typeof (payload as { error: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : 'Could not reach the AI assistant right now. Please try again.';
    throw new Error(message);
  }
  return payload as T;
}

export async function parseBrainDumpTasks(
  text: string,
  todayKey: string
): Promise<ParsedTaskResponse[]> {
  const data = await postJson<{ tasks: ParsedTaskResponse[] }>('/api/ai/parse-tasks', {
    text,
    todayKey,
  });
  return data.tasks ?? [];
}

export async function suggestSubtasks(params: {
  title: string;
  notes: string;
  category: WorkspaceCategory;
}): Promise<string[]> {
  const data = await postJson<{ steps: string[] }>('/api/ai/subtasks', params);
  return data.steps ?? [];
}

export async function runWriteAssist(params: {
  action: WriteAssistAction;
  title: string;
  content: string;
}): Promise<string> {
  const data = await postJson<{ result: string }>('/api/ai/write-assist', params);
  return data.result;
}

export async function generateWeeklyDigest(
  statsSummary: Record<string, unknown>
): Promise<WeeklyDigestResponse> {
  return postJson<WeeklyDigestResponse>('/api/ai/weekly-digest', { statsSummary });
}

export async function generateVisualBrief(params: {
  idea: string;
  category: WorkspaceCategory;
  aspectRatio: AspectRatio;
}): Promise<VisualBriefResponse> {
  return postJson<VisualBriefResponse>('/api/ai/visual-brief', params);
}
