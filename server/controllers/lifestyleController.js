import LifeRule from '../models/LifeRule.js';

// Personal Life Rules
export const getRules = async (req, res, next) => {
  try {
    const rules = await LifeRule.find({ userId: req.user._id }).sort({ order: 1, createdAt: 1 });
    res.json(rules);
  } catch (err) {
    next(err);
  }
};

export const createRule = async (req, res, next) => {
  try {
    const { category = 'GENERAL', title, description } = req.body;
    if (!title?.trim() || !description?.trim()) {
      return res.status(400).json({ message: 'Title and description are required' });
    }
    const count = await LifeRule.countDocuments({ userId: req.user._id });
    const rule = await LifeRule.create({
      userId: req.user._id,
      category: category.trim().toUpperCase() || 'GENERAL',
      title: title.trim(),
      description: description.trim(),
      order: count,
    });
    res.status(201).json(rule);
  } catch (err) {
    next(err);
  }
};

export const updateRule = async (req, res, next) => {
  try {
    const { category, title, description } = req.body;
    const rule = await LifeRule.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      {
        ...(category !== undefined && { category: category.trim().toUpperCase() }),
        ...(title !== undefined && { title: title.trim() }),
        ...(description !== undefined && { description: description.trim() }),
      },
      { new: true, runValidators: true }
    );
    if (!rule) return res.status(404).json({ message: 'Rule not found' });
    res.json(rule);
  } catch (err) {
    next(err);
  }
};

export const deleteRule = async (req, res, next) => {
  try {
    await LifeRule.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
};
