import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export const MASTER_DATA_TYPES = [
  'religion',
  'community',
  'city',
  'mother_tongue',
  'education',
  'profession',
  'lifestyle_tag',
] as const;

export type MasterDataType = (typeof MASTER_DATA_TYPES)[number];

export interface IMasterData extends Document {
  _id: Types.ObjectId;
  type: MasterDataType;
  value: string;
  isActive: boolean;
  sortOrder: number;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const masterDataSchema = new Schema<IMasterData>(
  {
    type: {
      type: String,
      enum: MASTER_DATA_TYPES,
      required: true,
    },
    value: {
      type: String,
      required: true,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

masterDataSchema.index({ type: 1, isDeleted: 1, isActive: 1, sortOrder: 1 });
masterDataSchema.index(
  { type: 1, value: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

export const MasterData: Model<IMasterData> =
  mongoose.models.MasterData ?? mongoose.model<IMasterData>('MasterData', masterDataSchema);
