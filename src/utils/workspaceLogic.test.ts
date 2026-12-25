import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysToKey,
  addSubtask,
  computeCategoryBreakdown,
  computeStreakDays,
  computeTodayStats,
  computeWeeklyMomentum,
  extractActionLines,
  filterAndSortNotes,
  filterTasks,
  formatDueDateLabel,
  formatMinutesHuman,
  formatTimer,
  getTodayQueue,
  moveTaskStatus,
  removeSubtask,
  sortTasks,
  toggleSubtask,
  toggleTaskComplete,
  validateNoteInput,
  validateTaskInput,
  validateVisualPrompt,
} from './workspaceLogic';
import type { FocusSession, NoteItem, Task } from '../types';

const TODAY = '2026-12-25';

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: 't-1',
    title: 'Sample task',
    notes: '',
    status: 'todo',
    priority: 'medium',
    category: 'strategy',
    estimateMinutes: 30,
    dueDate: TODAY,
    subtasks: [],
    createdAt: '2026-12-24T10:00:00.000Z',
    ...overrides,
  };
}

test('formatTimer pads minutes and seconds accurately', () => {
  assert.equal(formatTimer(0), '00:00');
  assert.equal(formatTimer(65), '01:05');
  assert.equal(formatTimer(1500), '25:00');
  assert.equal(formatTimer(-10), '00:00');
});

test('formatMinutesHuman formats short and hour durations', () => {
  assert.equal(formatMinutesHuman(25), '25m');
  assert.equal(formatMinutesHuman(60), '1h');
  assert.equal(formatMinutesHuman(95), '1h 35m');
});

test('filterTasks filters by search, category, priority, and status', () => {
  const tasks = [
    makeTask({ id: '1', title: 'Write launch email', category: 'writing', priority: 'high' }),
    makeTask({ id: '2', title: 'Tune hero spacing', category: 'design', priority: 'low', status: 'done' }),
    makeTask({ id: '3', title: 'Ship API cache', category: 'build', priority: 'high', notes: 'redis ttl' }),
  ];

  assert.equal(filterTasks(tasks, { category: 'design' }).length, 1);
  assert.equal(filterTasks(tasks, { priority: 'high', status: 'todo' }).length, 2);
  assert.equal(filterTasks(tasks, { search: 'redis' })[0]?.id, '3');
  assert.equal(filterTasks(tasks, { search: 'launch' })[0]?.id, '1');
});

test('sortTasks puts open tasks before done and ranks priority descending', () => {
  const tasks = [
    makeTask({ id: 'done-high', status: 'done', priority: 'high' }),
    makeTask({ id: 'low', status: 'todo', priority: 'low' }),
    makeTask({ id: 'high', status: 'todo', priority: 'high' }),
  ];
  const sorted = sortTasks(tasks, 'priority');
  assert.deepEqual(
    sorted.map((t) => t.id),
    ['high', 'low', 'done-high']
  );
});

test('getTodayQueue respects focus, high, and done segmented filters and omits past done tasks from all', () => {
  const tasks = [
    makeTask({ id: 'a', priority: 'high', status: 'todo', dueDate: addDaysToKey(TODAY, 3) }),
    makeTask({ id: 'b', priority: 'low', status: 'in_progress', dueDate: addDaysToKey(TODAY, 5) }),
    makeTask({ id: 'c', priority: 'low', status: 'done', completedAt: `${TODAY}T08:00:00.000Z` }),
    makeTask({ id: 'old-done', priority: 'medium', status: 'done', dueDate: addDaysToKey(TODAY, -4), completedAt: `${addDaysToKey(TODAY, -4)}T08:00:00.000Z` }),
  ];
  assert.deepEqual(
    getTodayQueue(tasks, TODAY, 'high').map((t) => t.id),
    ['a']
  );
  assert.deepEqual(
    getTodayQueue(tasks, TODAY, 'focus').map((t) => t.id),
    ['b']
  );
  assert.deepEqual(
    getTodayQueue(tasks, TODAY, 'done').map((t) => t.id),
    ['old-done', 'c']
  );
  assert.equal(getTodayQueue(tasks, TODAY, 'all').length, 3);
  assert.equal(formatDueDateLabel(addDaysToKey(TODAY, -4), TODAY, false), 'Overdue');
  assert.notEqual(formatDueDateLabel(addDaysToKey(TODAY, -4), TODAY, true), 'Overdue');
});

