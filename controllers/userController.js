const db = require('../config/db');

exports.getProfile = async (req, res) => {
    const userId = req.user.id;
    
    try {
        const [users] = await db.execute(
            'SELECT id, full_name, email, phone_number FROM Users WHERE id = ?',
            [userId]
        );
        
        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        
        res.json(users[0]);
    } catch (error) {
        console.error('Error fetching profile:', error);
        res.status(500).json({ message: 'Error fetching profile', error: error.message });
    }
};

exports.getSubscription = async (req, res) => {
    const userId = req.user.id;
    
    try {
        const [subscriptions] = await db.execute(
            'SELECT plan_type, usage_count, last_reset_time FROM Subscriptions WHERE user_id = ?',
            [userId]
        );
        
        if (subscriptions.length === 0) {
            // Return default free subscription if not found
            return res.json({ 
                plan_type: 'free', 
                usage_count: 0, 
                last_reset_time: new Date().toISOString() 
            });
        }
        
        res.json(subscriptions[0]);
    } catch (error) {
        console.error('Error fetching subscription:', error);
        res.status(500).json({ message: 'Error fetching subscription', error: error.message });
    }
};
