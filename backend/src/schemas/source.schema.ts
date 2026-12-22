import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ collection: 'sources', timestamps: true })
export class Source {
  @Prop({ required: true }) id!: string;
  @Prop() name!: string;
  @Prop({ type: String, default: null }) baseUrl?: string;
  @Prop({ type: String, default: null }) feedUrl?: string;
  @Prop({ type: String, default: null }) robotsUrl?: string;
  @Prop({ type: String, default: null }) termsUrl?: string;
  @Prop() type?: string;
  @Prop() complianceStatus?: string;
  @Prop({ default: false }) automatedCollectionAllowed?: boolean;
  @Prop({ default: false }) requiresReview?: boolean;
  @Prop() lastReviewed?: string;
  @Prop() notes?: string;
  @Prop({ default: false }) enabled?: boolean;
  @Prop({ type: Date, default: null }) lastRunAt?: Date;
  @Prop() lastStatus?: string;
  @Prop({ type: String, default: null }) lastError?: string;
  @Prop({ default: 0 }) jobsCollected?: number;
  @Prop({ type: Object }) lastStats?: Record<string, any>;
}

export type SourceDocument = HydratedDocument<Source>;
export const SourceSchema = SchemaFactory.createForClass(Source);
SourceSchema.index({ id: 1 }, { unique: true, name: 'uniq_source_id' });
