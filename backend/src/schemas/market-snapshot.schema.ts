import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ collection: 'market_snapshots', timestamps: true })
export class MarketSnapshot {
  @Prop({ type: Date, required: true }) capturedAt!: Date;
  @Prop({ required: true }) period!: string;
  @Prop() source?: string;
  @Prop() runId?: string;
  @Prop({ type: Object }) totals?: Record<string, any>;
  @Prop({ type: [Object] }) topOccupations?: Record<string, any>[];
  @Prop({ type: [Object] }) topSkills?: Record<string, any>[];
  @Prop({ type: [Object] }) governorates?: Record<string, any>[];
  @Prop({ type: [Object] }) experienceLevels?: Record<string, any>[];
  @Prop({ type: [Object] }) topCompanies?: Record<string, any>[];
  @Prop({ type: Object }) salaryStats?: Record<string, any>;
}

export type MarketSnapshotDocument = HydratedDocument<MarketSnapshot>;
export const MarketSnapshotSchema = SchemaFactory.createForClass(MarketSnapshot);
MarketSnapshotSchema.index({ capturedAt: -1 }, { name: 'snapshot_captured' });
