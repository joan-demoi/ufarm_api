const db = require('../config/db');
const bcrypt = require('bcrypt');

// GET user profile
exports.getProfile = async (req, res) => {
  try {
    const [users] = await db.execute(
      'SELECT id, full_name, email, phone_number, farm_size, location, crops, role, created_at FROM Users WHERE id = ?',
      [req.user.id]
    );
    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }
    res.status(200).json({ user: users[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error getting profile.' });
  }
};

// UPDATE user profile
exports.updateProfile = async (req, res) => {
  const { full_name, phone_number, farm_size, location, crops } = req.body;
  try {
    await db.execute(
      `UPDATE Users SET 
        full_name = COALESCE(?, full_name),
        phone_number = COALESCE(?, phone_number),
        farm_size = COALESCE(?, farm_size),
        location = COALESCE(?, location),
        crops = COALESCE(?, crops)
       WHERE id = ?`,
      [full_name, phone_number, farm_size, location, crops, req.user.id]
    );
    const [updated] = await db.execute(
      'SELECT id, full_name, email, phone_number, farm_size, location, crops, role FROM Users WHERE id = ?',
      [req.user.id]
    );
    res.status(200).json({ message: 'Profile updated!', user: updated[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error updating profile.' });
  }
};

// CHANGE password with OTP verification
exports.requestOTP = async (req, res) => {
  try {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await db.execute('UPDATE Users SET otp = ? WHERE id = ?', [otp, req.user.id]);
    console.log(`OTP for user ${req.user.id}: ${otp}`);
    res.status(200).json({ message: 'OTP sent successfully.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error sending OTP.' });
  }
};

exports.changePassword = async (req, res) => {
  const { otp, new_password } = req.body;
  try {
    const [users] = await db.execute(
      'SELECT * FROM Users WHERE id = ?',
      [req.user.id]
    );
    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }
    const user = users[0];
    if (user.otp !== otp) {
      return res.status(400).json({ message: 'Invalid OTP code.' });
    }
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(new_password, salt);
    await db.execute(
      'UPDATE Users SET password_hash = ?, otp = NULL WHERE id = ?',
      [password_hash, req.user.id]
    );
    res.status(200).json({ message: 'Password changed successfully!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error changing password.' });
  }
};

// GET subscription status
exports.getSubscription = async (req, res) => {
  try {
    const [subs] = await db.execute(
      'SELECT * FROM Subscriptions WHERE user_id = ?',
      [req.user.id]
    );
    if (subs.length === 0) {
      return res.status(200).json({ plan: 'free', status: 'inactive' });
    }
    res.status(200).json(subs[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error getting subscription.' });
  }
};