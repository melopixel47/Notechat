const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// POST /api/auth/register
const register = async (req, res) => {
    try{
        const {name, email, password} = req.body;
        const user = await User.create({name, email, password});
        res.status(201).json({message: 'User registered successfully', user});
    }catch (error) {
        res.status(400).json({message: 'Error registering user', error: error.message});
    }
};

// POST /api/auth/login
const login = async (req, res) => {
    try{
        const {email, password} = req.body || {};
        if (!email || !password) {
            return res.status(400).json({message: 'Email and password are required'});
        }
        const user = await User.findOne({email: email.toLowerCase()});
        const passwordOk = user && (await bcrypt.compare(password, user.password));

        if (!passwordOk) {
            return res.status(401).json({message: 'Invalid email or password'});
        }

        const token = jwt.sign({id:user._id, name:user.name}, 
            process.env.JWT_SECRET, 
            {expiresIn: '1h'}
        );

        res.status(200).json({message: 'Login successful', token, user});
}catch (error) {
    res.status(500).json({message: 'Error logging in', error: error.message});
  }
};

module.exports = {
    register,
    login
};
