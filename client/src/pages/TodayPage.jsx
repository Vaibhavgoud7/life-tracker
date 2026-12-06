import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Eye,
  EyeOff,
  Minus,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import Card from '../components/ui/Card';
import CircleCheckbox from '../components/ui/CircleCheckbox';
import Modal from '../components/ui/Modal';
import PillButton from '../components/ui/PillButton';
import { calendarApi, dailyApi } from '../services/api';
import {
  addDays,
  formatWeekRangeLabel,
  getTodayString,
  getWeekDays,
} from '../utils/dateUtils';

const PRIORITY_OPTIONS = ['High', 'Medium', 'Low'];

const PRIORITY_STYLES = {
  High: 'border-orange-300 bg-orange-50 text-orange-700 dark:border-orange-800/60 dark:bg-orange-950/40 dark:text-orange-300',
  Medium:
    'border-[#E8E4DC] bg-[#FAF8F4] text-[#52525B] dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#A1A1AA]',
  Low: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300',
};

const FALLBACK_WIDGETS = [
  { id: 'schedule', label: 'Daily Schedule', visible: true, column: 1, order: 1 },
  { id: 'dailyNote', label: 'Daily Note', visible: true, column: 1, order: 2 },
  { id: 'todos', label: 'Tasks To Do', visible: true, column: 2, order: 1 },
  { id: 'mandatory', label: 'Mandatory Tasks', visible: true, column: 2, order: 2 },
  { id: 'reminders', label: 'Reminders', visible: true, column: 3, order: 1 },
  { id: 'comingUp', label: 'Coming Up', visible: true, column: 3, order: 2 },
  { id: 'water', label: 'Water Tracker', visible: true, column: 3, order: 3 },
];

