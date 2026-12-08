import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    originalTitle: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    department: { type: String, required: true, trim: true }, // e.g. "University Institute of Engineering (UIE)"
    course: { type: String, required: true, trim: true },         // e.g. "Computer Science Engineering (CSE)"
    subject: { type: String, required: true, trim: true },        // User-typed subject name e.g. "Java Programming"
    type: { type: String, enum: ['notes', 'pyq'], required: true },
    fileFormat: { type: String, enum: ['pdf', 'jpg', 'png', 'webp'], required: true },
    cloudinaryPublicId: { type: String, required: true },
    cloudinaryResourceType: { type: String, enum: ['image', 'raw'], default: 'image' },
    fileSize: { type: Number, required: true },
    contentHash: { type: String, required: true },
    contributor: { type: ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['pending', 'published', 'rejected'], default: 'pending' },
    semester: { type: String, trim: true },
    academicYear: { type: String, trim: true },
    tags: { type: [String], default: [] },
    submittedAt: { type: Date, default: Date.now },
    publishedAt: { type: Date },
    moderator: { type: ObjectId, ref: 'User' },
    moderatedAt: { type: Date },
    rejectionReason: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

resourceSchema.index({ status: 1, type: 1, department: 1, course: 1, publishedAt: -1 });
resourceSchema.index({ status: 1, subject: 1 });
resourceSchema.index({ status: 1, submittedAt: -1 });
resourceSchema.index({ contributor: 1, submittedAt: -1 });
resourceSchema.index({ title: 1 });
resourceSchema.index({ contributor: 1, contentHash: 1 }, { unique: true });

export default mongoose.model('Resource', resourceSchema);