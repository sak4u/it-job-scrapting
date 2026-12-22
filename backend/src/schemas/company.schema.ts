import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ collection: 'companies', timestamps: true })
export class Company {
  @Prop({ required: true }) key!: string;
  @Prop({ required: true }) slug!: string;
  @Prop({ required: true }) name!: string;
  @Prop() normalizedName?: string;
  @Prop({ default: false }) isConfidential!: boolean;
  @Prop({ default: 0 }) jobCount!: number;
  @Prop({ type: [String], default: [] }) governorates?: string[];
  @Prop({ type: [String], default: [] }) occupations?: string[];
  @Prop({ type: Date }) firstSeenAt?: Date;
  @Prop({ type: Date }) lastSeenAt?: Date;
  @Prop({ type: Date }) lastPublishedAt?: Date;
}

export type CompanyDocument = HydratedDocument<Company>;
export const CompanySchema = SchemaFactory.createForClass(Company);
CompanySchema.index({ key: 1 }, { unique: true, name: 'uniq_company_key' });
CompanySchema.index({ slug: 1 }, { unique: true, name: 'uniq_company_slug' });
CompanySchema.index({ normalizedName: 1 }, { name: 'company_normalized_name' });
