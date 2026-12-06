import { Router } from 'express';
import {
  getTodayConfig,
  updateTodayConfig,
  getDailyLog,
  updateDailyLog,
  addScheduleItem,
  updateScheduleItem,
  toggleScheduleItem,
  deleteScheduleItem,
  addTodoItem,
  updateTodoItem,
  toggleTodoItem,
  deleteTodoItem,
  addTrackerItem,
  updateTrackerItem,
  toggleTrackerItem,
  deleteTrackerItem,
  getReminders,
  createReminder,
  toggleReminder,
  deleteReminder,
} from '../controllers/dailyController.js';

const router = Router();

// Today Config & Reminders (must precede /:date)
router.get('/config', getTodayConfig);
router.put('/config', updateTodayConfig);

router.get('/reminders', getReminders);
router.post('/reminders', createReminder);
router.patch('/reminders/:id/toggle', toggleReminder);
router.delete('/reminders/:id', deleteReminder);

// Daily Logs
router.get('/:date', getDailyLog);
router.put('/:date', updateDailyLog);

// Schedule items
router.post('/:date/schedule', addScheduleItem);
router.put('/:date/schedule/:itemId', updateScheduleItem);
router.patch('/:date/schedule/:itemId/toggle', toggleScheduleItem);
router.delete('/:date/schedule/:itemId', deleteScheduleItem);

// Tasks To Do
router.post('/:date/todos', addTodoItem);
router.put('/:date/todos/:todoId', updateTodoItem);
router.patch('/:date/todos/:todoId/toggle', toggleTodoItem);
router.delete('/:date/todos/:todoId', deleteTodoItem);

// Mandatory Tasks (Trackers)
router.post('/:date/trackers', addTrackerItem);
router.put('/:date/trackers/:trackerId', updateTrackerItem);
router.patch('/:date/trackers/:trackerId/toggle', toggleTrackerItem);
router.delete('/:date/trackers/:trackerId', deleteTrackerItem);

export default router;
