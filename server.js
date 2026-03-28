const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
// Load environment variables FIRST before anything else
dotenv.config();

const app = express();

// Middleware
app.use(express.json());
app.use(cors());
// Make uploads folder public
app.use('/uploads', express.static('uploads'));

// IMPORT ROUTES
const authRoutes = require('./routes/authRoutes');
const weatherRoutes = require('./routes/weatherRoutes');
const journalRoutes = require('./routes/journalRoutes');
const calendarRoutes = require('./routes/calendarRoutes');
const aiRoutes = require('./routes/aiRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const userRoutes = require('./routes/userRoutes');

// USE ROUTES
app.use('/api/auth', authRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/journal', journalRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/user', userRoutes);

// Basic route for testing
app.get('/', (req, res) => {
    res.send('Welcome to the uFarm API. The backend is running!');
});

// Start the server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server is live on http://localhost:${PORT}`);
});