import DailyLog from '../models/DailyLog.js';
import Reminder from '../models/Reminder.js';
import TodayConfig from '../models/TodayConfig.js';
import { getLocalDateString } from '../config/dateUtils.js';

const DEFAULT_WIDGETS = [
  { id: 'schedule', label: 'Daily Schedule', visible: true, column: 1, order: 1 },
  { id: 'dailyNote', label: 'Daily Note', visible: true, column: 1, order: 2 },
  { id: 'todos', label: 'Tasks To Do', visible: true, column: 2, order: 1 },
  { id: 'mandatory', label: 'Mandatory Tasks', visible: true, column: 2, order: 2 },
  { id: 'reminders', label: 'Reminders', visible: true, column: 3, order: 1 },
  { id: 'comingUp', label: 'Coming Up', visible: true, column: 3, order: 2 },
  { id: 'water', label: 'Water Tracker', visible: true, column: 3, order: 3 },
];

const parseTimeToMinutes = (timeStr = '') => {
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i);
  if (!match) return 9999;
  let hours = parseInt(match[1], 10);
  const mins = parseInt(match[2], 10);
  const meridiem = match[3]?.toLowerCase();
  if (meridiem === 'pm' && hours !== 12) hours += 12;
  if (meridiem === 'am' && hours === 12) hours = 0;
  return hours * 60 + mins;
};

const sortScheduleItems = (items = []) =>
  [...items].sort((a, b) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time));

