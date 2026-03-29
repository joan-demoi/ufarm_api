const db = require('../config/db');

// GET all journal entries for a user
exports.getEntries = async (req, res) => {
  try {
    const [entries] = await db.execute(
      'SELECT * FROM JournalEntries WHERE user_id = ? ORDER BY date DESC',
      [req.user.id]
    );
    res.status(200).json({ entries });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error getting entries.' });
  }
};

// CREATE a journal entry
exports.createEntry = async (req, res) => {
  const { date, content, crop, photo_url, voice_duration, ai_insight, from_calendar } = req.body;
  try {
    const [result] = await db.execute(
      `INSERT INTO JournalEntries 
       (user_id, date, content, crop, photo_url, voice_duration, ai_insight, from_calendar)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, date, content, crop, photo_url || null, voice_duration || null, ai_insight || null, from_calendar || false]
    );
    const [newEntry] = await db.execute(
      'SELECT * FROM JournalEntries WHERE id = ?',
      [result.insertId]
    );
    res.status(201).json({ message: 'Entry saved!', entry: newEntry[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error creating entry.' });
  }
};

// DELETE a journal entry
exports.deleteEntry = async (req, res) => {
  try {
    const [result] = await db.execute(
      'DELETE FROM JournalEntries WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Entry not found.' });
    }
    res.status(200).json({ message: 'Entry deleted.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error deleting entry.' });
  }
};

// GET seasonal report data
exports.getReport = async (req, res) => {
  try {
    const [entries] = await db.execute(
      'SELECT * FROM JournalEntries WHERE user_id = ? ORDER BY date DESC',
      [req.user.id]
    );
    const [tasks] = await db.execute(
      'SELECT * FROM CalendarTasks WHERE user_id = ? AND is_completed = TRUE',
      [req.user.id]
    );
    const crops = [...new Set(entries.map(e => e.crop).filter(Boolean))];
    res.status(200).json({
      total_entries: entries.length,
      crops_monitored: crops.join(', ') || 'None',
      activities_completed: tasks.length,
      entries,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error generating report.' });
  }
};