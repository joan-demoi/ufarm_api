const db = require('../config/db');

const checkSubscriptionLimit = async (req, res, next) => {
    const userId = req.user.id; // This comes from the 'protect' middleware above

    try {
        // 1. Query the Subscriptions table for this user
        const [sub] = await db.execute('SELECT plan_type, usage_count FROM Subscriptions WHERE user_id = ?', [userId]);

        if (sub.length > 0) {
            const { plan_type, usage_count } = sub;

            // 2. If the user is on the "Free" plan and has reached the limit (e.g., 5 AI chats)
            if (plan_type === 'Free' && usage_count >= 5) {
                return res.status(403).json({ 
                    message: "Free tier limit reached. Please upgrade to Premium or wait 24 hours." 
                });
            }
        }

        // 3. If they are within limits, let them proceed
        next();
    } catch (error) {
        res.status(500).json({ message: "Error checking subscription status." });
    }
};

module.exports = { checkSubscriptionLimit };