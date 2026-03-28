const db = require('../config/db');
// In a real app, you would import your gateway SDK here (e.g., const Flutterwave = require('flutterwave-node-v3');)

exports.initiatePayment = async (req, res) => {
    const { phoneNumber, amount, planType } = req.body;
    const userId = req.user.id; // From our auth middleware

    try {
        // 1. In a real scenario, you would call the Gateway API here to trigger the STK Push
        console.log(`Triggering STK Push for ${phoneNumber} for ${amount} UGX...`);

        // 2. Once the gateway confirms success, you update the user's subscription
        const sql = `UPDATE Subscriptions 
                     SET plan_type = ?, usage_count = 0, last_reset_time = CURRENT_TIMESTAMP 
                     WHERE user_id = ?`;
        
        await db.execute(sql, [planType, userId]);

        res.status(200).json({ 
            message: "Payment initiated! Please check your phone for the PIN prompt." 
        });
    } catch (error) {
        res.status(500).json({ message: "Payment gateway is currently unavailable." });
    }
};