import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, Plus, X } from 'lucide-react';
import { TaskCategory, TodoTask } from '../types';
import {
  getCandidateAvatar,
  getCommenterAvatar,
  getNameInitials,
} from '../utils/avatars';
import { MessagePlatform, PlatformIcon } from './PlatformIcon';

export interface TasksViewProps {
  tasks: TodoTask[];
  onToggleTask: (taskId: string) => void;
  onAddTask: (task: Omit<TodoTask, 'id'>) => void;
  onAssignTask: (taskId: string, assignee: TodoTask['assignee']) => void;
}

type TaskFilterTab = 'all-open' | 'replied' | 'call' | 'email' | 'completed';

const PRIORITY_ORDER: Record<TodoTask['priority'], number> = {
  Urgent: 0,
  Today: 1,
  'This Week': 2,
};

function shortTownName(town: string): string {
  return town.split(',')[0].trim();
}

function resolveTaskPlatform(task: TodoTask): MessagePlatform {
  const combined =
    `${task.channelLabel} ${task.title} ${task.contextNote} ${task.contactInfo}`.toLowerCase();

  if (combined.includes('facebook') || combined.includes('fb')) return 'Facebook';
  if (combined.includes('reddit') || combined.includes('r/')) return 'Reddit';
  if (combined.includes('indeed')) return 'Indeed';
  if (combined.includes('linkedin')) return 'LinkedIn';
  if (task.category === 'email' || combined.includes('email') || combined.includes('@')) {
    return 'Email';
  }

  const nameLower = task.candidateName.toLowerCase();
  if (nameLower.includes('mike russo')) return 'Facebook';
  if (nameLower.includes('carlos mendoza')) return 'Indeed';
  if (nameLower.includes('devon kowalski') || nameLower.includes('tyler brennan')) {
    return 'Reddit';
  }
  if (nameLower.includes('anthony deluca')) return 'LinkedIn';

  return 'Facebook';
}

