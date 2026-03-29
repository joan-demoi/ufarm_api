const db = require('../config/db');

const PLANS = {
  basic: { amount: 10000, days: 30, name: 'Basic Plan' },
  pro: { amount: 20000, days: 30, name: 'Pro Plan' },
  enterprise: { amount: 50000, days: 30, name: 'Enterprise Plan' },
};

// GET subscription plans
exports.getPlans = async (req, res) => {
  try {
    res.status(200).json({
      plans: [
        {
          id: 'basic',
          name: 'Basic',
          amount: 10000,
          currency: 'UGX',
          duration: 'per month',
          color: '#10B981',
          features: [
            'Unlimited AI prompts',
            'AI Crop Advice',
            'Weather alerts',
          ],
        },
        {
          id: 'pro',
          name: 'Pro',
          amount: 20000,
          currency: 'UGX',
          duration: 'per month',
          color: '#3B82F6',
          popular: true,
          features: [
            'Unlimited uploads',
            'Unlimited prompts',
            'Advanced AI Diagnosis',
            'Priority Support',
          ],
        },
        {
          id: 'enterprise',
          name: 'Enterprise',
          amount: 50000,
          currency: 'UGX',
          duration: 'per month',
          color: '#8B5CF6',
          features: [
            'Everything in Pro',
            'Farm Management Tools',
            'Custom Reports',
            'Dedicated AI Assistant',
          ],
        },
      ],
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error getting plans.' });
  }
};

// INITIATE payment
exports.initiatePayment = async (req, res) => {
  const { plan, payment_method, phone_number } = req.body;
  try {
    const selectedPlan = PLANS[plan];
    if (!selectedPlan) {
      return res.status(400).json({ message: 'Invalid plan selected.' });
    }

    await db.execute(
      `INSERT INTO Subscriptions (user_id, plan, payment_method, phone_number, amount, status)
       VALUES (?, ?, ?, ?, ?, 'pending')
       ON DUPLICATE KEY UPDATE
       plan = VALUES(plan),
       payment_method = VALUES(payment_method),
       phone_number = VALUES(phone_number),
       amount = VALUES(amount),
       status = 'pending'`,
      [req.user.id, plan, payment_method, phone_number || null, selectedPlan.amount]
    );

    if (payment_method === 'mtn' || payment_method === 'airtel') {
      console.log(`USSD prompt sent to ${phone_number} for UGX ${selectedPlan.amount}`);
      return res.status(200).json({
        message: `USSD prompt sent to ${phone_number}. Dial *165# and enter your PIN to complete.`,
        ussd_code: payment_method === 'mtn' ? '*165#' : '*185#',
        amount: selectedPlan.amount,
        plan: selectedPlan.name,
      });
    }

    if (payment_method === 'visa') {
      return res.status(200).json({
        message: 'Card payment initiated. Processing...',
        amount: selectedPlan.amount,
        plan: selectedPlan.name,
      });
    }

    res.status(400).json({ message: 'Invalid payment method.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error initiating payment.' });
  }
};

// CONFIRM payment
exports.confirmPayment = async (req, res) => {
  const { plan } = req.body;
  try {
    const selectedPlan = PLANS[plan];
    if (!selectedPlan) {
      return res.status(400).json({ message: 'Invalid plan.' });
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + selectedPlan.days);

    await db.execute(
      `UPDATE Subscriptions SET status = 'active', expires_at = ?
       WHERE user_id = ?`,
      [expiresAt.toISOString(), req.user.id]
    );

    res.status(200).json({
      message: `Payment confirmed! Welcome to ${selectedPlan.name}! 🎉`,
      expires_at: expiresAt,
      plan: selectedPlan.name,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error confirming payment.' });
  }
};