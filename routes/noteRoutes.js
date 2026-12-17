const express = require('express');
const protect = require('../middleware/auth');

const { 
    getNotes, 
    getNote, 
    createNote, 
    updateNote, 
    deleteNote 
} = require('../controllers/noteController');

const router = express.Router();

//Public: anyone can read notes
router.get('/', getNotes);
router.get('/:id', getNote);

//Protected: only authenticated users can create, update, or delete notes
router.post('/', protect, createNote);
router.put('/:id', protect, updateNote);
router.delete('/:id', protect, deleteNote);

module.exports = router;