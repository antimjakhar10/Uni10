const mongoose = require('mongoose');

const BillingInfoSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true, default: 'UNI10' },
    address: { type: String, default: '' },
    contactNumber: { type: String, default: '' },
    email: { type: String, default: '' },
    gstinNumber: { type: String, default: '' },
    logo: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('BillingInfo', BillingInfoSchema);
