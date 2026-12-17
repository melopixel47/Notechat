const Note = require('../models/Note');

//bad data or id -> 400, anything else -> 500
const sendError = (res, error) => {
    const badInput = ['ValidationError', 'CastError'].includes(error.name);
    const statusCode = badInput ? 400 : 500;
    res.status(statusCode).json({ message: error.message }); 
};

//GET /api/notes -> Read all notes
const getNotes = async (req, res) => {
    try {
        const notes = await Note.find().sort({ createdAt: -1 });
        res.status(200).json(notes);
    } catch (error) {
        sendError(res, error);
    }
};

//GET /api/notes/:id -> Read one note
const getNote = async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);
        if (!note) {
            return res.status(404).json({ message: 'Note not found' });
        }
        res.status(200).json(note);
    } catch(error) {
        sendError(res, error);
    }
};

//POST /api/notes -> Create a new note
const createNote = async (req, res) => {
    try{
        const { title, body } = req.body || {};
        const note = await Note.create({ title, body });
        res.status(201).json(note);
    } catch (error) {
        sendError(res, error);
    }
};

//PUT /api/notes/:id -> Update
const updateNote = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, body } = req.body || {};
        const note = await Note.findByIdAndUpdate(
            id,
            { title, body },
            {
                new: true, runValidators: true
            }
        );
        if (!note) {
            return res.status(404).json({ message: 'Note not found' });
        }
        res.status(200).json(note);
    } catch (error) {
        sendError(res, error);
    }
};

//DELETE /api/notes/:id -> Delete
const deleteNote = async (req, res) => {
    try {
        const note = await Note.findByIdAndDelete(req.params.id);
        if (!note) {
            return res.status(404).json({ message: 'Note not found' });
        }
        res.status(200).json({ message: 'Note deleted successfully' });
    } catch (error) {
        sendError(res, error);
    }
};

module.exports = {
    getNotes,
    getNote,
    createNote,
    updateNote,
    deleteNote,
};