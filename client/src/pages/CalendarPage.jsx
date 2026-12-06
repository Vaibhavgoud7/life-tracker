import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Plus, Star, Trash2 } from 'lucide-react';
import Card from '../components/ui/Card';
import Modal from '../components/ui/Modal';
import PillButton from '../components/ui/PillButton';
import { calendarApi } from '../services/api';
import {
  formatMonthTitle,
  getMonthGridCells,
  getTodayString,
  shiftMonthKey,
} from '../utils/dateUtils';

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TAG_OPTIONS = ['Personal', 'Work', 'Health', 'Social', 'Milestone'];

export default function CalendarPage({ onJumpToDay }) {
  const todayStr = getTodayString();
  const [monthKey, setMonthKey] = useState(todayStr.slice(0, 7));
  const [events, setEvents] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [form, setForm] = useState({
    title: '',
    date: todayStr,
    time: '',
    tag: 'Personal',
    isHighlight: false,
    notes: '',
  });

  const cells = useMemo(() => getMonthGridCells(monthKey), [monthKey]);

  const loadEvents = useCallback(async () => {
    try {
      const data = await calendarApi.list({ month: monthKey });
      setEvents(data);
    } catch {
      // handled by SyncContext
    }
  }, [monthKey]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const eventsByDate = useMemo(() => {
    const map = {};
    for (const ev of events) {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    }
    return map;
  }, [events]);

  const highlights = useMemo(() => events.filter((e) => e.isHighlight), [events]);

  const openNewModal = (dateStr = `${monthKey}-01`) => {
    setEditingEvent(null);
    setForm({
      title: '',
      date: dateStr,
      time: '',
      tag: 'Personal',
      isHighlight: false,
      notes: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (ev, e) => {
    e.stopPropagation();
    setEditingEvent(ev);
    setForm({
      title: ev.title,
      date: ev.date,
      time: ev.time || '',
      tag: ev.tag || 'Personal',
      isHighlight: Boolean(ev.isHighlight),
      notes: ev.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (editingEvent) {
      const updated = await calendarApi.update(editingEvent._id, form);
      setEvents((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
    } else {
      const created = await calendarApi.create(form);
      if (created.date.startsWith(monthKey)) {
        setEvents((prev) => [...prev, created].sort((a, b) => a.date.localeCompare(b.date)));
      }
    }
    setModalOpen(false);
  };

  const handleDelete = async () => {
    if (!editingEvent) return;
    await calendarApi.remove(editingEvent._id);
    setEvents((prev) => prev.filter((item) => item._id !== editingEvent._id));
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMonthKey(shiftMonthKey(monthKey, -1))}
            aria-label="Previous month"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E4DC] bg-white text-[#18181B] transition hover:bg-[#FAF8F4] dark:border-[#2E2E2E] dark:bg-[#1E1E1E] dark:text-[#F5F2EB]"
          >
            <ChevronLeft size={16} />
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-[#18181B] dark:text-[#F5F2EB]">
            {formatMonthTitle(monthKey)}
          </h1>
          <button
            type="button"
            onClick={() => setMonthKey(shiftMonthKey(monthKey, 1))}
            aria-label="Next month"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E4DC] bg-white text-[#18181B] transition hover:bg-[#FAF8F4] dark:border-[#2E2E2E] dark:bg-[#1E1E1E] dark:text-[#F5F2EB]"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <PillButton
            onClick={() => setMonthKey(todayStr.slice(0, 7))}
            className="px-4 py-1.5 text-xs"
          >
            This month
          </PillButton>
          <PillButton
            variant="solid"
            onClick={() => openNewModal(todayStr)}
            className="px-4 py-1.5 text-xs"
          >
            <Plus size={14} /> event
          </PillButton>
        </div>
      </div>

      {/* 7-Column Monthly Grid */}
      <Card padding="p-0" className="overflow-hidden">
        <div className="grid grid-cols-7 border-b border-[#E5E0D8] bg-[#FAF8F4] dark:border-[#2A2A2A] dark:bg-[#181818]">
          {WEEKDAY_HEADERS.map((day) => (
            <div
              key={day}
              className="py-3 text-center text-xs font-semibold text-[#71717A] dark:text-[#A1A1AA]"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {cells.map((cell, idx) => {
            if (!cell) {
              return (
                <div
                  key={`empty-${idx}`}
                  className="min-h-[112px] border-b border-r border-[#E5E0D8] bg-[#FAF8F4]/50 dark:border-[#2A2A2A] dark:bg-[#161616]/50"
                />
              );
            }

            const isToday = cell.dateString === todayStr;
            const dayEvents = eventsByDate[cell.dateString] || [];

            return (
              <div
                key={cell.dateString}
                onClick={() => openNewModal(cell.dateString)}
                className="group min-h-[112px] cursor-pointer border-b border-r border-[#E5E0D8] bg-white p-2.5 transition hover:bg-[#FAF8F4] dark:border-[#2A2A2A] dark:bg-[#1E1E1E] dark:hover:bg-[#252525]"
              >
                <div className="mb-1.5 flex items-center justify-between">
                  <span
                    className={`tabular-nums flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                      isToday
                        ? 'bg-[#18181B] text-white dark:bg-[#F5F2EB] dark:text-[#18181B]'
                        : 'text-[#18181B] dark:text-[#F5F2EB]'
                    }`}
                  >
                    {cell.day}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onJumpToDay(cell.dateString);
                    }}
                    title="Open in Today view"
                    className="opacity-0 transition group-hover:opacity-100 rounded-full p-1 text-[#71717A] hover:bg-[#EDE9E0] hover:text-[#18181B] dark:hover:bg-[#333] dark:hover:text-white"
                  >
                    <ArrowUpRight size={13} />
                  </button>
                </div>

                <div className="space-y-1">
                  {dayEvents.map((ev) => (
                    <button
                      key={ev._id}
                      type="button"
                      onClick={(e) => openEditModal(ev, e)}
                      className="flex w-full items-center gap-1.5 rounded-lg border border-[#E8E4DC] bg-[#F5F2EB] px-2 py-1 text-left text-[11px] font-medium text-[#18181B] transition hover:border-[#18181B]/40 dark:border-[#333] dark:bg-[#2A2A2A] dark:text-[#F5F2EB]"
                    >
                      {ev.isHighlight && (
                        <Star size={10} className="shrink-0 fill-[#F59E0B] text-[#F59E0B]" />
                      )}
                      <span className="truncate">
                        {ev.title}
                        {ev.time ? ` · ${ev.time}` : ''}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Bottom Highlights Bar */}
      <Card className="flex flex-wrap items-center justify-between gap-3 py-4">
        <div className="flex items-center gap-2">
          <Star size={15} className="fill-[#F59E0B] text-[#F59E0B]" />
          <span className="text-sm font-semibold text-[#18181B] dark:text-[#F5F2EB]">
            This month&apos;s highlights
          </span>
        </div>

        {highlights.length === 0 ? (
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
            Star an event when adding or editing to pin key milestones here.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {highlights.map((h) => (
              <button
                key={h._id}
                type="button"
                onClick={(e) => openEditModal(h, e)}
                className="inline-flex items-center gap-2 rounded-full border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-1 text-xs font-medium text-[#18181B] transition hover:border-[#18181B] dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
              >
                <span className="tabular-nums font-semibold text-[#F59E0B]">
                  {h.date.slice(5)}
                </span>
                <span>{h.title}</span>
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Add/Edit Event Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEvent ? 'Edit event' : 'Add calendar event'}
        subtitle={`Selected date: ${form.date}`}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#71717A]">Title</label>
            <input
              type="text"
              placeholder="Team meeting"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#71717A]">Date</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#71717A]">Time</label>
              <input
                type="text"
                placeholder="10:30 am"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#71717A]">Tag</label>
            <div className="flex flex-wrap gap-1.5">
              {TAG_OPTIONS.map((tag) => (
                <PillButton
                  key={tag}
                  active={form.tag === tag}
                  onClick={() => setForm({ ...form, tag })}
                  className="px-3 py-1 text-xs"
                >
                  {tag}
                </PillButton>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 pt-1 text-xs font-medium text-[#18181B] dark:text-[#F5F2EB]">
            <input
              type="checkbox"
              checked={form.isHighlight}
              onChange={(e) => setForm({ ...form, isHighlight: e.target.checked })}
              className="h-4 w-4 rounded border-[#E8E4DC] accent-[#18181B]"
            />
            Pin to &ldquo;This month&apos;s highlights&rdquo;
          </label>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex items-center gap-2">
              <PillButton
                onClick={() => {
                  setModalOpen(false);
                  onJumpToDay(form.date);
                }}
                className="px-3 py-1.5 text-xs"
              >
                Open Today view
              </PillButton>
              {editingEvent && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <Trash2 size={13} /> Delete
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <PillButton onClick={() => setModalOpen(false)} className="px-4 py-1.5 text-xs">
                Cancel
              </PillButton>
              <PillButton type="submit" variant="solid" className="px-4 py-1.5 text-xs">
                {editingEvent ? 'Save changes' : 'Add event'}
              </PillButton>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
