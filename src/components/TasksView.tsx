import React, { useMemo, useState } from 'react';
import { TaskCategory, TodoTask } from '../types';
import {
  Check,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Plus,
  Smartphone,
  User,
  X,
} from 'lucide-react';

export interface TasksViewProps {
  tasks: TodoTask[];
  onToggleTask: (taskId: string) => void;
  onAddTask: (task: Omit<TodoTask, 'id'>) => void;
  onAssignTask: (taskId: string, assignee: TodoTask['assignee']) => void;
}

type TaskFilterTab =
  | 'all-open'
  | 'sms-inbound'
  | 'message-inbound'
  | 'call'
  | 'email'
  | 'completed';

const JOB_OPTIONS = [
  'Licensed HVAC Service Tech (S-2 / D-2)',
  'Licensed Journeyman Plumber (P-2)',
  'HVAC & Hydronics Helper / Apprentice',
];

const PRIORITY_ORDER: Record<TodoTask['priority'], number> = {
  Urgent: 0,
  Today: 1,
  'This Week': 2,
};

const CATEGORY_META: Record<
  TaskCategory,
  {
    label: string;
    shortLabel: string;
    pillClass: string;
    defaultChannelLabel: string;
  }
> = {
  'sms-inbound': {
    label: 'Who Texted You (SMS)',
    shortLabel: 'Texted Matt',
    pillClass: 'border-red-200 bg-[#FEF2F2] text-[#DC1B16]',
    defaultChannelLabel: 'Texted Matt (SMS)',
  },
  'message-inbound': {
    label: 'Who Messaged You (FB/Reddit/Indeed)',
    shortLabel: 'Messaged Matt',
    pillClass: 'border-blue-200 bg-[#EFF6FF] text-[#0E6BB5]',
    defaultChannelLabel: 'Messaged on Group / Board',
  },
  call: {
    label: 'Calls to Make',
    shortLabel: 'Call Back',
    pillClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    defaultChannelLabel: 'Outbound Call',
  },
  email: {
    label: 'Emails to Send',
    shortLabel: 'Email',
    pillClass: 'border-gray-200 bg-gray-100 text-gray-700',
    defaultChannelLabel: 'Email Follow-Up',
  },
};

