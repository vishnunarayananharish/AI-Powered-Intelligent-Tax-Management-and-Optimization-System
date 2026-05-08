const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,

  role: {
    type: String,
    default: "user"
  },

  tax_regime: {
    type: String,
    default: "old"
  }
});

module.exports = mongoose.model("User", userSchema);