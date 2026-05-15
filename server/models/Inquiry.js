const mongoose = require('mongoose');

const InquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    subject: { type: String, required: true },
    message: { type: String, required: true },
    contact_method: { type: String, required: true, enum: ['Email', 'Phone', 'WhatsApp'] },
    source: { type: String, default: 'website-contact' },
    status: { type: String, enum: ['pending', 'in_progress', 'resolved', 'closed'], default: 'pending' },
    submitted_at: { type: Date, default: Date.now },
    notes: { type: String },
  },
  { timestamps: true }
);

InquirySchema.index({ status: 1 });
InquirySchema.index({ submitted_at: -1 });

module.exports = mongoose.model('Inquiry', InquirySchema);