export function TasksView({
  tasks,
  onToggleTask,
  onAddTask,
  onAssignTask,
}: TasksViewProps) {
  const [activeFilter, setActiveFilter] = useState<TaskFilterTab>('all-open');
  const [assigneeFilter, setAssigneeFilter] = useState<'all' | TodoTask['assignee']>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [actionToast, setActionToast] = useState<string | null>(null);

  // New task form state
  const [newCategory, setNewCategory] = useState<TaskCategory>('call');
  const [newTitle, setNewTitle] = useState('');
  const [newCandidateName, setNewCandidateName] = useState('');
  const [newCandidateTown, setNewCandidateTown] = useState('Trumbull, CT');
  const [newJobTitle, setNewJobTitle] = useState(JOB_OPTIONS[0]);
  const [newContactInfo, setNewContactInfo] = useState('');
  const [newContextNote, setNewContextNote] = useState('');
  const [newPriority, setNewPriority] = useState<TodoTask['priority']>('Today');
  const [newDueLabel, setNewDueLabel] = useState('Today · 5:00 PM');
  const [newAssignee, setNewAssignee] = useState<TodoTask['assignee']>('Matt Villegas');

  const triggerToast = (msg: string) => {
    setActionToast(msg);
    window.setTimeout(() => {
      setActionToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const counts = useMemo(() => {
    const openTasks = tasks.filter((t) => !t.completed);
    return {
      allOpen: openTasks.length,
      sms: openTasks.filter((t) => t.category === 'sms-inbound').length,
      smsUrgent: openTasks.filter(
        (t) => t.category === 'sms-inbound' && t.priority === 'Urgent'
      ).length,
      message: openTasks.filter((t) => t.category === 'message-inbound').length,
      call: openTasks.filter((t) => t.category === 'call').length,
      callUrgent: openTasks.filter((t) => t.category === 'call' && t.priority === 'Urgent')
        .length,
      email: openTasks.filter((t) => t.category === 'email').length,
      completed: tasks.filter((t) => t.completed).length,
    };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks
      .filter((task) => {
        if (assigneeFilter !== 'all' && task.assignee !== assigneeFilter) {
          return false;
        }
        if (activeFilter === 'completed') {
          return task.completed;
        }
        if (task.completed) {
          return false;
        }
        if (activeFilter === 'all-open') {
          return true;
        }
        return task.category === activeFilter;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
      });
  }, [tasks, activeFilter, assigneeFilter]);

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCandidateName.trim() && !newTitle.trim()) return;

    const candidate = newCandidateName.trim() || 'Local Candidate';
    const generatedTitle =
      newTitle.trim() ||
      `${
        newCategory === 'call'
          ? 'Call'
          : newCategory === 'sms-inbound'
            ? 'Text'
            : newCategory === 'email'
              ? 'Email'
              : 'Reply to'
      } ${candidate} regarding ${newJobTitle}`;

    onAddTask({
      title: generatedTitle,
      category: newCategory,
      channelLabel: CATEGORY_META[newCategory].defaultChannelLabel,
      candidateName: candidate,
      candidateTown: newCandidateTown.trim() || 'Fairfield County, CT',
      matchScore: 92,
      jobTitle: newJobTitle,
      contactInfo:
        newContactInfo.trim() ||
        (newCategory === 'email' ? 'candidate@email.com' : '(203) 555-0199'),
      contextNote:
        newContextNote.trim() ||
        `Follow-up scheduled by ${newAssignee} for MVP Plumbing & Heating (383 Unity Rd).`,
      receivedAgo: 'Just now',
      dueLabel: newDueLabel.trim() || 'Today',
      priority: newPriority,
      assignee: newAssignee,
      completed: false,
    });

    setNewTitle('');
    setNewCandidateName('');
    setNewContactInfo('');
    setNewContextNote('');
    setShowAddForm(false);
    setActiveFilter('all-open');
    triggerToast(`Added follow-up task for ${candidate} (${newAssignee})`);
  };

  return (
    <div className="space-y-6">
      {/* Live Feedback Toast */}
      {actionToast && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 shadow-subtle">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>{actionToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionToast(null)}
            className="text-emerald-700 hover:text-emerald-900"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 4-Card Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() =>
            setActiveFilter(activeFilter === 'sms-inbound' ? 'all-open' : 'sms-inbound')
          }
          className={`rounded-xl border bg-white p-4 text-left shadow-subtle transition-colors ${
            activeFilter === 'sms-inbound'
              ? 'border-[#DC1B16] ring-1 ring-[#DC1B16]/20'
              : 'border-gray-200 hover:border-gray-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">
              Who Texted You (SMS)
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-red-200 bg-[#FEF2F2] text-[#DC1B16]">
              <Smartphone className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-semibold tracking-tight text-gray-900">
              {counts.sms}
            </span>
            {counts.smsUrgent > 0 && (
              <span className="rounded-full bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#DC1B16]">
                {counts.smsUrgent} urgent
              </span>
            )}
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Direct texts to Matt’s line awaiting response
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setActiveFilter(
              activeFilter === 'message-inbound' ? 'all-open' : 'message-inbound'
            )
          }
          className={`rounded-xl border bg-white p-4 text-left shadow-subtle transition-colors ${
            activeFilter === 'message-inbound'
              ? 'border-[#0E6BB5] ring-1 ring-[#0E6BB5]/20'
              : 'border-gray-200 hover:border-gray-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">
              Who Messaged You (FB/Reddit)
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-blue-200 bg-[#EFF6FF] text-[#0E6BB5]">
              <MessageSquare className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-semibold tracking-tight text-gray-900">
              {counts.message}
            </span>
            <span className="text-xs font-medium text-[#0E6BB5]">FB · Reddit · Indeed</span>
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Inbound group DMs &amp; referral tags to answer
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveFilter(activeFilter === 'call' ? 'all-open' : 'call')}
          className={`rounded-xl border bg-white p-4 text-left shadow-subtle transition-colors ${
            activeFilter === 'call'
              ? 'border-emerald-600 ring-1 ring-emerald-600/20'
              : 'border-gray-200 hover:border-gray-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">Calls to Make</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700">
              <Phone className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-semibold tracking-tight text-gray-900">
              {counts.call}
            </span>
            {counts.callUrgent > 0 && (
              <span className="rounded-full bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#DC1B16]">
                {counts.callUrgent} today
              </span>
            )}
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Scheduled 10-min phone screens &amp; callbacks
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveFilter(activeFilter === 'email' ? 'all-open' : 'email')}
          className={`rounded-xl border bg-white p-4 text-left shadow-subtle transition-colors ${
            activeFilter === 'email'
              ? 'border-gray-900 ring-1 ring-gray-900/15'
              : 'border-gray-200 hover:border-gray-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">Emails to Send</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-gray-700">
              <Mail className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-semibold tracking-tight text-gray-900">
              {counts.email}
            </span>
            <span className="text-xs font-medium text-gray-500">Invites &amp; offers</span>
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Confidential pay sheets &amp; Unity Rd invites
          </p>
        </button>
      </div>

      {/* Filter Tabs + Team Selector + New Follow-Up Task Button */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-3.5 shadow-subtle lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all-open', label: 'All Open', count: counts.allOpen },
              { id: 'sms-inbound', label: 'Texted Matt (SMS)', count: counts.sms },
              { id: 'message-inbound', label: 'Messaged Matt', count: counts.message },
              { id: 'call', label: 'Calls to Make', count: counts.call },
              { id: 'email', label: 'Emails', count: counts.email },
              { id: 'completed', label: 'Completed', count: counts.completed },
            ] as { id: TaskFilterTab; label: string; count: number }[]
          ).map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-gray-900 bg-gray-900 text-white'
                    : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                {tab.label}
                <span
                  className={`rounded px-1.5 py-0.5 text-[11px] tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-[#F9FAFB] px-2.5 py-1.5 text-xs text-gray-600">
            <User className="h-3.5 w-3.5 text-gray-400" />
            <select
              aria-label="Filter by assignee"
              value={assigneeFilter}
              onChange={(e) =>
                setAssigneeFilter(e.target.value as 'all' | TodoTask['assignee'])
              }
              className="bg-transparent text-xs font-medium text-gray-800 focus:outline-none"
            >
              <option value="all">All Owners</option>
              <option value="Matt Villegas">Matt Villegas</option>
              <option value="Sarah (Office)">Sarah (Office)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E6BB5] px-3.5 py-2 text-xs font-semibold text-white shadow-subtle transition-colors hover:bg-[#09528D]"
          >
            {showAddForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showAddForm ? 'Close Form' : 'New Follow-Up Task'}
          </button>
        </div>
      </div>

      {/* Toggleable Crisp Inline "+ New Follow-Up Task" Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateTask}
          className="rounded-xl border border-[#0E6BB5]/30 bg-white p-5 shadow-card"
        >
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-gray-900">
                Create New Follow-Up Task
              </h3>
              <p className="text-xs text-gray-500">
                Log a call back, SMS reply, or email and assign to Matt or the Trumbull office.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Channel Segmented Selector */}
          <div className="mt-4">
            <label className="block text-xs font-medium text-gray-700">
              Follow-Up Channel
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  { id: 'call', label: 'Call to Make', icon: Phone },
                  { id: 'sms-inbound', label: 'SMS / Text', icon: Smartphone },
                  { id: 'message-inbound', label: 'FB / Reddit DM', icon: MessageCircle },
                  { id: 'email', label: 'Email Follow-Up', icon: Mail },
                ] as { id: TaskCategory; label: string; icon: React.ElementType }[]
              ).map((opt) => {
                const Icon = opt.icon;
                const active = newCategory === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setNewCategory(opt.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#0E6BB5] bg-[#EFF6FF] text-[#0E6BB5]'
                        : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2 lg:col-span-2">
              <label className="block text-xs font-medium text-gray-700">
                Task / Action Summary
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Call Brian Sullivan back about CT S-2 van walkthrough"
                className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#0E6BB5] focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700">
                Candidate Name *
              </label>
              <input
                type="text"
                required
                value={newCandidateName}
                onChange={(e) => setNewCandidateName(e.target.value)}
                placeholder="e.g. Brian Sullivan"
                className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#0E6BB5] focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700">Job Title</label>
              <select
                value={newJobTitle}
                onChange={(e) => setNewJobTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 focus:border-[#0E6BB5] focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/15"
              >
                {JOB_OPTIONS.map((job) => (
                  <option key={job} value={job}>
                    {job}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700">
                Phone or Email
              </label>
              <input
                type="text"
                value={newContactInfo}
                onChange={(e) => setNewContactInfo(e.target.value)}
                placeholder="(203) 555-0144 or email"
                className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#0E6BB5] focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700">
                Candidate Town
              </label>
              <input
                type="text"
                value={newCandidateTown}
                onChange={(e) => setNewCandidateTown(e.target.value)}
                placeholder="Shelton, CT (11 min)"
                className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#0E6BB5] focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700">Priority</label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TodoTask['priority'])}
                className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 focus:border-[#0E6BB5] focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/15"
              >
                <option value="Urgent">Urgent</option>
                <option value="Today">Today</option>
                <option value="This Week">This Week</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700">Due Time</label>
              <input
                type="text"
                value={newDueLabel}
                onChange={(e) => setNewDueLabel(e.target.value)}
                placeholder="Today · 5:30 PM"
                className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#0E6BB5] focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700">Assignee</label>
              <select
                value={newAssignee}
                onChange={(e) => setNewAssignee(e.target.value as TodoTask['assignee'])}
                className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 focus:border-[#0E6BB5] focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/15"
              >
                <option value="Matt Villegas">Matt Villegas</option>
                <option value="Sarah (Office)">Sarah (Office)</option>
              </select>
            </div>
          </div>

          <div className="mt-3.5">
            <label className="block text-xs font-medium text-gray-700">
              Context Note (Optional)
            </label>
            <input
              type="text"
              value={newContextNote}
              onChange={(e) => setNewContextNote(e.target.value)}
              placeholder="e.g. Leaving regional PE shop, has CT S-2 active, wants 7:30 AM coffee at 383 Unity Rd"
              className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#0E6BB5] focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/15"
            />
          </div>

          <div className="mt-4 flex items-center justify-end gap-2 border-t border-gray-100 pt-3.5">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E6BB5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09528D]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add to Queue
            </button>
          </div>
        </form>
      )}

      {/* Checklist Rows */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-subtle">
        <div className="flex items-center justify-between border-b border-gray-200 bg-[#F9FAFB] px-5 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-900">
            <span>
              {activeFilter === 'completed'
                ? 'Completed Follow-Ups'
                : 'Active Follow-Up Queue'}
            </span>
            <span className="rounded-full bg-gray-200/80 px-2 py-0.5 text-[11px] font-semibold text-gray-700 tabular-nums">
              {filteredTasks.length}
            </span>
          </div>
          <span className="text-[11px] text-gray-500">
            Sorted by Priority · Urgent first
          </span>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="p-10 text-center">
            <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-500" />
            <p className="mt-2 text-sm font-semibold text-gray-900">
              {activeFilter === 'completed'
                ? 'No completed tasks yet'
                : 'Queue is clear for this filter'}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {activeFilter === 'completed'
                ? 'Check off tasks as you finish calls and texts between routes.'
                : 'All caught up! Switch tabs or add a new follow-up task above.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredTasks.map((task) => {
              const catMeta = CATEGORY_META[task.category];
              const isPhone = /\(\d{3}\)|\d{3}-\d{4}/.test(task.contactInfo);
              const isEmail = task.contactInfo.includes('@');

              return (
                <div
                  key={task.id}
                  className={`flex flex-col gap-4 px-5 py-4 transition-colors lg:flex-row lg:items-center lg:justify-between ${
                    task.completed ? 'bg-gray-50/70' : 'hover:bg-[#F9FAFB]'
                  }`}
                >
                  {/* Left: Checkbox + Core Details */}
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      aria-label={
                        task.completed ? 'Mark task incomplete' : 'Mark task completed'
                      }
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        task.completed
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-gray-300 bg-white text-transparent hover:border-[#0E6BB5]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      {/* Channel Pill + Priority + Due */}
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${catMeta.pillClass}`}
                        >
                          {task.channelLabel} · {task.receivedAgo}
                        </span>

                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                            task.priority === 'Urgent'
                              ? 'border-red-200 bg-[#FEF2F2] text-[#DC1B16]'
                              : task.priority === 'Today'
                                ? 'border-amber-200 bg-amber-50 text-amber-800'
                                : 'border-gray-200 bg-gray-100 text-gray-600'
                          }`}
                        >
                          {task.priority}
                        </span>

                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-500">
                          <Clock className="h-3 w-3 text-gray-400" />
                          {task.dueLabel}
                        </span>
                      </div>

                      {/* Title */}
                      <div
                        className={`text-sm font-semibold leading-snug ${
                          task.completed
                            ? 'text-gray-400 line-through'
                            : 'text-gray-900'
                        }`}
                      >
                        {task.title}
                      </div>

                      {/* Candidate + Town + Match Score + Contact */}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span className="font-semibold text-gray-800">
                          {task.candidateName}
                        </span>
                        <span className="inline-flex items-center gap-1 text-gray-500">
                          <MapPin className="h-3 w-3 text-gray-400" />
                          {task.candidateTown}
                        </span>
                        <span className="inline-flex items-center rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 tabular-nums">
                          {task.matchScore}% Match
                        </span>
                        <span className="text-gray-300">|</span>
                        <span className="font-medium text-gray-600">{task.jobTitle}</span>
                        <span className="text-gray-300">|</span>
                        {isPhone ? (
                          <a
                            href={`tel:${task.contactInfo.replace(/[^0-9+]/g, '')}`}
                            className="font-mono text-[11px] font-medium text-[#0E6BB5] hover:underline"
                          >
                            {task.contactInfo}
                          </a>
                        ) : isEmail ? (
                          <a
                            href={`mailto:${task.contactInfo}`}
                            className="font-mono text-[11px] font-medium text-[#0E6BB5] hover:underline"
                          >
                            {task.contactInfo}
                          </a>
                        ) : (
                          <span className="text-[11px] font-medium text-gray-600">
                            {task.contactInfo}
                          </span>
                        )}
                      </div>

                      {/* Context Note */}
                      <p className="text-xs leading-relaxed text-gray-500">
                        {task.contextNote}
                      </p>
                    </div>
                  </div>

                  {/* Right: Assignee Dropdown + Quick Actions */}
                  <div className="flex flex-wrap items-center gap-2 pl-8 lg:shrink-0 lg:pl-0">
                    <select
                      aria-label={`Assign ${task.candidateName} task`}
                      value={task.assignee}
                      onChange={(e) =>
                        onAssignTask(task.id, e.target.value as TodoTask['assignee'])
                      }
                      className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 focus:border-[#0E6BB5] focus:outline-none"
                    >
                      <option value="Matt Villegas">Matt Villegas</option>
                      <option value="Sarah (Office)">Sarah (Office)</option>
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        triggerToast(
                          `Call action ready for ${task.candidateName} (${task.contactInfo})`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-50"
                    >
                      <Phone className="h-3 w-3 text-emerald-600" />
                      Call
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        triggerToast(
                          `Quick SMS template opened for ${task.candidateName} (${task.contactInfo})`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-50"
                    >
                      <MessageCircle className="h-3 w-3 text-[#0E6BB5]" />
                      Text
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        task.completed
                          ? 'border-gray-200 bg-white text-gray-600 hover:bg-gray-100'
                          : 'border-gray-900 bg-gray-900 text-white hover:bg-gray-800'
                      }`}
                    >
                      <Check className="h-3 w-3" />
                      {task.completed ? 'Reopen' : 'Done'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
