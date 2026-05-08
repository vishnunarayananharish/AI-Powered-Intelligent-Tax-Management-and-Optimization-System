const mongoose = require('mongoose');

const incomeSchema = new mongoose.Schema({
    user_id: String,
    source: String,
    amount: Number,
    date: String
});

module.exports = mongoose.model('Income', incomeSchema, 'income');