function formatTaskTitle(title: string): string {
  return title
    .replace(/['’]s\s+SMS\b/gi, '’s message')
    .replace(/\bSMS\b/g, 'message')
    .replace(/^Text\s+/i, 'Message ');
}

function actionPrefix(task: TodoTask, platform: MessagePlatform): string {
  switch (task.category) {
    case 'sms-inbound':
    case 'message-inbound':
      return `Replied on ${platform} · ${task.receivedAgo}`;
    case 'call':
      return `Call · ${task.dueLabel}`;
    case 'email':
      return `Email · ${task.receivedAgo}`;
    default:
      return `${platform} · ${task.receivedAgo}`;
  }
}

export function TasksView({
  tasks,
  onToggleTask,
  onAddTask,
  onAssignTask,
}: TasksViewProps) {
  const [activeFilter, setActiveFilter] = useState<TaskFilterTab>('all-open');
  const [showAddForm, setShowAddForm] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Sleek inline form state
  const [newCategory, setNewCategory] = useState<TaskCategory>('call');
  const [newTitle, setNewTitle] = useState('');
  const [newCandidateName, setNewCandidateName] = useState('');
  const [newCandidateTown, setNewCandidateTown] = useState('Trumbull, CT');
  const [newContactInfo, setNewContactInfo] = useState('');
  const [newAssignee, setNewAssignee] = useState<TodoTask['assignee']>('Matt Villegas');

  const showNotice = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((curr) => (curr === msg ? null : curr));
    }, 2400);
  };

  const counts = useMemo(() => {
    const open = tasks.filter((t) => !t.completed);
    return {
      allOpen: open.length,
      replied: open.filter(
        (t) => t.category === 'sms-inbound' || t.category === 'message-inbound'
      ).length,
      call: open.filter((t) => t.category === 'call').length,
      email: open.filter((t) => t.category === 'email').length,
      completed: tasks.filter((t) => t.completed).length,
    };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks
      .filter((task) => {
        if (activeFilter === 'completed') return task.completed;
        if (task.completed) return false;
        if (activeFilter === 'all-open') return true;
        if (activeFilter === 'replied') {
          return (
            task.category === 'sms-inbound' || task.category === 'message-inbound'
          );
        }
        return task.category === activeFilter;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
      });
  }, [tasks, activeFilter]);

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCandidateName.trim() && !newTitle.trim()) return;

    const candidate = newCandidateName.trim() || 'Local Candidate';
    const title =
      newTitle.trim() ||
      `${
        newCategory === 'call'
          ? 'Call'
          : newCategory === 'email'
            ? 'Email'
            : 'Reply to'
      } ${candidate}`;

    onAddTask({
      title,
      category: newCategory,
      channelLabel:
        newCategory === 'call'
          ? 'Outbound Call'
          : newCategory === 'email'
            ? 'Email Follow-Up'
            : 'Facebook Reply',
      candidateName: candidate,
      candidateTown: newCandidateTown.trim() || 'Trumbull, CT',
      matchScore: 92,
      jobTitle: 'Licensed HVAC Service Tech (S-2 / D-2)',
      contactInfo:
        newContactInfo.trim() ||
        (newCategory === 'email' ? 'candidate@email.com' : '(203) 555-0199'),
      contextNote: '',
      receivedAgo: 'Just now',
      dueLabel: 'Today',
      priority: 'Today',
      assignee: newAssignee,
      completed: false,
    });

    setNewTitle('');
    setNewCandidateName('');
    setNewContactInfo('');
    setShowAddForm(false);
    setActiveFilter('all-open');
    showNotice(`Task added for ${candidate}`);
  };

  const filterTabs: { id: TaskFilterTab; label: string; count?: number }[] = [
    { id: 'all-open', label: 'All Open', count: counts.allOpen },
    { id: 'replied', label: 'Replied', count: counts.replied },
    { id: 'call', label: 'Calls', count: counts.call },
    { id: 'email', label: 'Emails', count: counts.email },
    {
      id: 'completed',
      label: 'Done',
      count: counts.completed > 0 ? counts.completed : undefined,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Clean 1-Line Pill Filter Bar + Charcoal Add Task Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter follow-up tasks"
          className="flex flex-wrap items-center gap-2"
        >
          {filterTabs.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-[13px] whitespace-nowrap transition-all ${
                  active
                    ? 'border-[#1A1D1F] bg-[#1A1D1F] text-white font-semibold shadow-sm'
                    : 'border-[#EFEFEF] bg-white text-[#111111] hover:bg-[#F6F6F6] font-medium shadow-[0_2px_8px_rgba(15,23,42,0.03)]'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums leading-none ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[#F6F6F6] text-[#6F767E]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          {feedback && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[12.5px] font-medium text-emerald-700">
              <Check className="h-3.5 w-3.5" />
              {feedback}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1A1D1F] px-4 py-2.5 text-[13px] font-medium text-white hover:bg-[#111315] shadow-sm transition-colors"
          >
            {showAddForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showAddForm ? 'Close' : 'Add Task'}
          </button>
        </div>
      </div>

      {/* Toggleable Bento Inline Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateTask}
          className="bg-white border border-[#EFEFEF] rounded-[24px] shadow-[0_2px_12px_rgba(15,23,42,0.03)] p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Task description (e.g. Call Mike about 7:30 AM coffee)"
              className="sm:col-span-2 rounded-full border border-[#EFEFEF] bg-[#F6F6F6] px-4 py-2.5 text-[13px] text-[#111111] placeholder:text-[#9A9FA5] focus:bg-white focus:border-[#1A1D1F]/30 focus:outline-none transition-colors"
            />
            <input
              type="text"
              required
              value={newCandidateName}
              onChange={(e) => setNewCandidateName(e.target.value)}
              placeholder="Candidate name *"
              className="rounded-full border border-[#EFEFEF] bg-[#F6F6F6] px-4 py-2.5 text-[13px] text-[#111111] placeholder:text-[#9A9FA5] focus:bg-white focus:border-[#1A1D1F]/30 focus:outline-none transition-colors"
            />
            <input
              type="text"
              value={newContactInfo}
              onChange={(e) => setNewContactInfo(e.target.value)}
              placeholder="Phone or email"
              className="rounded-full border border-[#EFEFEF] bg-[#F6F6F6] px-4 py-2.5 text-[13px] text-[#111111] placeholder:text-[#9A9FA5] focus:bg-white focus:border-[#1A1D1F]/30 focus:outline-none transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <select
                  aria-label="Channel"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as TaskCategory)}
                  className="appearance-none rounded-full border border-[#EFEFEF] bg-[#F6F6F6] pl-4 pr-8 py-2 text-[12.5px] font-medium text-[#111111] focus:bg-white focus:border-[#1A1D1F]/30 focus:outline-none cursor-pointer"
                >
                  <option value="call">Call</option>
                  <option value="message-inbound">Reply</option>
                  <option value="email">Email</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6F767E]" />
              </div>

              <input
                type="text"
                value={newCandidateTown}
                onChange={(e) => setNewCandidateTown(e.target.value)}
                placeholder="Town"
                className="w-36 rounded-full border border-[#EFEFEF] bg-[#F6F6F6] px-4 py-2 text-[12.5px] text-[#111111] placeholder:text-[#9A9FA5] focus:bg-white focus:border-[#1A1D1F]/30 focus:outline-none"
              />

              <div className="relative">
                <select
                  aria-label="Assignee"
                  value={newAssignee}
                  onChange={(e) => setNewAssignee(e.target.value as TodoTask['assignee'])}
                  className="appearance-none rounded-full border border-[#EFEFEF] bg-[#F6F6F6] pl-4 pr-8 py-2 text-[12.5px] font-medium text-[#111111] focus:bg-white focus:border-[#1A1D1F]/30 focus:outline-none cursor-pointer"
                >
                  <option value="Matt Villegas">Matt</option>
                  <option value="Sarah (Office)">Sarah</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6F767E]" />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-full px-4 py-2 text-[12.5px] font-medium text-[#6F767E] hover:text-[#111111] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#1A1D1F] px-5 py-2 text-[12.5px] font-medium text-white hover:bg-[#111315] transition-colors"
              >
                Save Task
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Calm Things 3 / Linear Pure-White Bento Checklist Card */}
      <div className="bg-white border border-[#EFEFEF] rounded-[24px] shadow-[0_2px_12px_rgba(15,23,42,0.03)] overflow-hidden divide-y divide-[#F3F4F6]">
        {filteredTasks.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-[15px] font-semibold text-[#111111]">
              {activeFilter === 'completed' ? 'No completed tasks yet' : 'All caught up'}
            </p>
            <p className="mt-1 text-[13px] text-[#6F767E]">
              {activeFilter === 'completed'
                ? 'Checked tasks will appear here.'
                : 'No open follow-ups in this filter.'}
            </p>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const isUrgent = task.priority === 'Urgent' && !task.completed;
            const platform = resolveTaskPlatform(task);
            const avatarSrc =
              getCandidateAvatar(task.candidateName) ||
              getCommenterAvatar(task.candidateName);

            return (
              <div
                key={task.id}
                className="py-4 px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAFAFA] transition-colors"
              >
                {/* Left: Checkbox + Candidate Portrait with Platform Badge + Title & Metadata */}
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      task.completed
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-[#D1D5DB] bg-white text-transparent hover:border-[#1A1D1F]'
                    }`}
                  >
                    <Check className="h-3 w-3 stroke-[2.5]" />
                  </button>

                  {/* Circular Photorealistic Portrait + Crisp White-Ringed Platform Badge */}
                  <div className="relative shrink-0">
                    {avatarSrc ? (
                      <img
                        src={avatarSrc}
                        alt={task.candidateName}
                        className={`h-10 w-10 rounded-full object-cover object-top ring-2 ring-white shadow-sm ${
                          task.completed ? 'opacity-50 grayscale' : ''
                        }`}
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F6F6F6] ring-2 ring-white shadow-sm text-[11.5px] font-semibold text-[#111111]">
                        {getNameInitials(task.candidateName)}
                      </div>
                    )}
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 flex items-center justify-center bg-white ring-2 ring-white shadow-[0_2px_6px_rgba(15,23,42,0.14)] ${
                        platform === 'Reddit' ? 'rounded-full' : 'rounded-[5px]'
                      } ${task.completed ? 'opacity-60' : ''}`}
                    >
                      <PlatformIcon channel={platform} size={16} />
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      {isUrgent && (
                        <span
                          title="Urgent"
                          className="h-2 w-2 rounded-full bg-[#DC1B16] shrink-0"
                        />
                      )}
                      <span
                        className={`text-[14px] font-semibold leading-snug truncate ${
                          task.completed
                            ? 'text-[#9A9FA5] line-through'
                            : 'text-[#111111]'
                        }`}
                      >
                        {formatTaskTitle(task.title)}
                      </span>
                    </div>

                    <p className="mt-0.5 text-[12.5px] text-[#6F767E] truncate tabular-nums">
                      {actionPrefix(task, platform)} · {task.candidateName} ·{' '}
                      {shortTownName(task.candidateTown)} · {task.contactInfo}
                    </p>
                  </div>
                </div>

                {/* Right: Pill Assignee Selector + Crisp Pill Action Buttons (Call, Reply) */}
                <div className="flex items-center gap-2.5 pl-9 sm:pl-0 shrink-0">
                  <div className="relative">
                    <select
                      aria-label={`Assign ${task.candidateName}`}
                      value={task.assignee}
                      onChange={(e) =>
                        onAssignTask(task.id, e.target.value as TodoTask['assignee'])
                      }
                      className="appearance-none rounded-full border border-transparent bg-[#F6F6F6] hover:bg-[#ECEEEF] pl-3 pr-7 py-1.5 text-[12px] font-medium text-[#6F767E] hover:text-[#111111] focus:border-[#1A1D1F]/20 focus:bg-white focus:outline-none cursor-pointer transition-colors"
                    >
                      <option value="Matt Villegas">Matt</option>
                      <option value="Sarah (Office)">Sarah</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-[#6F767E]" />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        showNotice(`Calling ${task.candidateName} (${task.contactInfo})`)
                      }
                      className="rounded-full border border-[#EFEFEF] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#111111] hover:bg-[#F6F6F6] transition-colors"
                    >
                      Call
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        showNotice(`Reply ready for ${task.candidateName} on ${platform}`)
                      }
                      className="rounded-full bg-[#1A1D1F] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#111315] transition-colors"
                    >
                      Reply
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
