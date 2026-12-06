import Note from '../models/Note.js';

const buildPreview = (html = '') =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);

export const getNotes = async (req, res, next) => {
  try {
    const notes = await Note.find({ userId: req.user._id }).sort({ updatedAt: -1 });
    res.json(notes);
  } catch (err) {
    next(err);
  }
};

export const createNote = async (req, res, next) => {
  try {
    const { title = 'Untitled page', content = '', dateString } = req.body;
    const note = await Note.create({
      userId: req.user._id,
      title: title.trim() || 'Untitled page',
      content,
      plainPreview: buildPreview(content),
      dateString: dateString || new Date().toISOString().slice(0, 10),
      updatedAt: new Date(),
    });
    res.status(201).json(note);
  } catch (err) {
    next(err);
  }
};

export const updateNote = async (req, res, next) => {
  try {
    const { title, content, dateString } = req.body;
    const updates = { updatedAt: new Date() };
    if (title !== undefined) updates.title = title.trim() || 'Untitled page';
    if (content !== undefined) {
      updates.content = content;
      updates.plainPreview = buildPreview(content);
    }
    if (dateString !== undefined) updates.dateString = dateString;

    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      updates,
      { new: true }
    );
    if (!note) return res.status(404).json({ message: 'Note not found' });
    res.json(note);
  } catch (err) {
    next(err);
  }
};

export const deleteNote = async (req, res, next) => {
  try {
    await Note.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
};
