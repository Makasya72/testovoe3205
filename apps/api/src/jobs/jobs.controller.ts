import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
} from '@nestjs/common';
import { CreateJobDto } from './create-job.dto';
import { JobsService } from './jobs.service';

@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Post()
  create(@Body() body: CreateJobDto) {
    const job = this.jobsService.createJob(body.urls);
    return { jobId: job.id };
  }

  @Get()
  list() {
    return this.jobsService.listJobs();
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.jobsService.getJob(id);
  }

  @Delete(':id')
  cancel(@Param('id') id: string) {
    return this.jobsService.cancelJob(id);
  }
}
