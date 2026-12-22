import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Job, JobSchema, Occupation, OccupationSchema } from '../../schemas';
import { OccupationsController } from './occupations.controller';
import { OccupationsService } from './occupations.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Occupation.name, schema: OccupationSchema },
      { name: Job.name, schema: JobSchema },
    ]),
  ],
  controllers: [OccupationsController],
  providers: [OccupationsService],
  exports: [OccupationsService],
})
export class OccupationsModule {}
