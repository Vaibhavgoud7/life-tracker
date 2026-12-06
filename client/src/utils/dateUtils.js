// Timezone-safe YYYY-MM-DD helpers using local calendar dates

export const toDateString = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const parseDateString = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (dateStr, delta) => {
  const dt = parseDateString(dateStr);
  dt.setDate(dt.getDate() + delta);
  return toDateString(dt);
};

// Returns Monday..Sunday array of { dateString, dayShort, dayLong, dayNum, monthShort }
export const getWeekDays = (anchorDateStr) => {
  const anchor = parseDateString(anchorDateStr);
  const jsDay = anchor.getDay(); // 0=Sun..6=Sat
  const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() + diffToMonday);

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return {
      dateString: toDateString(d),
      dayShort: d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase(),
      dayLong: d.toLocaleDateString('en-US', { weekday: 'long' }),
      dayNum: d.getDate(),
      monthShort: d.toLocaleDateString('en-US', { month: 'short' }),
    };
  });
};

export const formatWeekRangeLabel = (weekDays) => {
  if (!weekDays.length) return '';
  const first = weekDays[0];
  const last = weekDays[6];
  return `${first.monthShort} ${first.dayNum} – ${last.monthShort} ${last.dayNum}`;
};

export const formatMonthTitle = (monthKey) => {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1, 1);
  return dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};

export const shiftMonthKey = (monthKey, delta) => {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1 + delta, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
};

export const getMonthGridCells = (monthKey) => {
  const [y, m] = monthKey.split('-').map(Number);
  const firstDay = new Date(y, m - 1, 1);
  const daysInMonth = new Date(y, m, 0).getDate();
  const jsDay = firstDay.getDay(); // 0=Sun..6=Sat
  const leadingEmpty = jsDay === 0 ? 6 : jsDay - 1; // Monday start

  const cells = [];
  for (let i = 0; i < leadingEmpty; i += 1) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const dateString = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, dateString });
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
};

export const getTodayString = () => toDateString(new Date());
