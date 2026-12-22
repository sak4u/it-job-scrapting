import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ collection: 'occupations', timestamps: true })
export class Occupation {
  @Prop({ required: true }) slug!: string;
  @Prop({ required: true }) name!: string;
  @Prop() category?: string;
  @Prop({ type: [String], default: [] }) aliases?: string[];
  @Prop({ type: [String], default: [] }) priorityTerms?: string[];
  @Prop() taxonomy?: string;
  @Prop({ type: String, default: null }) escoCode?: string;
  @Prop({ default: true }) isCustom?: boolean;
}

export type OccupationDocument = HydratedDocument<Occupation>;
export const OccupationSchema = SchemaFactory.createForClass(Occupation);
OccupationSchema.index({ slug: 1 }, { unique: true, name: 'uniq_occupation_slug' });
