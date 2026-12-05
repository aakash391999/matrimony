import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export interface IConversation extends Document {
  _id: Types.ObjectId;
  participants: Types.ObjectId[];
  unreadCounts: Map<string, number>;
  lastMessageAt?: Date;
  lastMessageText?: string;
  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema = new Schema<IConversation>(
  {
    participants: {
      type: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],
      required: true,
      validate: {
        validator: (value: Types.ObjectId[]): boolean => value.length === 2,
        message: 'A 1-on-1 conversation must have exactly 2 participants',
      },
    },
    unreadCounts: {
      type: Map,
      of: Number,
      default: () => new Map<string, number>(),
    },
    lastMessageAt: {
      type: Date,
    },
    lastMessageText: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

conversationSchema.index({ participants: 1 });
conversationSchema.index({ lastMessageAt: -1 });

export const Conversation: Model<IConversation> =
  mongoose.models.Conversation ??
  mongoose.model<IConversation>('Conversation', conversationSchema);
