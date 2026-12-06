import CalendarEvent from '../models/CalendarEvent.js';

export const getCalendarEvents = async (req, res, next) => {
  try {
    const { month, from, to } = req.query;
    const filter = { userId: req.user._id };

    if (month) {
      filter.date = { $regex: `^${month}` };
    } else if (from && to) {
      filter.date = { $gte: from, $lte: to };
    }

    const events = await CalendarEvent.find(filter).sort({ date: 1, time: 1 });
    res.json(events);
  } catch (err) {
    next(err);
  }
};

export const createCalendarEvent = async (req, res, next) => {
  try {
    const { title, date, time = '', tag = 'Personal', isHighlight = false, notes = '' } = req.body;
    if (!title?.trim() || !date) {
      return res.status(400).json({ message: 'Title and date are required' });
    }
    const event = await CalendarEvent.create({
      userId: req.user._id,
      title: title.trim(),
      date,
      time: time.trim(),
      tag,
      isHighlight: Boolean(isHighlight),
      notes: notes.trim(),
    });
    res.status(201).json(event);
  } catch (err) {
    next(err);
  }
};

export const updateCalendarEvent = async (req, res, next) => {
  try {
    const updates = {};
    const body = req.body || {};
    for (const field of ['title', 'date', 'time', 'tag', 'isHighlight', 'notes']) {
      if (body[field] !== undefined) updates[field] = body[field];
    }
    const updated = await CalendarEvent.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      updates,
      {
        new: true,
        runValidators: true,
      }
    );
    if (!updated) return res.status(404).json({ message: 'Event not found' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
};

export const deleteCalendarEvent = async (req, res, next) => {
  try {
    await CalendarEvent.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
};
