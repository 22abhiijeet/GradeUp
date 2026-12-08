import mongoose from 'mongoose';

const logSchema = new mongoose.Schema(
  {
    resource: { type: mongoose.Schema.Types.ObjectId, index: true }, // not a hard ref: survives permanent deletion
    resourceTitle: { type: String },
    moderator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, enum: ['edit', 'approve', 'reject', 'unpublish', 'delete'], required: true },
    before: { type: mongoose.Schema.Types.Mixed },
    after: { type: mongoose.Schema.Types.Mixed },
    reason: { type: String, maxlength: 500 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
logSchema.index({ resource: 1, createdAt: -1 });
logSchema.index({ createdAt: -1 });

export default mongoose.model('ModerationLog', logSchema);
