const mongoose = require('mongoose')

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, default: '', maxlength: 500 },
  dueAt: { type: String, default: '' },
  priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date, default: null },
}, {
  timestamps: true,
  versionKey: false,
  toJSON: { transform(_doc, ret) { ret.id = ret._id.toString(); delete ret._id; return ret } },
})

taskSchema.index({ completed: 1, createdAt: -1 })
module.exports = mongoose.model('Task', taskSchema)