export default function TodayPage({ selectedDate, onSelectDate, onNavigateTab }) {
  const [dailyLog, setDailyLog] = useState({
    dateString: selectedDate,
    scheduleItems: [],
    todos: [],
    trackers: [],
    dailyNote: '',
    waterGlasses: 0,
  });
  const [todayConfig, setTodayConfig] = useState({
    widgets: FALLBACK_WIDGETS,
    defaultMandatoryTasks: [],
    waterGoal: 8,
  });
  const [reminders, setReminders] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Daily Note auto-save
  const [noteDraft, setNoteDraft] = useState('');
  const [noteStatus, setNoteStatus] = useState('Saved');
  const noteTimerRef = useRef(null);

  // Modals: Schedule
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [editingScheduleId, setEditingScheduleId] = useState(null);
  const [scheduleForm, setScheduleForm] = useState({ time: '9:00 am', title: '', subtitle: '' });

  // Modals: Tasks To Do
  const [todoModalOpen, setTodoModalOpen] = useState(false);
  const [editingTodoId, setEditingTodoId] = useState(null);
  const [todoForm, setTodoForm] = useState({ title: '', priority: 'Medium' });

  // Modals: Mandatory Tasks (for selected day)
  const [mandatoryModalOpen, setMandatoryModalOpen] = useState(false);
  const [editingTrackerId, setEditingTrackerId] = useState(null);
  const [trackerForm, setTrackerForm] = useState({ title: '', subtitle: '' });

  // Modals: Reminders
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [reminderText, setReminderText] = useState('');

  // Customize Today Modal
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [customizeTab, setCustomizeTab] = useState('widgets'); // 'widgets' | 'mandatory'
  const [draftWidgets, setDraftWidgets] = useState(FALLBACK_WIDGETS);
  const [draftDefaults, setDraftDefaults] = useState([]);
  const [draftWaterGoal, setDraftWaterGoal] = useState(8);
  const [applyDefaultsToday, setApplyDefaultsToday] = useState(true);
  const [newDefaultTask, setNewDefaultTask] = useState({ title: '', subtitle: '' });

  const weekDays = useMemo(() => getWeekDays(selectedDate), [selectedDate]);
  const weekRangeLabel = useMemo(() => formatWeekRangeLabel(weekDays), [weekDays]);
  const selectedDayInfo = useMemo(
    () => weekDays.find((d) => d.dateString === selectedDate) || weekDays[0],
    [weekDays, selectedDate]
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const nextWeekEnd = addDays(selectedDate, 7);

      const [logRes, configRes, remindersRes, eventsRes] =
        await Promise.allSettled([
          dailyApi.getLog(selectedDate),
          dailyApi.getConfig(),
          dailyApi.getReminders(),
          calendarApi.list({ from: selectedDate, to: nextWeekEnd }),
        ]);

      if (logRes.status === 'fulfilled') {
        setDailyLog({
          todos: [],
          dailyNote: '',
          ...logRes.value,
        });
        setNoteDraft(logRes.value.dailyNote || '');
        setNoteStatus('Saved');
      }
      if (configRes.status === 'fulfilled') {
        const cfg = configRes.value;
        const filteredWidgets = (cfg.widgets?.length ? cfg.widgets : FALLBACK_WIDGETS).filter(
          (w) => !['skinHair', 'habits', 'mood'].includes(w.id)
        );
        setTodayConfig({
          widgets: filteredWidgets,
          defaultMandatoryTasks: cfg.defaultMandatoryTasks || [],
          waterGoal: cfg.waterGoal || 8,
        });
      }
      if (remindersRes.status === 'fulfilled') setReminders(remindersRes.value);
      if (eventsRes.status === 'fulfilled') setUpcomingEvents(eventsRes.value);
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    loadAll();
    return () => {
      if (noteTimerRef.current) clearTimeout(noteTimerRef.current);
    };
  }, [loadAll]);

  // Daily Note auto-save
  const handleNoteChange = (e) => {
    const val = e.target.value;
    setNoteDraft(val);
    setNoteStatus('Saving...');
    if (noteTimerRef.current) clearTimeout(noteTimerRef.current);

    const targetDate = selectedDate;
    noteTimerRef.current = setTimeout(async () => {
      try {
        const updated = await dailyApi.updateLog(targetDate, { dailyNote: val });
        setDailyLog((prev) => ({ ...prev, dailyNote: updated.dailyNote }));
        setNoteStatus('Saved');
      } catch {
        setNoteStatus('Error');
      }
    }, 550);
  };

  // Schedule handlers
  const openAddSchedule = () => {
    setEditingScheduleId(null);
    setScheduleForm({ time: '9:00 am', title: '', subtitle: '' });
    setScheduleModalOpen(true);
  };

  const openEditSchedule = (item) => {
    setEditingScheduleId(item._id);
    setScheduleForm({ time: item.time, title: item.title, subtitle: item.subtitle || '' });
    setScheduleModalOpen(true);
  };

  const handleSaveSchedule = async (e) => {
    e.preventDefault();
    if (!scheduleForm.title.trim()) return;
    const updated = editingScheduleId
      ? await dailyApi.updateSchedule(selectedDate, editingScheduleId, scheduleForm)
      : await dailyApi.addSchedule(selectedDate, scheduleForm);
    setDailyLog((prev) => ({ ...prev, ...updated }));
    setScheduleModalOpen(false);
  };

  const handleToggleSchedule = async (itemId) => {
    const updated = await dailyApi.toggleSchedule(selectedDate, itemId);
    setDailyLog((prev) => ({ ...prev, ...updated }));
  };

  const handleDeleteSchedule = async (itemId) => {
    const updated = await dailyApi.deleteSchedule(selectedDate, itemId);
    setDailyLog((prev) => ({ ...prev, ...updated }));
  };

  // Tasks To Do handlers
  const openAddTodo = () => {
    setEditingTodoId(null);
    setTodoForm({ title: '', priority: 'Medium' });
    setTodoModalOpen(true);
  };

  const openEditTodo = (todo) => {
    setEditingTodoId(todo._id);
    setTodoForm({ title: todo.title, priority: todo.priority || 'Medium' });
    setTodoModalOpen(true);
  };

  const handleSaveTodo = async (e) => {
    e.preventDefault();
    if (!todoForm.title.trim()) return;
    const updated = editingTodoId
      ? await dailyApi.updateTodo(selectedDate, editingTodoId, todoForm)
      : await dailyApi.addTodo(selectedDate, todoForm);
    setDailyLog((prev) => ({ ...prev, ...updated }));
    setTodoModalOpen(false);
  };

  const handleToggleTodo = async (todoId) => {
    const updated = await dailyApi.toggleTodo(selectedDate, todoId);
    setDailyLog((prev) => ({ ...prev, ...updated }));
  };

  const handleDeleteTodo = async (todoId) => {
    const updated = await dailyApi.deleteTodo(selectedDate, todoId);
    setDailyLog((prev) => ({ ...prev, ...updated }));
  };

  // Mandatory Tasks handlers
  const openAddMandatory = () => {
    setEditingTrackerId(null);
    setTrackerForm({ title: '', subtitle: '' });
    setMandatoryModalOpen(true);
  };

  const openEditMandatory = (tracker) => {
    setEditingTrackerId(tracker._id);
    setTrackerForm({ title: tracker.title, subtitle: tracker.subtitle || '' });
    setMandatoryModalOpen(true);
  };

  const handleSaveMandatory = async (e) => {
    e.preventDefault();
    if (!trackerForm.title.trim()) return;
    const updated = editingTrackerId
      ? await dailyApi.updateTracker(selectedDate, editingTrackerId, trackerForm)
      : await dailyApi.addTracker(selectedDate, trackerForm);
    setDailyLog((prev) => ({ ...prev, ...updated }));
    setMandatoryModalOpen(false);
  };

  const handleToggleTracker = async (trackerId) => {
    const updated = await dailyApi.toggleTracker(selectedDate, trackerId);
    setDailyLog((prev) => ({ ...prev, ...updated }));
  };

  const handleDeleteTracker = async (trackerId) => {
    const updated = await dailyApi.deleteTracker(selectedDate, trackerId);
    setDailyLog((prev) => ({ ...prev, ...updated }));
  };

  // Water
  const waterGoal = todayConfig.waterGoal || 8;

  const handleSetWater = async (glasses) => {
    const clamped = Math.max(0, Math.min(waterGoal, glasses));
    setDailyLog((prev) => ({ ...prev, waterGlasses: clamped }));
    const updated = await dailyApi.updateLog(selectedDate, { waterGlasses: clamped });
    setDailyLog((prev) => ({ ...prev, ...updated }));
  };

  // Reminders
  const handleCreateReminder = async (e) => {
    e.preventDefault();
    if (!reminderText.trim()) return;
    const created = await dailyApi.createReminder(reminderText);
    setReminders((prev) => [...prev, created]);
    setReminderText('');
    setReminderModalOpen(false);
  };

  const handleToggleReminder = async (id) => {
    const updated = await dailyApi.toggleReminder(id);
    setReminders((prev) => prev.map((r) => (r._id === id ? updated : r)));
  };

  const handleDeleteReminder = async (id) => {
    await dailyApi.deleteReminder(id);
    setReminders((prev) => prev.filter((r) => r._id !== id));
  };

  // Customize Modal handlers
  const openCustomizeModal = (tab = 'widgets') => {
    setDraftWidgets(
      (todayConfig.widgets?.length ? todayConfig.widgets : FALLBACK_WIDGETS).map((w) => ({
        ...w,
      }))
    );
    setDraftDefaults((todayConfig.defaultMandatoryTasks || []).map((t) => ({ ...t })));
    setDraftWaterGoal(todayConfig.waterGoal || 8);
    setApplyDefaultsToday(selectedDate >= getTodayString());
    setCustomizeTab(tab);
    setCustomizeOpen(true);
  };

  const toggleDraftWidgetVisibility = (id) => {
    setDraftWidgets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w))
    );
  };

  const setDraftWidgetColumn = (id, column) => {
    setDraftWidgets((prev) => prev.map((w) => (w.id === id ? { ...w, column } : w)));
  };

  const moveDraftWidget = (id, dir) => {
    setDraftWidgets((prev) => {
      const target = prev.find((w) => w.id === id);
      if (!target) return prev;
      const colItems = prev
        .filter((w) => w.column === target.column)
        .sort((a, b) => a.order - b.order);
      const idx = colItems.findIndex((w) => w.id === id);
      const swapIdx = idx + dir;
      if (swapIdx < 0 || swapIdx >= colItems.length) return prev;
      const tempOrder = colItems[idx].order;
      colItems[idx] = { ...colItems[idx], order: colItems[swapIdx].order };
      colItems[swapIdx] = { ...colItems[swapIdx], order: tempOrder };
      const map = new Map(colItems.map((i) => [i.id, i]));
      return prev.map((w) => map.get(w.id) || w);
    });
  };

  const handleAddDraftDefault = () => {
    if (!newDefaultTask.title.trim()) return;
    setDraftDefaults((prev) => [
      ...prev,
      { title: newDefaultTask.title.trim(), subtitle: newDefaultTask.subtitle.trim() },
    ]);
    setNewDefaultTask({ title: '', subtitle: '' });
  };

  const handleSaveCustomize = async () => {
    const shouldApplyDefaults =
      applyDefaultsToday && selectedDate >= getTodayString();
    const saved = await dailyApi.updateConfig({
      widgets: draftWidgets,
      defaultMandatoryTasks: draftDefaults,
      waterGoal: draftWaterGoal,
      applyDefaultsToDate: shouldApplyDefaults ? selectedDate : null,
    });
    setTodayConfig(saved);
    if (shouldApplyDefaults) {
      const refreshed = await dailyApi.getLog(selectedDate);
      setDailyLog((prev) => ({ ...prev, ...refreshed }));
    }
    setCustomizeOpen(false);
  };

  const scheduleDone = dailyLog.scheduleItems.filter((i) => i.completed).length;
  const todosDone = (dailyLog.todos || []).filter((t) => t.completed).length;
  const mandatoryDone = dailyLog.trackers.filter((t) => t.completed).length;
  const mandatoryPct = dailyLog.trackers.length
    ? Math.round((mandatoryDone / dailyLog.trackers.length) * 100)
    : 0;

  // Group visible widgets into Columns 1, 2, 3
  const columns = useMemo(() => {
    const list = (todayConfig.widgets?.length ? todayConfig.widgets : FALLBACK_WIDGETS).filter(
      (w) => w.visible
    );
    return [1, 2, 3]
      .map((colNum) => ({
        colNum,
        items: list.filter((w) => w.column === colNum).sort((a, b) => a.order - b.order),
      }))
      .filter((col) => col.items.length > 0);
  }, [todayConfig.widgets]);

  const renderWidget = (widgetId) => {
    switch (widgetId) {
      case 'schedule':
        return (
          <Card key="schedule" className="flex flex-col">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-[#71717A] dark:text-[#A1A1AA]">
                  {selectedDayInfo?.dayLong}
                </p>
                <h2 className="text-lg font-semibold text-[#18181B] dark:text-[#F5F2EB]">
                  Daily schedule
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="tabular-nums rounded-full border border-[#E8E4DC] bg-[#FAF8F4] px-2.5 py-1 text-xs font-medium text-[#52525B] dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#A1A1AA]">
                  {scheduleDone}/{dailyLog.scheduleItems.length}
                </span>
                <button
                  type="button"
                  onClick={openAddSchedule}
                  aria-label="Add schedule item"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#18181B] text-white transition hover:opacity-90 dark:bg-[#F5F2EB] dark:text-[#18181B]"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            {loading ? (
              <div className="space-y-3 py-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-12 animate-pulse rounded-xl bg-[#F5F2EB] dark:bg-[#262626]"
                  />
                ))}
              </div>
            ) : dailyLog.scheduleItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <p className="text-sm text-[#71717A] dark:text-[#A1A1AA]">
                  No time-blocked items for this day yet.
                </p>
                <button
                  type="button"
                  onClick={openAddSchedule}
                  className="mt-3 text-xs font-semibold text-[#18181B] underline underline-offset-4 dark:text-[#F5F2EB]"
                >
                  + Add first block
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#E5E0D8] dark:divide-[#2A2A2A]">
                {dailyLog.scheduleItems.map((item) => (
                  <div
                    key={item._id}
                    className="group flex items-start gap-3 py-2 first:pt-0.5 last:pb-0.5"
                  >
                    <span className="tabular-nums w-16 shrink-0 pt-0.5 text-xs font-semibold text-[#18181B] dark:text-[#F5F2EB]">
                      {item.time}
                    </span>
                    <div className="pt-0.5">
                      <CircleCheckbox
                        checked={item.completed}
                        onChange={() => handleToggleSchedule(item._id)}
                        label={`Toggle ${item.title}`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium transition ${
                          item.completed
                            ? 'text-[#71717A] line-through'
                            : 'text-[#18181B] dark:text-[#F5F2EB]'
                        }`}
                      >
                        {item.title}
                      </p>
                      {item.subtitle && (
                        <p className="mt-0.5 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 opacity-0 transition group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => openEditSchedule(item)}
                        aria-label="Edit schedule item"
                        className="text-[#71717A] hover:text-[#18181B] dark:hover:text-white"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSchedule(item._id)}
                        aria-label="Delete schedule item"
                        className="text-[#A1A1AA] hover:text-red-500"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        );

      case 'todos':
        return (
          <Card key="todos">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#18181B] dark:text-[#F5F2EB]">
                Tasks to do
              </h2>
              <div className="flex items-center gap-2">
                <span className="tabular-nums rounded-full border border-[#E8E4DC] bg-[#FAF8F4] px-2.5 py-0.5 text-xs font-medium text-[#52525B] dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#A1A1AA]">
                  {todosDone}/{(dailyLog.todos || []).length}
                </span>
                <button
                  type="button"
                  onClick={openAddTodo}
                  aria-label="Add task to do"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#18181B] text-white transition hover:opacity-90 dark:bg-[#F5F2EB] dark:text-[#18181B]"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            {(dailyLog.todos || []).length === 0 ? (
              <div className="py-4 text-center">
                <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                  No tasks queued for {selectedDate}.
                </p>
                <button
                  type="button"
                  onClick={openAddTodo}
                  className="mt-2 text-xs font-semibold text-[#18181B] underline underline-offset-4 dark:text-[#F5F2EB]"
                >
                  + Add task
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#E5E0D8] dark:divide-[#2A2A2A]">
                {(dailyLog.todos || []).map((todo) => (
                  <div
                    key={todo._id}
                    className="group flex items-center justify-between gap-2.5 py-2.5 first:pt-1 last:pb-1"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <CircleCheckbox
                        checked={todo.completed}
                        onChange={() => handleToggleTodo(todo._id)}
                        label={`Toggle ${todo.title}`}
                      />
                      <span
                        className={`truncate text-sm font-medium ${
                          todo.completed
                            ? 'text-[#71717A] line-through'
                            : 'text-[#18181B] dark:text-[#F5F2EB]'
                        }`}
                      >
                        {todo.title}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          PRIORITY_STYLES[todo.priority || 'Medium']
                        }`}
                      >
                        {todo.priority || 'Medium'}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditTodo(todo)}
                        aria-label="Edit task"
                        className="opacity-0 transition group-hover:opacity-100 text-[#71717A] hover:text-[#18181B] dark:hover:text-white"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTodo(todo._id)}
                        aria-label="Delete task"
                        className="opacity-0 transition group-hover:opacity-100 text-[#A1A1AA] hover:text-red-500"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        );

      case 'mandatory':
        return (
          <Card key="mandatory">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-[#18181B] dark:text-[#F5F2EB]">
                  Mandatory tasks
                </h2>
                <button
                  type="button"
                  onClick={() => openCustomizeModal('mandatory')}
                  className="text-[11px] font-medium text-[#71717A] underline underline-offset-2 hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#F5F2EB]"
                >
                  Edit defaults
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="tabular-nums rounded-full border border-[#E8E4DC] bg-[#FAF8F4] px-2.5 py-0.5 text-xs font-medium text-[#52525B] dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#A1A1AA]">
                  {mandatoryDone}/{dailyLog.trackers.length}
                </span>
                <button
                  type="button"
                  onClick={openAddMandatory}
                  aria-label="Add mandatory task"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#18181B] text-white transition hover:opacity-90 dark:bg-[#F5F2EB] dark:text-[#18181B]"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            {/* Progress bar for mandatory tasks */}
            <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-[#F5F2EB] dark:bg-[#2A2A2A]">
              <div
                style={{ width: `${mandatoryPct}%` }}
                className="h-full rounded-full bg-[#22C55E] transition-all duration-300"
              />
            </div>

            <div className="divide-y divide-[#E5E0D8] dark:divide-[#2A2A2A]">
              {dailyLog.trackers.map((tracker) => (
                <div
                  key={tracker._id}
                  className="group flex items-start gap-3 py-2.5 first:pt-1 last:pb-1"
                >
                  <div className="pt-0.5">
                    <CircleCheckbox
                      checked={tracker.completed}
                      onChange={() => handleToggleTracker(tracker._id)}
                      label={`Toggle ${tracker.title}`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium ${
                        tracker.completed
                          ? 'text-[#71717A] line-through'
                          : 'text-[#18181B] dark:text-[#F5F2EB]'
                      }`}
                    >
                      {tracker.title}
                    </p>
                    {tracker.subtitle && (
                      <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                        {tracker.subtitle}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 opacity-0 transition group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => openEditMandatory(tracker)}
                      aria-label="Edit mandatory task"
                      className="text-[#71717A] hover:text-[#18181B] dark:hover:text-white"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTracker(tracker._id)}
                      aria-label="Delete mandatory task"
                      className="text-[#A1A1AA] hover:text-red-500"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        );

      case 'dailyNote':
        return (
          <Card key="dailyNote">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#18181B] dark:text-[#F5F2EB]">
                Daily note
              </h2>
              <span className="text-[11px] font-medium text-[#71717A] dark:text-[#A1A1AA]">
                {noteStatus}
              </span>
            </div>
            <textarea
              rows={3}
              value={noteDraft}
              onChange={handleNoteChange}
              placeholder={`Jot a quick note or highlight for ${selectedDate}...`}
              className="w-full resize-none rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm leading-relaxed text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
            />
          </Card>
        );

      case 'reminders':
        return (
          <Card key="reminders">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#18181B] dark:text-[#F5F2EB]">
                Reminders
              </h2>
              <button
                type="button"
                onClick={() => setReminderModalOpen(true)}
                aria-label="Add reminder"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#18181B] text-white transition hover:opacity-90 dark:bg-[#F5F2EB] dark:text-[#18181B]"
              >
                <Plus size={14} />
              </button>
            </div>
            <p className="mb-3 text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
              Stays across days until you check it off.
            </p>

            {reminders.length === 0 ? (
              <p className="py-2 text-xs text-[#71717A] dark:text-[#A1A1AA]">All caught up.</p>
            ) : (
              <div className="divide-y divide-[#E5E0D8] dark:divide-[#2A2A2A]">
                {reminders.map((rem) => (
                  <div
                    key={rem._id}
                    className="group flex items-center gap-2.5 py-2.5 first:pt-1 last:pb-1"
                  >
                    <CircleCheckbox
                      checked={rem.completed}
                      onChange={() => handleToggleReminder(rem._id)}
                      label={`Complete ${rem.text}`}
                    />
                    <span
                      className={`flex-1 text-sm ${
                        rem.completed
                          ? 'text-[#71717A] line-through'
                          : 'text-[#18181B] dark:text-[#F5F2EB]'
                      }`}
                    >
                      {rem.text}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteReminder(rem._id)}
                      aria-label="Delete reminder"
                      className="opacity-0 transition group-hover:opacity-100 text-[#A1A1AA] hover:text-red-500"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        );

      case 'comingUp':
        return (
          <Card key="comingUp">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#18181B] dark:text-[#F5F2EB]">
                Coming up
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('calendar')}
                className="text-xs font-semibold text-[#18181B] hover:underline dark:text-[#F5F2EB]"
              >
                Calendar
              </button>
            </div>

            {upcomingEvents.length === 0 ? (
              <p className="py-3 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                No upcoming events in the next 7 days.
              </p>
            ) : (
              <div className="divide-y divide-[#E5E0D8] dark:divide-[#2A2A2A]">
                {upcomingEvents.slice(0, 5).map((ev) => (
                  <div key={ev._id} className="flex items-start gap-2.5 py-2.5 first:pt-1 last:pb-1">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#3B82F6]" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#18181B] dark:text-[#F5F2EB]">
                        {ev.title}
                      </p>
                      <p className="tabular-nums text-xs text-[#71717A] dark:text-[#A1A1AA]">
                        {ev.date === selectedDate ? 'Today' : ev.date}
                        {ev.time ? ` · ${ev.time}` : ''}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        );

      case 'water':
        return (
          <Card key="water">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#18181B] dark:text-[#F5F2EB]">
                Water
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSetWater(dailyLog.waterGlasses - 1)}
                  aria-label="Decrease water"
                  className="flex h-6 w-6 items-center justify-center rounded-full border border-[#E8E4DC] text-[#52525B] hover:bg-[#FAF8F4] dark:border-[#2E2E2E] dark:text-[#A1A1AA] dark:hover:bg-[#262626]"
                >
                  <Minus size={12} />
                </button>
                <span className="tabular-nums rounded-full border border-[#E8E4DC] bg-[#FAF8F4] px-2.5 py-0.5 text-xs font-medium text-[#18181B] dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]">
                  {dailyLog.waterGlasses} of {waterGoal}
                </span>
                <button
                  type="button"
                  onClick={() => handleSetWater(dailyLog.waterGlasses + 1)}
                  aria-label="Increase water"
                  className="flex h-6 w-6 items-center justify-center rounded-full border border-[#E8E4DC] text-[#52525B] hover:bg-[#FAF8F4] dark:border-[#2E2E2E] dark:text-[#A1A1AA] dark:hover:bg-[#262626]"
                >
                  <Plus size={12} />
                </button>
              </div>
            </div>

            <div
              className="grid gap-1.5"
              style={{ gridTemplateColumns: `repeat(${Math.min(waterGoal, 8)}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: waterGoal }, (_, idx) => {
                const filled = idx < dailyLog.waterGlasses;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      handleSetWater(idx + 1 === dailyLog.waterGlasses ? idx : idx + 1)
                    }
                    aria-label={`Set ${idx + 1} glasses of water`}
                    className={`flex h-9 items-center justify-center rounded-xl border transition-all ${
                      filled
                        ? 'border-[#3B82F6] bg-[#3B82F6] text-white shadow-sm'
                        : 'border-[#E8E4DC] bg-[#FAF8F4] text-[#71717A] hover:border-[#3B82F6]/50 dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#A1A1AA]'
                    }`}
                  >
                    <Droplets size={15} />
                  </button>
                );
              })}
            </div>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Horizontal Week Strip + Customize Action */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectDate(addDays(selectedDate, -7))}
              aria-label="Previous week"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E4DC] bg-white text-[#18181B] transition hover:bg-[#FAF8F4] dark:border-[#2E2E2E] dark:bg-[#1E1E1E] dark:text-[#F5F2EB]"
            >
              <ChevronLeft size={15} />
            </button>
            <span className="tabular-nums text-sm font-semibold text-[#18181B] dark:text-[#F5F2EB]">
              {weekRangeLabel}
            </span>
            <button
              type="button"
              onClick={() => onSelectDate(addDays(selectedDate, 7))}
              aria-label="Next week"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E4DC] bg-white text-[#18181B] transition hover:bg-[#FAF8F4] dark:border-[#2E2E2E] dark:bg-[#1E1E1E] dark:text-[#F5F2EB]"
            >
              <ChevronRight size={15} />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <PillButton
              onClick={() => onSelectDate(getTodayString())}
              className="px-3.5 py-1.5 text-xs"
            >
              Jump to today
            </PillButton>
            <PillButton
              onClick={() => openCustomizeModal('widgets')}
              className="px-3.5 py-1.5 text-xs"
            >
              <SlidersHorizontal size={13} /> Customize
            </PillButton>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2.5">
          {weekDays.map((day) => {
            const isSelected = day.dateString === selectedDate;
            return (
              <button
                key={day.dateString}
                type="button"
                onClick={() => onSelectDate(day.dateString)}
                className={`flex items-center justify-center gap-2.5 rounded-2xl border px-2 py-2.5 transition-all duration-150 ${
                  isSelected
                    ? 'border-[#18181B] bg-[#18181B] text-white shadow-sm dark:border-[#F5F2EB] dark:bg-[#F5F2EB] dark:text-[#18181B]'
                    : 'border-[#E8E4DC] bg-white text-[#18181B] shadow-paper hover:border-[#D4CFC5] dark:border-[#2E2E2E] dark:bg-[#1E1E1E] dark:text-[#F5F2EB] dark:hover:border-[#444]'
                }`}
              >
                <span
                  className={`text-[11px] font-semibold tracking-wider ${
                    isSelected
                      ? 'text-white/75 dark:text-[#18181B]/75'
                      : 'text-[#71717A] dark:text-[#A1A1AA]'
                  }`}
                >
                  {day.dayShort}
                </span>
                <span
                  className={`tabular-nums flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
                    isSelected
                      ? 'bg-white text-[#18181B] dark:bg-[#18181B] dark:text-[#F5F2EB]'
                      : 'text-[#18181B] dark:text-[#F5F2EB]'
                  }`}
                >
                  {day.dayNum}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Customizable 3-Column Bento Command Center */}
      <div
        className={`grid grid-cols-1 gap-4 ${
          columns.length === 1
            ? 'lg:grid-cols-1'
            : columns.length === 2
            ? 'lg:grid-cols-2'
            : 'lg:grid-cols-12'
        }`}
      >
        {columns.map((col) => {
          const spanClass =
            columns.length === 3
              ? col.colNum === 1
                ? 'lg:col-span-4'
                : col.colNum === 2
                ? 'lg:col-span-4'
                : 'lg:col-span-4'
              : '';

          return (
            <div key={col.colNum} className={`${spanClass} flex flex-col gap-4`}>
              {col.items.map((w) => renderWidget(w.id))}
            </div>
          );
        })}
      </div>

      {/* Add/Edit Schedule Modal */}
      <Modal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        title={editingScheduleId ? 'Edit schedule block' : 'Add schedule block'}
        subtitle={`Date: ${selectedDate}`}
      >
        <form onSubmit={handleSaveSchedule} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#71717A]">Time</label>
            <input
              type="text"
              placeholder="e.g. 2:30 pm"
              value={scheduleForm.time}
              onChange={(e) => setScheduleForm({ ...scheduleForm, time: e.target.value })}
              className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#71717A]">Title</label>
            <input
              type="text"
              placeholder="Deep focus session"
              value={scheduleForm.title}
              onChange={(e) => setScheduleForm({ ...scheduleForm, title: e.target.value })}
              className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#71717A]">
              Notes (optional)
            </label>
            <input
              type="text"
              placeholder="Subtitle or location"
              value={scheduleForm.subtitle}
              onChange={(e) => setScheduleForm({ ...scheduleForm, subtitle: e.target.value })}
              className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <PillButton onClick={() => setScheduleModalOpen(false)} className="px-4 py-2">
              Cancel
            </PillButton>
            <PillButton type="submit" variant="solid" className="px-4 py-2">
              {editingScheduleId ? 'Save changes' : 'Add block'}
            </PillButton>
          </div>
        </form>
      </Modal>

      {/* Add/Edit Task To Do Modal */}
      <Modal
        open={todoModalOpen}
        onClose={() => setTodoModalOpen(false)}
        title={editingTodoId ? 'Edit task to do' : 'Add task to do'}
        subtitle={`For ${selectedDate}`}
      >
        <form onSubmit={handleSaveTodo} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#71717A]">Task</label>
            <input
              type="text"
              placeholder="e.g. Finish design review"
              value={todoForm.title}
              onChange={(e) => setTodoForm({ ...todoForm, title: e.target.value })}
              className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#71717A]">Priority</label>
            <div className="flex gap-2">
              {PRIORITY_OPTIONS.map((p) => (
                <PillButton
                  key={p}
                  active={todoForm.priority === p}
                  onClick={() => setTodoForm({ ...todoForm, priority: p })}
                  className="px-3.5 py-1.5 text-xs"
                >
                  {p}
                </PillButton>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <PillButton onClick={() => setTodoModalOpen(false)} className="px-4 py-2">
              Cancel
            </PillButton>
            <PillButton type="submit" variant="solid" className="px-4 py-2">
              {editingTodoId ? 'Save task' : 'Add task'}
            </PillButton>
          </div>
        </form>
      </Modal>

      {/* Add/Edit Mandatory Task Modal */}
      <Modal
        open={mandatoryModalOpen}
        onClose={() => setMandatoryModalOpen(false)}
        title={editingTrackerId ? 'Edit mandatory task' : 'Add mandatory task'}
        subtitle={`Applies to ${selectedDate}`}
      >
        <form onSubmit={handleSaveMandatory} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#71717A]">Task name</label>
            <input
              type="text"
              placeholder="e.g. Omega-3"
              value={trackerForm.title}
              onChange={(e) => setTrackerForm({ ...trackerForm, title: e.target.value })}
              className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#71717A]">
              Sub-label (optional)
            </label>
            <input
              type="text"
              placeholder="e.g. 1000 mg with breakfast"
              value={trackerForm.subtitle}
              onChange={(e) => setTrackerForm({ ...trackerForm, subtitle: e.target.value })}
              className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <PillButton onClick={() => setMandatoryModalOpen(false)} className="px-4 py-2">
              Cancel
            </PillButton>
            <PillButton type="submit" variant="solid" className="px-4 py-2">
              {editingTrackerId ? 'Save changes' : 'Add task'}
            </PillButton>
          </div>
        </form>
      </Modal>

      {/* Add Reminder Modal */}
      <Modal
        open={reminderModalOpen}
        onClose={() => setReminderModalOpen(false)}
        title="Add carryover reminder"
      >
        <form onSubmit={handleCreateReminder} className="space-y-3">
          <input
            type="text"
            placeholder="e.g. Send tax documents"
            value={reminderText}
            onChange={(e) => setReminderText(e.target.value)}
            className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <PillButton onClick={() => setReminderModalOpen(false)} className="px-4 py-2">
              Cancel
            </PillButton>
            <PillButton type="submit" variant="solid" className="px-4 py-2">
              Save reminder
            </PillButton>
          </div>
        </form>
      </Modal>

      {/* Customize Today Modal */}
      <Modal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title="Customize Today"
        subtitle="Show/hide cards, move columns, and set your daily mandatory tasks."
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          {/* Sub-tabs */}
          <div className="flex gap-2 border-b border-[#E5E0D8] pb-3 dark:border-[#2A2A2A]">
            <PillButton
              active={customizeTab === 'widgets'}
              onClick={() => setCustomizeTab('widgets')}
              className="px-3.5 py-1.5 text-xs"
            >
              Cards &amp; Layout
            </PillButton>
            <PillButton
              active={customizeTab === 'mandatory'}
              onClick={() => setCustomizeTab('mandatory')}
              className="px-3.5 py-1.5 text-xs"
            >
              Mandatory Task Defaults
            </PillButton>
          </div>

          {customizeTab === 'widgets' ? (
            <div className="space-y-3">
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {draftWidgets.map((w) => (
                  <div
                    key={w.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 dark:border-[#2E2E2E] dark:bg-[#262626]"
                  >
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => toggleDraftWidgetVisibility(w.id)}
                        className={`flex h-7 w-7 items-center justify-center rounded-full border transition ${
                          w.visible
                            ? 'border-[#18181B] bg-[#18181B] text-white dark:border-[#F5F2EB] dark:bg-[#F5F2EB] dark:text-[#18181B]'
                            : 'border-[#D4CFC5] text-[#71717A] dark:border-[#444]'
                        }`}
                        title={w.visible ? 'Hide card' : 'Show card'}
                      >
                        {w.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                      </button>
                      <span
                        className={`text-sm font-medium ${
                          w.visible
                            ? 'text-[#18181B] dark:text-[#F5F2EB]'
                            : 'text-[#A1A1AA] line-through'
                        }`}
                      >
                        {w.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3].map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setDraftWidgetColumn(w.id, col)}
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold transition ${
                            w.column === col
                              ? 'bg-[#18181B] text-white dark:bg-[#F5F2EB] dark:text-[#18181B]'
                              : 'bg-white text-[#71717A] hover:text-[#18181B] dark:bg-[#1E1E1E] dark:text-[#A1A1AA]'
                          }`}
                        >
                          Col {col}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => moveDraftWidget(w.id, -1)}
                        title="Move up in column"
                        className="rounded-full p-1 text-[#71717A] hover:bg-white hover:text-[#18181B] dark:hover:bg-[#1E1E1E]"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveDraftWidget(w.id, 1)}
                        title="Move down in column"
                        className="rounded-full p-1 text-[#71717A] hover:bg-white hover:text-[#18181B] dark:hover:bg-[#1E1E1E]"
                      >
                        <ArrowDown size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2.5 dark:border-[#2E2E2E] dark:bg-[#262626]">
                <span className="text-xs font-medium text-[#18181B] dark:text-[#F5F2EB]">
                  Daily water goal (glasses)
                </span>
                <input
                  type="number"
                  min={1}
                  max={16}
                  value={draftWaterGoal}
                  onChange={(e) => setDraftWaterGoal(Number(e.target.value) || 8)}
                  className="tabular-nums w-16 rounded-lg border border-[#E8E4DC] bg-white px-2 py-1 text-center text-xs font-semibold text-[#18181B] dark:border-[#2E2E2E] dark:bg-[#1E1E1E] dark:text-[#F5F2EB]"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                These tasks populate today and future dates only. Past dates stay unchanged.
              </p>

              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {draftDefaults.map((task, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 dark:border-[#2E2E2E] dark:bg-[#262626]"
                  >
                    <input
                      type="text"
                      value={task.title}
                      onChange={(e) =>
                        setDraftDefaults((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, title: e.target.value } : item
                          )
                        )
                      }
                      className="flex-1 rounded-lg border border-transparent bg-transparent px-1.5 py-0.5 text-sm font-medium text-[#18181B] focus:border-[#E8E4DC] focus:bg-white focus:outline-none dark:text-[#F5F2EB] dark:focus:bg-[#1E1E1E]"
                    />
                    <input
                      type="text"
                      placeholder="Sub-label"
                      value={task.subtitle || ''}
                      onChange={(e) =>
                        setDraftDefaults((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, subtitle: e.target.value } : item
                          )
                        )
                      }
                      className="w-36 rounded-lg border border-transparent bg-transparent px-1.5 py-0.5 text-xs text-[#71717A] focus:border-[#E8E4DC] focus:bg-white focus:outline-none dark:text-[#A1A1AA] dark:focus:bg-[#1E1E1E]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraftDefaults((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-[#A1A1AA] hover:text-red-500"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>

              {/* Add new default mandatory task */}
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="New mandatory task"
                  value={newDefaultTask.title}
                  onChange={(e) =>
                    setNewDefaultTask({ ...newDefaultTask, title: e.target.value })
                  }
                  className="flex-1 rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-1.5 text-xs text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
                />
                <input
                  type="text"
                  placeholder="Sub-label"
                  value={newDefaultTask.subtitle}
                  onChange={(e) =>
                    setNewDefaultTask({ ...newDefaultTask, subtitle: e.target.value })
                  }
                  className="w-32 rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-1.5 text-xs text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
                />
                <PillButton onClick={handleAddDraftDefault} variant="solid" className="px-3 py-1.5 text-xs">
                  Add
                </PillButton>
              </div>

              {selectedDate >= getTodayString() ? (
                <label className="flex items-center gap-2 pt-1 text-xs font-medium text-[#18181B] dark:text-[#F5F2EB]">
                  <input
                    type="checkbox"
                    checked={applyDefaultsToday}
                    onChange={(e) => setApplyDefaultsToday(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#18181B]"
                  />
                  Also apply updated defaults to {selectedDate}
                </label>
              ) : (
                <p className="pt-1 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                  Default tasks are not applied to past dates.
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-[#E5E0D8] pt-3 dark:border-[#2A2A2A]">
            <button
              type="button"
              onClick={() => setDraftWidgets(FALLBACK_WIDGETS.map((w) => ({ ...w })))}
              className="text-xs font-medium text-[#71717A] hover:underline dark:text-[#A1A1AA]"
            >
              Reset layout
            </button>
            <div className="flex gap-2">
              <PillButton onClick={() => setCustomizeOpen(false)} className="px-4 py-1.5 text-xs">
                Cancel
              </PillButton>
              <PillButton onClick={handleSaveCustomize} variant="solid" className="px-4 py-1.5 text-xs">
                Save customization
              </PillButton>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
