const db = require('../config/db');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const FREE_DAILY_PROMPTS = 5;
const FREE_DAILY_UPLOADS = 2;

// Check and update AI usage
async function checkUsage(userId) {
  const today = new Date().toISOString().split('T')[0];
  const [rows] = await db.execute(
    'SELECT * FROM AIUsage WHERE user_id = ? AND usage_date = ?',
    [userId, today]
  );
  if (rows.length === 0) {
    await db.execute(
      'INSERT INTO AIUsage (user_id, usage_date, prompts_used, uploads_used) VALUES (?, ?, 0, 0)',
      [userId, today]
    );
    return { prompts_used: 0, uploads_used: 0 };
  }
  return rows[0];
}

async function incrementPrompts(userId) {
  const today = new Date().toISOString().split('T')[0];
  await db.execute(
    'UPDATE AIUsage SET prompts_used = prompts_used + 1 WHERE user_id = ? AND usage_date = ?',
    [userId, today]
  );
}

async function incrementUploads(userId) {
  const today = new Date().toISOString().split('T')[0];
  await db.execute(
    'UPDATE AIUsage SET uploads_used = uploads_used + 1 WHERE user_id = ? AND usage_date = ?',
    [userId, today]
  );
}

async function isPremium(userId) {
  const [subs] = await db.execute(
    "SELECT * FROM Subscriptions WHERE user_id = ? AND status = 'active' AND expires_at > NOW()",
    [userId]
  );
  return subs.length > 0;
}

// GET usage stats
exports.getUsage = async (req, res) => {
  try {
    const usage = await checkUsage(req.user.id);
    const premium = await isPremium(req.user.id);
    res.status(200).json({
      prompts_used: usage.prompts_used,
      uploads_used: usage.uploads_used,
      prompts_left: premium ? 999 : Math.max(0, FREE_DAILY_PROMPTS - usage.prompts_used),
      uploads_left: premium ? 999 : Math.max(0, FREE_DAILY_UPLOADS - usage.uploads_used),
      is_premium: premium,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error getting usage.' });
  }
};

// CHAT with AI
exports.chat = async (req, res) => {
  const { message } = req.body;
  try {
    const usage = await checkUsage(req.user.id);
    const premium = await isPremium(req.user.id);

    if (!premium && usage.prompts_used >= FREE_DAILY_PROMPTS) {
      return res.status(429).json({
        message: 'Daily limit reached. Upgrade to Premium or wait 24 hours.',
        limit_reached: true,
      });
    }

    // Get user journal entries for context
    const [entries] = await db.execute(
      'SELECT content, crop, date FROM JournalEntries WHERE user_id = ? ORDER BY date DESC LIMIT 5',
      [req.user.id]
    );

    const journalContext = entries.length > 0
      ? `\n\nFarmer's recent journal entries:\n${entries.map(e => `- ${e.date} (${e.crop}): ${e.content}`).join('\n')}`
      : '';

    const systemPrompt = `You are U-Farm AI, an expert agronomic assistant for farmers in Uganda and East Africa. 
You provide accurate, practical farming advice based on local conditions.
You can diagnose crop diseases, recommend treatments, suggest planting schedules, and give fertilizer advice.
Always give specific, actionable recommendations.
When relevant, suggest updating the farm calendar with specific dates.
${journalContext}`;

    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    const result = await model.generateContent(`${systemPrompt}\n\nFarmer's question: ${message}`);
    const response = result.response.text();

    await incrementPrompts(req.user.id);

    // Auto-generate calendar tasks from AI response
    const calendarKeywords = ['plant', 'fertilize', 'water', 'harvest', 'weed', 'spray', 'apply'];
    const shouldAddTask = calendarKeywords.some(k => message.toLowerCase().includes(k) || response.toLowerCase().includes(k));

    if (shouldAddTask) {
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 3);
      await db.execute(
        `INSERT INTO CalendarTasks (user_id, title, description, due_date, ai_generated)
         VALUES (?, ?, ?, ?, TRUE)`,
        [
          req.user.id,
          `AI Recommendation: ${message.substring(0, 50)}`,
          response.substring(0, 200),
          dueDate.toISOString().split('T')[0],
        ]
      );
    }

    res.status(200).json({ response, is_online: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error getting AI response.' });
  }
};

// ANALYSE image
exports.analyseImage = async (req, res) => {
  const { image_base64, mime_type, question } = req.body;
  try {
    const usage = await checkUsage(req.user.id);
    const premium = await isPremium(req.user.id);

    if (!premium && usage.uploads_used >= FREE_DAILY_UPLOADS) {
      return res.status(429).json({
        message: 'Daily upload limit reached. Upgrade to Premium.',
        limit_reached: true,
      });
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-pro-vision' });

    const prompt = question ||
      'Analyse this crop/plant image. Identify any diseases, deficiencies, or issues. Provide specific treatment recommendations suitable for farmers in Uganda/East Africa.';

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: image_base64,
          mimeType: mime_type || 'image/jpeg',
        },
      },
    ]);

    const response = result.response.text();
    await incrementUploads(req.user.id);
    await incrementPrompts(req.user.id);

    res.status(200).json({ response, is_online: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error analysing image.' });
  }
};

// GENERATE calendar tasks from journal
exports.generateCalendarTasks = async (req, res) => {
  try {
    const [entries] = await db.execute(
      'SELECT * FROM JournalEntries WHERE user_id = ? ORDER BY date DESC LIMIT 10',
      [req.user.id]
    );

    if (entries.length === 0) {
      return res.status(200).json({ message: 'No journal entries to generate tasks from.' });
    }

    const journalSummary = entries.map(e =>
      `${e.date} (${e.crop}): ${e.content}`
    ).join('\n');

    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    const prompt = `Based on these farmer journal entries, generate 3-5 upcoming farm calendar tasks with specific dates.
Return ONLY a JSON array like this:
[{"title": "task name", "description": "details", "crop": "crop name", "due_date": "YYYY-MM-DD"}]

Journal entries:
${journalSummary}`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    // Parse JSON from response
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      return res.status(200).json({ message: 'Could not generate tasks.' });
    }

    const tasks = JSON.parse(jsonMatch[0]);

    // Save tasks to database
    for (const task of tasks) {
      await db.execute(
        `INSERT INTO CalendarTasks (user_id, title, description, crop, due_date, ai_generated)
         VALUES (?, ?, ?, ?, ?, TRUE)`,
        [req.user.id, task.title, task.description, task.crop, task.due_date]
      );
    }

    res.status(200).json({ message: `${tasks.length} tasks generated!`, tasks });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error generating tasks.' });
  }
};