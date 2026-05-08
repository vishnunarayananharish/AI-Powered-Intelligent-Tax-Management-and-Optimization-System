const mongoose = require('mongoose');

const taxSchema = new mongoose.Schema({
    user_id: String,
    totalIncome: Number,
    totalExpense: Number,
    taxableIncome: Number,
    tax: Number,
    year: Number
});

module.exports = mongoose.model('TaxRecord', taxSchema, 'taxrecords');