test('moveTaskStatus and toggleTaskComplete manage completedAt properly', () => {
  const now = `${TODAY}T11:00:00.000Z`;
  let list = [makeTask({ id: 't1', status: 'todo' })];
  list = moveTaskStatus(list, 't1', 'done', now);
  assert.equal(list[0].status, 'done');
  assert.equal(list[0].completedAt, now);

  list = toggleTaskComplete(list, 't1', now);
  assert.equal(list[0].status, 'todo');
  assert.equal(list[0].completedAt, undefined);
});

test('subtask helpers add, toggle, and remove subtasks', () => {
  let list = [makeTask({ id: 't1', subtasks: [] })];
  list = addSubtask(list, 't1', 'Draft headline', 'st1');
  assert.equal(list[0].subtasks.length, 1);
  assert.equal(list[0].subtasks[0].done, false);

  list = toggleSubtask(list, 't1', 'st1');
  assert.equal(list[0].subtasks[0].done, true);

  list = removeSubtask(list, 't1', 'st1');
  assert.equal(list[0].subtasks.length, 0);
});

test('computeStreakDays, computeTodayStats, and computeWeeklyMomentum aggregate accurately', () => {
  const tasks: Task[] = [
    makeTask({ id: '1', status: 'done', category: 'design', completedAt: `${TODAY}T09:00:00.000Z` }),
    makeTask({ id: '2', status: 'todo', priority: 'high', category: 'build' }),
  ];
  const sessions: FocusSession[] = [
    { id: 's1', taskId: '1', minutes: 45, completedAt: `${TODAY}T09:30:00.000Z`, dateKey: TODAY },
    { id: 's2', taskId: '1', minutes: 25, completedAt: `${addDaysToKey(TODAY, -1)}T15:00:00.000Z`, dateKey: addDaysToKey(TODAY, -1) },
    { id: 's3', taskId: '2', minutes: 30, completedAt: `${addDaysToKey(TODAY, -2)}T12:00:00.000Z`, dateKey: addDaysToKey(TODAY, -2) },
  ];

  assert.equal(computeStreakDays(tasks, sessions, TODAY), 3);

  const stats = computeTodayStats(tasks, sessions, TODAY, 90);
  assert.equal(stats.completedToday, 1);
  assert.equal(stats.openCount, 1);
  assert.equal(stats.highPriorityOpen, 1);
  assert.equal(stats.focusMinutesToday, 45);
  assert.equal(stats.focusGoalPercent, 50);

  const weekly = computeWeeklyMomentum(tasks, sessions, TODAY);
  assert.equal(weekly.length, 7);
  assert.equal(weekly[6].dateKey, TODAY);
  assert.equal(weekly[6].focusMinutes, 45);
  assert.equal(weekly[6].completedTasks, 1);

  const breakdown = computeCategoryBreakdown(tasks, sessions);
  const design = breakdown.find((b) => b.category === 'design');
  assert.equal(design?.focusMinutes, 70);
  assert.equal(design?.doneCount, 1);
});

test('validators and extractActionLines handle edge cases cleanly', () => {
  assert.ok(validateTaskInput({ title: '  ', estimateMinutes: 30, dueDate: TODAY }));
  assert.ok(validateTaskInput({ title: 'Valid', estimateMinutes: 2, dueDate: TODAY }));
  assert.equal(validateTaskInput({ title: 'Valid', estimateMinutes: 30, dueDate: TODAY }), null);

  assert.ok(validateNoteInput(''));
  assert.equal(validateNoteInput('Launch brief'), null);

  assert.ok(validateVisualPrompt('hi'));
  assert.equal(validateVisualPrompt('Bright geometric paper blocks on white desk'), null);

  const extracted = extractActionLines('- Ship landing copy\n* [ ] Record demo GIF\nRegular paragraph\n1. Send beta invites');
  assert.deepEqual(extracted, ['Ship landing copy', 'Record demo GIF', 'Send beta invites']);
});

test('filterAndSortNotes places pinned notes first', () => {
  const notes: NoteItem[] = [
    { id: 'n1', title: 'Old Pinned', content: 'abc', category: 'strategy', pinned: true, updatedAt: '2026-12-20T00:00:00.000Z' },
    { id: 'n2', title: 'New Regular', content: 'xyz', category: 'strategy', pinned: false, updatedAt: '2026-12-25T00:00:00.000Z' },
  ];
  const ordered = filterAndSortNotes(notes, '', 'all');
  assert.deepEqual(
    ordered.map((n) => n.id),
    ['n1', 'n2']
  );
});
