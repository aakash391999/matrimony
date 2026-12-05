import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export const INTEREST_STATUSES = ['sent', 'mutual', 'declined', 'withdrawn'] as const;
export type InterestStatus = (typeof INTEREST_STATUSES)[number];

export interface IInterest extends Document {
  _id: Types.ObjectId;
  senderId: Types.ObjectId;
  receiverId: Types.ObjectId;
  status: InterestStatus;
  createdAt: Date;
  updatedAt: Date;
}

const interestSchema = new Schema<IInterest>(
  {
    senderId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    receiverId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: INTEREST_STATUSES,
      default: 'sent',
    },
  },
  {
    timestamps: true,
  }
);

interestSchema.index({ senderId: 1, receiverId: 1 }, { unique: true });

export const Interest: Model<IInterest> =
  mongoose.models.Interest ?? mongoose.model<IInterest>('Interest', interestSchema);
