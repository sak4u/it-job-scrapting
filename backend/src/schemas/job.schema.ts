import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

@Schema({ _id: false })
export class SkillMatch {
  @Prop({ required: true }) slug!: string;
  @Prop({ required: true }) name!: string;
  @Prop() category?: string;
  @Prop({ default: true }) technical?: boolean;
  @Prop({ default: 1 }) occurrences?: number;
  @Prop({ type: [String], default: [] }) matchedAliases?: string[];
}

@Schema({ _id: false })
export class OccupationCandidate {
  @Prop() slug!: string;
  @Prop() name!: string;
  @Prop() score?: number;
  @Prop() matchedAlias?: string;
}

@Schema({ collection: 'jobs', timestamps: true })
export class Job {
  @Prop({ required: true, index: true }) source!: string;
  @Prop({ required: true }) externalId!: string;
  @Prop({ type: String, default: null }) url?: string;
  @Prop({ type: String, default: null }) canonicalUrl?: string;
  @Prop({ type: String, default: null }) sourceCanonicalUrl?: string;

  @Prop({ required: true }) originalTitle!: string;
  @Prop({ required: true }) normalizedTitle!: string;
  @Prop() titleKey?: string;

  @Prop({ default: 'unclassified', index: true }) occupationId!: string;
  @Prop() occupationLabel?: string;
  @Prop() occupationCategory?: string;
  @Prop({ default: 0 }) occupationConfidence!: number;
  @Prop({ type: [OccupationCandidate], default: [] }) occupationCandidates?: OccupationCandidate[];
  @Prop({ default: false }) needsReview!: boolean;

  @Prop() companyId?: string;
  @Prop({ required: true }) companyName!: string;
  @Prop() companyKey?: string;
  @Prop({ default: false }) isConfidentialCompany?: boolean;

  @Prop({ default: 'Unknown' }) governorate!: string;
  @Prop() city?: string;
  @Prop() locationConfidence?: number;
  @Prop({ default: false }) isRemote?: boolean;

  @Prop({ default: '' }) description!: string;
  @Prop({ type: [String], default: [] }) skills!: string[];
  @Prop({ type: [SkillMatch], default: [] }) skillMatches?: SkillMatch[];

  @Prop({ default: 'unspecified' }) experienceLevel!: string;
  @Prop() experienceConfidence?: number;
  @Prop({ default: 'unspecified' }) contractType!: string;
  @Prop({ type: [String], default: [] }) contractTypes?: string[];

  @Prop({ type: Number, default: null }) salaryMin?: number;
  @Prop({ type: Number, default: null }) salaryMax?: number;
  @Prop({ type: String, default: null }) currency?: string;
  @Prop({ type: String, default: null }) salaryPeriod?: string;
  @Prop({ type: String, default: null }) salarySourceText?: string;

  @Prop({ type: Date, default: null }) publishedAt?: Date;
  @Prop({ type: Date, default: null }) expiresAt?: Date;
  @Prop({ type: Date }) collectedAt?: Date;
  @Prop({ type: Date }) updatedAt?: Date;

  @Prop({ default: 'active', index: true }) status!: string;
  @Prop() contentHash?: string;
  @Prop({ type: SchemaTypes.ObjectId, default: null }) duplicateOf?: Types.ObjectId | null;
  @Prop({ type: String, default: null }) duplicateReason?: string;

  @Prop({ default: false }) isSynthetic!: boolean;
  @Prop({ type: String, default: null }) workMode?: string;
  @Prop({ type: Object, default: {} }) sourceMetadata?: Record<string, any>;
  @Prop({ default: 'JMIT-1.0' }) taxonomyVersion!: string;
}

export type JobDocument = HydratedDocument<Job>;
export const JobSchema = SchemaFactory.createForClass(Job);

JobSchema.index({ source: 1, externalId: 1 }, { unique: true, name: 'uniq_source_external' });
JobSchema.index({ canonicalUrl: 1 }, { unique: true, sparse: true, name: 'uniq_canonical_url' });
JobSchema.index({ contentHash: 1 }, { name: 'content_hash' });
JobSchema.index({ status: 1, publishedAt: -1 }, { name: 'status_published' });
JobSchema.index({ occupationId: 1, status: 1 }, { name: 'occupation_status' });
JobSchema.index({ governorate: 1, status: 1 }, { name: 'governorate_status' });
JobSchema.index({ companyId: 1 }, { name: 'company_id' });
JobSchema.index({ skills: 1 }, { name: 'skills_multi' });
JobSchema.index({ isSynthetic: 1 }, { name: 'is_synthetic' });
JobSchema.index(
  { originalTitle: 'text', normalizedTitle: 'text', description: 'text', companyName: 'text' },
  { name: 'job_search', default_language: 'none' },
);