const getOrCreateTodayConfig = async (userId) => {
  const filter = { userId, key: 'default' };
  const existing = await TodayConfig.findOne(filter);
  if (existing) return existing;

  try {
    return await TodayConfig.create({
      userId,
      key: 'default',
      widgets: DEFAULT_WIDGETS,
      defaultMandatoryTasks: [],
      waterGoal: 8,
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    const concurrentConfig = await TodayConfig.findOne(filter);
    if (concurrentConfig) return concurrentConfig;
    throw error;
  }
};

const getOrCreateDailyLog = async (userId, dateString) => {
  const filter = { userId, dateString };
  const existing = await DailyLog.findOne(filter);
  if (existing) return existing;

  const config = await getOrCreateTodayConfig(userId);
  const defaults = dateString >= getLocalDateString() ? config.defaultMandatoryTasks : [];
  try {
    return await DailyLog.create({
      userId,
      dateString,
      scheduleItems: [],
      todos: [],
      trackers: defaults.map((t) => ({
        title: t.title,
        subtitle: t.subtitle || '',
        completed: false,
      })),
      dailyNote: '',
      waterGlasses: 0,
      mood: null,
      energy: null,
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    const concurrentLog = await DailyLog.findOne(filter);
    if (concurrentLog) return concurrentLog;
    throw error;
  }
};

export const getTodayConfig = async (req, res, next) => {
  try {
    const config = await getOrCreateTodayConfig(req.user._id);
    res.json(config);
  } catch (err) {
    next(err);
  }
};

export const updateTodayConfig = async (req, res, next) => {
  try {
    const { widgets, defaultMandatoryTasks, waterGoal, applyDefaultsToDate } = req.body;
    if (applyDefaultsToDate && applyDefaultsToDate < getLocalDateString()) {
      return res.status(400).json({
        message: 'Default mandatory tasks can only be applied to today or a future date.',
      });
    }

    const config = await getOrCreateTodayConfig(req.user._id);

    if (Array.isArray(widgets)) {
      config.widgets = widgets;
    }
    if (Array.isArray(defaultMandatoryTasks)) {
      config.defaultMandatoryTasks = defaultMandatoryTasks
        .filter((t) => t.title?.trim())
        .map((t) => ({ title: t.title.trim(), subtitle: (t.subtitle || '').trim() }));
    }
    if (typeof waterGoal === 'number') {
      config.waterGoal = Math.max(1, Math.min(16, waterGoal));
    }

    await config.save();

    if (applyDefaultsToDate) {
      const log = await getOrCreateDailyLog(req.user._id, applyDefaultsToDate);
      const completedMap = new Map(
        log.trackers.map((t) => [t.title.toLowerCase(), Boolean(t.completed)])
      );
      log.trackers = config.defaultMandatoryTasks.map((t) => ({
        title: t.title,
        subtitle: t.subtitle || '',
        completed: completedMap.get(t.title.toLowerCase()) || false,
      }));
      await log.save();
    }

    res.json(config);
  } catch (err) {
    next(err);
  }
};

export const getDailyLog = async (req, res, next) => {
  try {
    const { date } = req.params;
    const log = await getOrCreateDailyLog(req.user._id, date);
    const data = log.toObject();
    data.scheduleItems = sortScheduleItems(data.scheduleItems);
    res.json(data);
  } catch (err) {
    next(err);
  }
};

export const updateDailyLog = async (req, res, next) => {
  try {
    const { date } = req.params;
    const { waterGlasses, mood, energy, dailyNote, scheduleItems, trackers, todos } = req.body;
    const log = await getOrCreateDailyLog(req.user._id, date);

    if (typeof waterGlasses === 'number') {
      log.waterGlasses = Math.max(0, Math.min(16, waterGlasses));
    }
    if (mood !== undefined) {
      log.mood = mood;
    }
    if (energy !== undefined) {
      log.energy = energy;
    }
    if (dailyNote !== undefined) {
      log.dailyNote = dailyNote;
    }
    if (Array.isArray(scheduleItems)) {
      log.scheduleItems = sortScheduleItems(scheduleItems);
    }
    if (Array.isArray(trackers)) {
      log.trackers = trackers;
    }
    if (Array.isArray(todos)) {
      log.todos = todos;
    }

    await log.save();
    const data = log.toObject();
    data.scheduleItems = sortScheduleItems(data.scheduleItems);
    res.json(data);
  } catch (err) {
    next(err);
  }
};

// Schedule items
export const addScheduleItem = async (req, res, next) => {
  try {
    const { date } = req.params;
    const { time, title, subtitle = '' } = req.body;
    if (!time || !title) {
      return res.status(400).json({ message: 'Time and title are required' });
    }
    const log = await getOrCreateDailyLog(req.user._id, date);
    log.scheduleItems.push({ time, title, subtitle, completed: false });
    log.scheduleItems = sortScheduleItems(log.scheduleItems);
    await log.save();
    res.status(201).json(log);
  } catch (err) {
    next(err);
  }
};

export const updateScheduleItem = async (req, res, next) => {
  try {
    const { date, itemId } = req.params;
    const { time, title, subtitle } = req.body;
    const log = await getOrCreateDailyLog(req.user._id, date);
    const item = log.scheduleItems.id(itemId);
    if (!item) return res.status(404).json({ message: 'Schedule item not found' });

    if (time !== undefined) item.time = time.trim();
    if (title !== undefined) item.title = title.trim();
    if (subtitle !== undefined) item.subtitle = subtitle.trim();
    log.scheduleItems = sortScheduleItems(log.scheduleItems);
    await log.save();

    const data = log.toObject();
    data.scheduleItems = sortScheduleItems(data.scheduleItems);
    res.json(data);
  } catch (err) {
    next(err);
  }
};

export const toggleScheduleItem = async (req, res, next) => {
  try {
    const { date, itemId } = req.params;
    const log = await getOrCreateDailyLog(req.user._id, date);
    const item = log.scheduleItems.id(itemId);
    if (!item) return res.status(404).json({ message: 'Schedule item not found' });
    item.completed = !item.completed;
    await log.save();
    const data = log.toObject();
    data.scheduleItems = sortScheduleItems(data.scheduleItems);
    res.json(data);
  } catch (err) {
    next(err);
  }
};

export const deleteScheduleItem = async (req, res, next) => {
  try {
    const { date, itemId } = req.params;
    const log = await getOrCreateDailyLog(req.user._id, date);
    log.scheduleItems.pull({ _id: itemId });
    await log.save();
    const data = log.toObject();
    data.scheduleItems = sortScheduleItems(data.scheduleItems);
    res.json(data);
  } catch (err) {
    next(err);
  }
};

// Tasks To Do (date-specific)
export const addTodoItem = async (req, res, next) => {
  try {
    const { date } = req.params;
    const { title, priority = 'Medium' } = req.body;
    if (!title?.trim()) return res.status(400).json({ message: 'Task title is required' });
    const log = await getOrCreateDailyLog(req.user._id, date);
    log.todos.push({ title: title.trim(), priority, completed: false });
    await log.save();
    const data = log.toObject();
    data.scheduleItems = sortScheduleItems(data.scheduleItems);
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
};

export const updateTodoItem = async (req, res, next) => {
  try {
    const { date, todoId } = req.params;
    const { title, priority } = req.body;
    const log = await getOrCreateDailyLog(req.user._id, date);
    const todo = log.todos.id(todoId);
    if (!todo) return res.status(404).json({ message: 'Task not found' });

    if (title !== undefined) todo.title = title.trim();
    if (priority !== undefined) todo.priority = priority;
    await log.save();

    const data = log.toObject();
    data.scheduleItems = sortScheduleItems(data.scheduleItems);
    res.json(data);
  } catch (err) {
    next(err);
  }
};

export const toggleTodoItem = async (req, res, next) => {
  try {
    const { date, todoId } = req.params;
    const log = await getOrCreateDailyLog(req.user._id, date);
    const todo = log.todos.id(todoId);
    if (!todo) return res.status(404).json({ message: 'Task not found' });
    todo.completed = !todo.completed;
    await log.save();
    const data = log.toObject();
    data.scheduleItems = sortScheduleItems(data.scheduleItems);
    res.json(data);
  } catch (err) {
    next(err);
  }
};

export const deleteTodoItem = async (req, res, next) => {
  try {
    const { date, todoId } = req.params;
    const log = await getOrCreateDailyLog(req.user._id, date);
    log.todos.pull({ _id: todoId });
    await log.save();
    const data = log.toObject();
    data.scheduleItems = sortScheduleItems(data.scheduleItems);
    res.json(data);
  } catch (err) {
    next(err);
  }
};

// Mandatory Tasks (daily trackers)
export const addTrackerItem = async (req, res, next) => {
  try {
    const { date } = req.params;
    const { title, subtitle = '' } = req.body;
    if (!title?.trim()) return res.status(400).json({ message: 'Task title is required' });
    const log = await getOrCreateDailyLog(req.user._id, date);
    log.trackers.push({ title: title.trim(), subtitle: subtitle.trim(), completed: false });
    await log.save();
    const data = log.toObject();
    data.scheduleItems = sortScheduleItems(data.scheduleItems);
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
};

export const updateTrackerItem = async (req, res, next) => {
  try {
    const { date, trackerId } = req.params;
    const { title, subtitle } = req.body;
    const log = await getOrCreateDailyLog(req.user._id, date);
    const tracker = log.trackers.id(trackerId);
    if (!tracker) return res.status(404).json({ message: 'Mandatory task not found' });
    if (title !== undefined) tracker.title = title.trim();
    if (subtitle !== undefined) tracker.subtitle = subtitle.trim();
    await log.save();
    const data = log.toObject();
    data.scheduleItems = sortScheduleItems(data.scheduleItems);
    res.json(data);
  } catch (err) {
    next(err);
  }
};

export const toggleTrackerItem = async (req, res, next) => {
  try {
    const { date, trackerId } = req.params;
    const log = await getOrCreateDailyLog(req.user._id, date);
    const tracker = log.trackers.id(trackerId);
    if (!tracker) return res.status(404).json({ message: 'Mandatory task not found' });
    tracker.completed = !tracker.completed;
    await log.save();
    const data = log.toObject();
    data.scheduleItems = sortScheduleItems(data.scheduleItems);
    res.json(data);
  } catch (err) {
    next(err);
  }
};

export const deleteTrackerItem = async (req, res, next) => {
  try {
    const { date, trackerId } = req.params;
    const log = await getOrCreateDailyLog(req.user._id, date);
    log.trackers.pull({ _id: trackerId });
    await log.save();
    const data = log.toObject();
    data.scheduleItems = sortScheduleItems(data.scheduleItems);
    res.json(data);
  } catch (err) {
    next(err);
  }
};

// Persistent Reminders (carry over across days until completed: true)
export const getReminders = async (req, res, next) => {
  try {
    const includeCompleted = req.query.includeCompleted === 'true';
    const filter = includeCompleted ? {} : { completed: false };
    const reminders = await Reminder.find({ userId: req.user._id, ...filter }).sort({
      createdAt: 1,
    });
    res.json(reminders);
  } catch (err) {
    next(err);
  }
};

export const createReminder = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text?.trim()) return res.status(400).json({ message: 'Reminder text is required' });
    const reminder = await Reminder.create({ userId: req.user._id, text: text.trim() });
    res.status(201).json(reminder);
  } catch (err) {
    next(err);
  }
};

export const toggleReminder = async (req, res, next) => {
  try {
    const reminder = await Reminder.findOne({ _id: req.params.id, userId: req.user._id });
    if (!reminder) return res.status(404).json({ message: 'Reminder not found' });
    reminder.completed = !reminder.completed;
    reminder.completedAt = reminder.completed ? new Date() : null;
    await reminder.save();
    res.json(reminder);
  } catch (err) {
    next(err);
  }
};

export const deleteReminder = async (req, res, next) => {
  try {
    await Reminder.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
};
