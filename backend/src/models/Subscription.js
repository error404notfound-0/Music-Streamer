import mongoose from 'mongoose';

/** Catalogue of purchasable plans, shared with the Premium page. */
export const PLANS = {
  free: { name: 'Free', price: 0, months: 0 },
  premium_monthly: { name: 'Premium Monthly', price: 9.99, months: 1 },
  premium_yearly: { name: 'Premium Yearly', price: 99.99, months: 12 },
  family: { name: 'Family', price: 14.99, months: 1 },
};

const subscriptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    plan: { type: String, enum: Object.keys(PLANS), required: true },
    status: {
      type: String,
      enum: ['active', 'cancelled', 'expired'],
      default: 'active',
      index: true,
    },
    price: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'USD' },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date, required: true },
    /**
     * No real payment provider is wired up. These fields exist so a Stripe/Razorpay
     * webhook can populate them later without a schema change.
     */
    paymentProvider: { type: String, enum: ['mock', 'stripe', 'razorpay'], default: 'mock' },
    paymentId: { type: String, default: '' },
    autoRenew: { type: Boolean, default: false },
  },
  { timestamps: true }
);

subscriptionSchema.index({ user: 1, status: 1 });

subscriptionSchema.virtual('isActive').get(function isActive() {
  return this.status === 'active' && this.endDate > new Date();
});

export default mongoose.model('Subscription', subscriptionSchema);
