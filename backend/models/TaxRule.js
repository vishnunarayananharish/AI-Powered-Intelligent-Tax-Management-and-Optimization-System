const mongoose = require('mongoose');

const taxRuleSchema = new mongoose.Schema({
  regime: { type: String, enum: ["old", "new"], required: true },
  min: Number,
  max: Number,
  rate: Number,     
  baseTax: Number   
});

module.exports = mongoose.model("TaxRule", taxRuleSchema);