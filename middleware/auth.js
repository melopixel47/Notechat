const jwt = require('jsonwebtoken');

//only let's the request proceed if he has a valid token
const protect = (req, res, next) => {
    //The header looks like: Authorization: Bearer <token>
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) {
        return res.status(401).json({message: 'Access denied. please log in.'});
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        res.status(401).json({message: 'Invalid or expired token.'});
    }
};

module.exports = protect;