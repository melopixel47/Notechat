require('dotenv').config(); //must in the first line

const express = require('express');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const noteRoutes = require('./routes/noteRoutes');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(express.json());

app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});

//serve the static files from the frontend (public) folder
app.use(express.static('public')); 

app.get('/api/hello', (req, res) => {
    res.send({message: 'Hello The server is running!'});
});

app.use('/api/auth', authRoutes);
app.use('/api/notes', noteRoutes);

//No route matched
app.use((req, res, next) => {
    res.status(404).send({message: 'Route not found'});
});

//Start the server only after the db connection is established
connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
   });
});
