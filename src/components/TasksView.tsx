import React, { useMemo, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { TaskCategory, TodoTask } from '../types';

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

const PRIORITY_ORDER: Record<TodoTask['priority'], number> = {
  Urgent: 0,
  Today: 1,
  'This Week': 2,
};

function shortTownName(town: string): string {
  return town.split(',')[0].trim();
}

function actionPrefix(task: TodoTask): string {
  switch (task.category) {
    case 'sms-inbound':
      return `Texted ${task.receivedAgo}`;
    case 'message-inbound':
      return `Messaged ${task.receivedAgo}`;
    case 'call':
      return `Call · ${task.dueLabel}`;
    case 'email':
      return `Email · ${task.receivedAgo}`;
    default:
      return task.receivedAgo;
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
      sms: open.filter((t) => t.category === 'sms-inbound').length,
      message: open.filter((t) => t.category === 'message-inbound').length,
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
          : newCategory === 'sms-inbound'
            ? 'Text'
            : newCategory === 'email'
              ? 'Email'
              : 'Message'
      } ${candidate}`;

    onAddTask({
      title,
      category: newCategory,
      channelLabel:
        newCategory === 'call'
          ? 'Outbound Call'
          : newCategory === 'sms-inbound'
            ? 'Texted Matt (SMS)'
            : newCategory === 'email'
              ? 'Email Follow-Up'
              : 'Messaged Matt',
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
    { id: 'sms-inbound', label: 'Texted Me', count: counts.sms },
    { id: 'message-inbound', label: 'Messaged Me', count: counts.message },
    { id: 'call', label: 'Calls', count: counts.call },
    { id: 'email', label: 'Emails', count: counts.email },
    { id: 'completed', label: 'Done', count: counts.completed > 0 ? counts.completed : undefined },
  ];

  return (
    <div className="space-y-5">
      {/* Clean 1-row filter bar + primary + Add Task button */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EBEBEB] pb-3">
        <div className="flex flex-wrap items-center gap-5">
          {filterTabs.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`relative pb-3 -mb-[13px] text-[13.5px] whitespace-nowrap transition-colors border-b-2 ${
                  active
                    ? 'border-[#0E6BB5] text-[#0E6BB5] font-medium'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {tab.label}
                {typeof tab.count === 'number' && (
                  <span
                    className={`ml-1 text-[12px] tabular-nums ${
                      active ? 'text-[#0E6BB5]/80' : 'text-slate-400'
                    }`}
                  >
                    ({tab.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          {feedback && (
            <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-emerald-600">
              <Check className="h-3.5 w-3.5" />
              {feedback}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E6BB5] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#09528D] transition-colors"
          >
            {showAddForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showAddForm ? 'Close' : 'Add Task'}
          </button>
        </div>
      </div>

      {/* Toggleable sleek inline form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateTask}
          className="bg-white border border-[#EBEBEB] rounded-xl p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Task description (e.g. Call Mike about 7:30 AM coffee)"
              className="sm:col-span-2 rounded-lg border border-[#EBEBEB] bg-[#FAFAFA] px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0E6BB5] focus:outline-none"
            />
            <input
              type="text"
              required
              value={newCandidateName}
              onChange={(e) => setNewCandidateName(e.target.value)}
              placeholder="Candidate name *"
              className="rounded-lg border border-[#EBEBEB] bg-[#FAFAFA] px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0E6BB5] focus:outline-none"
            />
            <input
              type="text"
              value={newContactInfo}
              onChange={(e) => setNewContactInfo(e.target.value)}
              placeholder="Phone or email"
              className="rounded-lg border border-[#EBEBEB] bg-[#FAFAFA] px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0E6BB5] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Channel"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as TaskCategory)}
                className="rounded-lg border border-[#EBEBEB] bg-white px-3 py-1.5 text-[12.5px] text-slate-700 focus:border-[#0E6BB5] focus:outline-none"
              >
                <option value="call">Call</option>
                <option value="sms-inbound">Text (SMS)</option>
                <option value="message-inbound">Message</option>
                <option value="email">Email</option>
              </select>

              <input
                type="text"
                value={newCandidateTown}
                onChange={(e) => setNewCandidateTown(e.target.value)}
                placeholder="Town"
                className="w-36 rounded-lg border border-[#EBEBEB] bg-[#FAFAFA] px-3 py-1.5 text-[12.5px] text-slate-700 placeholder:text-slate-400 focus:bg-white focus:border-[#0E6BB5] focus:outline-none"
              />

              <select
                aria-label="Assignee"
                value={newAssignee}
                onChange={(e) => setNewAssignee(e.target.value as TodoTask['assignee'])}
                className="rounded-lg border border-[#EBEBEB] bg-white px-3 py-1.5 text-[12.5px] text-slate-700 focus:border-[#0E6BB5] focus:outline-none"
              >
                <option value="Matt Villegas">Matt</option>
                <option value="Sarah (Office)">Sarah</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-lg px-3 py-1.5 text-[12.5px] font-medium text-slate-500 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#0E6BB5] px-4 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#09528D] transition-colors"
              >
                Save Task
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Ultra-clean checklist rows inside one white bordered card */}
      <div className="bg-white border border-[#EBEBEB] rounded-xl overflow-hidden divide-y divide-[#F1F5F9]">
        {filteredTasks.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-[14px] font-medium text-slate-900">
              {activeFilter === 'completed' ? 'No completed tasks yet' : 'All caught up'}
            </p>
            <p className="mt-1 text-[12.5px] text-slate-500">
              {activeFilter === 'completed'
                ? 'Checked tasks will appear here.'
                : 'No open follow-ups in this filter.'}
            </p>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const isUrgent = task.priority === 'Urgent' && !task.completed;
            return (
              <div
                key={task.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAFAFA] transition-colors"
              >
                {/* Left: Checkbox + Title + 1-line metadata */}
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                    className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded border transition-colors ${
                      task.completed
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 bg-white text-transparent hover:border-[#0E6BB5]'
                    }`}
                  >
                    <Check className="h-3 w-3 stroke-[2.5]" />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {isUrgent && (
                        <span
                          title="Urgent"
                          className="h-1.5 w-1.5 rounded-full bg-[#DC1B16] shrink-0"
                        />
                      )}
                      <span
                        className={`text-[13.5px] font-medium leading-snug truncate ${
                          task.completed
                            ? 'text-slate-400 line-through'
                            : 'text-slate-900'
                        }`}
                      >
                        {task.title}
                      </span>
                    </div>

                    <p className="mt-0.5 text-[12px] text-slate-500 truncate tabular-nums">
                      {actionPrefix(task)} · {task.candidateName} ·{' '}
                      {shortTownName(task.candidateTown)} · {task.contactInfo}
                    </p>
                  </div>
                </div>

                {/* Right: Subtle assignee selector + compact Call / Text links */}
                <div className="flex items-center gap-4 pl-8 sm:pl-0 shrink-0">
                  <select
                    aria-label={`Assign ${task.candidateName}`}
                    value={task.assignee}
                    onChange={(e) =>
                      onAssignTask(task.id, e.target.value as TodoTask['assignee'])
                    }
                    className="rounded-md border border-transparent hover:border-[#EBEBEB] bg-transparent px-2 py-1 text-[12.5px] text-slate-600 focus:border-[#0E6BB5] focus:bg-white focus:outline-none cursor-pointer"
                  >
                    <option value="Matt Villegas">Matt</option>
                    <option value="Sarah (Office)">Sarah</option>
                  </select>

                  <div className="flex items-center gap-3 text-[12.5px] font-medium">
                    <button
                      type="button"
                      onClick={() =>
                        showNotice(`Calling ${task.candidateName} (${task.contactInfo})`)
                      }
                      className="text-slate-500 hover:text-[#0E6BB5] transition-colors"
                    >
                      Call
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        showNotice(`Text ready for ${task.candidateName} (${task.contactInfo})`)
                      }
                      className="text-slate-500 hover:text-[#0E6BB5] transition-colors"
                    >
                      Text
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
