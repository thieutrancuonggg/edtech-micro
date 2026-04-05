import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseGuards, Req,
} from '@nestjs/common';
import { Request } from 'express';
import { CourseService } from './course.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { QueryCourseDto } from './dto/query-course.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@Controller('api/courses')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CourseController {
  constructor(private courseService: CourseService) {}

  @Get()
  findAll(@Query() query: QueryCourseDto, @Req() req: Request) {
    return this.courseService.findAll(query, (req as any).user);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.courseService.findOne(id);
  }

  @Post()
  @Roles('admin', 'teacher')
  create(@Body() dto: CreateCourseDto, @Req() req: Request) {
    return this.courseService.create(dto, (req as any).user);
  }

  @Patch(':id')
  @Roles('admin', 'teacher')
  update(@Param('id') id: string, @Body() dto: UpdateCourseDto, @Req() req: Request) {
    return this.courseService.update(id, dto, (req as any).user);
  }

  @Delete(':id')
  @Roles('admin', 'teacher')
  remove(@Param('id') id: string, @Req() req: Request) {
    return this.courseService.remove(id, (req as any).user);
  }
}
