const jwt = require('jsonwebtoken');  // Add this at the very top

const protect = (req, res, next) => {
    let token;
    
    // DEBUG: Log what's coming in
    console.log('Full authorization header:', req.headers.authorization);

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            console.log('Token extracted:', token.substring(0, 50) + '...'); // Log first 50 chars
            
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            console.log('Token verified for user:', decoded.id);
            
            req.user = decoded;
            next();
        } catch (error) {
            console.error('Token verification error:', error.message);
            res.status(401).json({ message: "Not authorized, token failed." });
        }
    } else {
        console.log('No Bearer token found');
        res.status(401).json({ message: "Not authorized, no token provided." });
    }
};

module.exports = { protect };