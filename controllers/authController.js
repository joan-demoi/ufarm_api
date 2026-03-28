const db = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');  // ✅ AT THE TOP

// REGISTER FUNCTION
exports.register = async (req, res) => {
    const { full_name, email, password, phone_number } = req.body;

    try {
        const [existingUser] = await db.execute('SELECT * FROM Users WHERE email = ?', [email]);
        if (existingUser.length > 0) {
            return res.status(400).json({ message: "User already exists with this email." });
        }

        const salt = await bcrypt.genSalt(10);
        const password_hash = await bcrypt.hash(password, salt);

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const sql = `INSERT INTO Users (full_name, email, password_hash, phone_number, auth_provider, otp) 
                     VALUES (?, ?, ?, ?, 'Email', ?)`;

        await db.execute(sql, [full_name, email, password_hash, phone_number, otp]);

        console.log(`OTP for ${email}: ${otp}`);
        res.status(201).json({ message: "User registered successfully! Please verify your account." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error during registration." });
    }
};

// LOGIN FUNCTION
exports.login = async (req, res) => {
    const { email, password } = req.body;

    try {
        const [users] = await db.execute('SELECT * FROM Users WHERE email = ?', [email]);
        const user = users[0];  // ✅ CORRECT POSITION

        if (!user) {
            return res.status(400).json({ message: "Invalid email or password." });
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(400).json({ message: "Invalid email or password." });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email }, 
            process.env.JWT_SECRET, 
            { expiresIn: '1d' }
        );

        res.status(200).json({
            message: "Login successful!",
            token: token,
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email
            }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error during login." });
    }
};

// VERIFY OTP FUNCTION
exports.verifyOTP = async (req, res) => {
    const { email, otp } = req.body;

    try {
        const [users] = await db.execute('SELECT * FROM Users WHERE email = ?', [email]);
        
        if (users.length === 0) {
            return res.status(404).json({ message: "User not found." });
        }

        const user = users[0];

        if (user.otp !== otp) {
            return res.status(400).json({ message: "Invalid verification code." });
        }

        await db.execute('UPDATE Users SET otp = NULL WHERE email = ?', [email]);

        res.status(200).json({ message: "Account verified successfully!" });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error during verification." });
    }
};
// GOOGLE LOGIN FUNCTION
exports.googleLogin = async (req, res) => {
  const { full_name, email, google_id, picture } = req.body;
  try {
    // Check if user exists
    const [existingUsers] = await db.execute('SELECT * FROM Users WHERE email = ?', [email]);
    
    if (existingUsers.length > 0) {
      // User exists — log them in
      const user = existingUsers[0];
      const token = jwt.sign(
        { id: user.id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
      );
      return res.status(200).json({
        message: 'Login successful!',
        token,
        user: { id: user.id, full_name: user.full_name, email: user.email }
      });
    }

    // User doesn't exist — create account
    const sql = `INSERT INTO Users (full_name, email, auth_provider, is_verified)
                 VALUES (?, ?, 'Google', TRUE)`;
    const [result] = await db.execute(sql, [full_name, email]);

    const token = jwt.sign(
      { id: result.insertId, email },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    return res.status(201).json({
      message: 'Account created!',
      token,
      user: { id: result.insertId, full_name, email }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error during Google login.' });
  }
};