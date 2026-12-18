
import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: 3,
      maxlength: 100,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],

    status: {
      type: String,
      enum: ['active', 'completed', 'archived'],
      default: 'active',
    },

    startDate: {
      type: Date,
      default: Date.now,
    },

    dueDate: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Automatically include the project owner in the members list.
projectSchema.pre('validate', function () {
  if (this.owner && !this.members.some(
    (member) => member.equals(this.owner)
  )) {
    this.members.push(this.owner);
  }
});

const Project = mongoose.model('Project', projectSchema);

export default Project;
