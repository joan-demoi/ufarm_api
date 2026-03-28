const db = require('../config/db');

// Get all tasks for the user
exports.getTasks = async (req, res) => {
    const userId = req.user.id;
    
    try {
        const [tasks] = await db.execute(
            "SELECT id, task_name, scheduled_date, is_completed FROM Crop_Calendar WHERE user_id = ? ORDER BY scheduled_date ASC",
            [userId]
        );
        res.json(tasks);
    } catch (error) {
        console.error("Error fetching tasks:", error);
        res.status(500).json({ message: "Error fetching tasks", error: error.message });
    }
};

// Add a new task
exports.addTask = async (req, res) => {
    const { task_name, scheduled_date } = req.body;
    const userId = req.user.id;
    
    try {
        const sql = "INSERT INTO Crop_Calendar (user_id, task_name, scheduled_date, is_completed) VALUES (?, ?, ?, ?)";
        const [result] = await db.execute(sql, [userId, task_name, scheduled_date, false]);
        res.status(201).json({ 
            id: result.insertId, 
            message: "Task added successfully" 
        });
    } catch (error) {
        console.error("Error adding task:", error);
        res.status(500).json({ message: "Error adding task", error: error.message });
    }
};

// Mark task as completed and add to journal
exports.completeTask = async (req, res) => {
    const taskId = req.params.id;
    const userId = req.user.id;
    
    try {
        const [tasks] = await db.execute(
            "SELECT task_name FROM Crop_Calendar WHERE id = ? AND user_id = ?",
            [taskId, userId]
        );
        
        if (tasks.length === 0) {
            return res.status(404).json({ message: "Task not found" });
        }
        
        await db.execute(
            "UPDATE Crop_Calendar SET is_completed = true WHERE id = ?",
            [taskId]
        );
        
        const journalEntry = `Completed task: ${tasks[0].task_name}`;
        await db.execute(
            "INSERT INTO Farm_Journal (user_id, entry_type, content) VALUES (?, ?, ?)",
            [userId, "text", journalEntry]
        );
        
        res.json({ message: "Task completed and added to journal" });
    } catch (error) {
        console.error("Error completing task:", error);
        res.status(500).json({ message: "Error completing task", error: error.message });
    }
};

// Delete a task
exports.deleteTask = async (req, res) => {
    const taskId = req.params.id;
    const userId = req.user.id;
    
    try {
        const [result] = await db.execute(
            "DELETE FROM Crop_Calendar WHERE id = ? AND user_id = ?",
            [taskId, userId]
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Task not found" });
        }
        
        res.json({ message: "Task deleted successfully" });
    } catch (error) {
        console.error("Error deleting task:", error);
        res.status(500).json({ message: "Error deleting task", error: error.message });
    }
};