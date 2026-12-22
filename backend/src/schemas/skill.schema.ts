import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ collection: 'skills', timestamps: true })
export class Skill {
  @Prop({ required: true }) slug!: string;
  @Prop({ required: true }) name!: string;
  @Prop({ required: true }) category!: string;
  @Prop({ default: true }) technical!: boolean;
  @Prop({ type: [String], default: [] }) aliases?: string[];
  @Prop({ default: false }) isCustom?: boolean;
  @Prop({ default: 0 }) jobCount?: number;
}

export type SkillDocument = HydratedDocument<Skill>;
export const SkillSchema = SchemaFactory.createForClass(Skill);
SkillSchema.index({ slug: 1 }, { unique: true, name: 'uniq_skill_slug' });
SkillSchema.index({ category: 1, name: 1 }, { name: 'skill_category_name' });
