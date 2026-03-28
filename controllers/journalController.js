const db = require('../config/db');
const PDFDocument = require('pdfkit');

exports.createEntry = async (req, res) => {
    const { entry_type, content } = req.body;
    const userId = req.user.id;
    const image_url = req.file ? `/uploads/${req.file.filename}` : null;

    try {
        const sql = `INSERT INTO Farm_Journal (user_id, entry_type, content, image_url)
                     VALUES (?, ?, ?, ?)`;
        await db.execute(sql, [userId, entry_type, content, image_url]);
        res.status(201).json({ message: "Journal entry saved successfully!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error saving journal entry." });
    }
};

exports.generateReport = async (req, res) => {
    const userId = req.user.id;

    try {
        const [entries] = await db.execute(
            'SELECT entry_type, content, timestamp FROM Farm_Journal WHERE user_id = ? ORDER BY timestamp DESC',
            [userId]
        );

        const doc = new PDFDocument();

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename=farm_report.pdf');

        doc.pipe(res);

        doc.fontSize(20).text('uFarm - My Farm Journal Report', { align: 'center' });
        doc.moveDown();

        if (entries.length === 0) {
            doc.fontSize(12).text('No journal entries found.', { align: 'center' });
        } else {
            entries.forEach(entry => {
                doc.fontSize(12).text(
                    `[${new Date(entry.timestamp).toDateString()}] - ${entry.entry_type.toUpperCase()}`
                );
                doc.fontSize(10).text(entry.content);
                doc.moveDown();
            });
        }

        doc.end();
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error generating the PDF report." });
    }
};
// Add this function to get all journal entries
exports.getEntries = async (req, res) => {
    const userId = req.user.id;
    
    try {
        const [entries] = await db.execute(
            'SELECT id, entry_type, content, image_url, timestamp FROM Farm_Journal WHERE user_id = ? ORDER BY timestamp DESC',
            [userId]
        );
        res.json(entries);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error fetching journal entries." });
    }
};