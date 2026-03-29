const db = require('../config/db');

// GET all tasks for a user
exports.getTasks = async (req, res) => {
  try {
    const [tasks] = await db.execute(
      'SELECT * FROM CalendarTasks WHERE user_id = ? ORDER BY due_date ASC',
      [req.user.id]
    );
    res.status(200).json({ tasks });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error getting tasks.' });
  }
};

// CREATE a task
exports.addTask = async (req, res) => {
  const { title, description, crop, due_date, ai_generated } = req.body;
  try {
    const [result] = await db.execute(
      `INSERT INTO CalendarTasks (user_id, title, description, crop, due_date, ai_generated)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, title, description || null, crop || null, due_date, ai_generated || false]
    );
    const [newTask] = await db.execute(
      'SELECT * FROM CalendarTasks WHERE id = ?',
      [result.insertId]
    );
    res.status(201).json({ message: 'Task added!', task: newTask[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error adding task.' });
  }
};

// COMPLETE a task — removes from calendar and adds to journal
exports.completeTask = async (req, res) => {
  try {
    const [tasks] = await db.execute(
      'SELECT * FROM CalendarTasks WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (tasks.length === 0) {
      return res.status(404).json({ message: 'Task not found.' });
    }
    const task = tasks[0];

    // Mark task as completed
    await db.execute(
      'UPDATE CalendarTasks SET is_completed = TRUE, completed_at = NOW() WHERE id = ?',
      [req.params.id]
    );

    // Auto-add to journal
    await db.execute(
      `INSERT INTO JournalEntries (user_id, date, content, crop, ai_insight, from_calendar)
       VALUES (?, CURDATE(), ?, ?, ?, TRUE)`,
      [
        req.user.id,
        `Completed: ${task.title}. ${task.description || ''}`,
        task.crop,
        `🤖 AI: Task "${task.title}" completed on schedule. Calendar updated.`
      ]
    );

    res.status(200).json({ message: 'Task completed and added to journal!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error completing task.' });
  }
};

// RESCHEDULE a task
exports.rescheduleTask = async (req, res) => {
  const { due_date } = req.body;
  try {
    const [result] = await db.execute(
      'UPDATE CalendarTasks SET due_date = ? WHERE id = ? AND user_id = ?',
      [due_date, req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Task not found.' });
    }
    res.status(200).json({ message: 'Task rescheduled!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error rescheduling task.' });
  }
};

// DELETE a task
exports.deleteTask = async (req, res) => {
  try {
    await db.execute(
      'DELETE FROM CalendarTasks WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    res.status(200).json({ message: 'Task deleted.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error deleting task.' });
  }
};