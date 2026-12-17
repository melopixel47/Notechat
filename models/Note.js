const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, 'Please add a title for the note'],
            trim: true,
        },
        body: {
            type: String,
            default: '',
        }
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model('Note', noteSchema);