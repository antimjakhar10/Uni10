const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 1,
      maxlength: 20,
    },
    discount: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
    },
    offerText: {
      type: String,
    },
    description: {
      type: String,
    },
    termsAndConditions: {
      type: String,
    },
    expiryDate: {
      type: Date,
      required: true,
    },
    usedBy: [
      {
        userId: mongoose.Schema.Types.ObjectId,
        usedAt: { type: Date, default: Date.now },
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

couponSchema.index({ code: 1, isActive: 1 });

module.exports = mongoose.model('Coupon', couponSchema);
