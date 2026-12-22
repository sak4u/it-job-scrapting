import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ collection: 'ingestion_logs', timestamps: true, suppressReservedKeysWarning: true })
export class IngestionLog {
  @Prop({ required: true }) runId!: string;
  @Prop() source?: string;
  @Prop() mode?: string;
  @Prop() status?: string;
  @Prop({ type: Date }) startedAt?: Date;
  @Prop({ type: Date, default: null }) finishedAt?: Date;
  @Prop({ type: Object }) stats?: Record<string, any>;
  @Prop({ type: [String], default: [] }) errors?: string[];
  @Prop({ type: Object }) connector?: Record<string, any> | null;
  @Prop() durationMs?: number;
}

export type IngestionLogDocument = HydratedDocument<IngestionLog>;
export const IngestionLogSchema = SchemaFactory.createForClass(IngestionLog);
IngestionLogSchema.index({ startedAt: -1 }, { name: 'log_started' });
IngestionLogSchema.index({ runId: 1 }, { name: 'log_run_id' });
