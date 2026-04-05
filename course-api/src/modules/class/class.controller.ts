import {
  Controller, Get, Post, Patch, Body, Param, Query, UseGuards, Req,
} from '@nestjs/common';
import { Request } from 'express';
import { ClassService } from './class.service';
import { CreateClassDto } from './dto/create-class.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class ClassController {
  constructor(private classService: ClassService) {}

  @Get('api/classes')
  findAll(@Query() query: any, @Req() req: Request) {
    return this.classService.findAll(query, (req as any).user);
  }

  @Get('api/courses/:courseId/classes')
  findByCourse(@Param('courseId') courseId: string, @Query() query: any) {
    return this.classService.findByCourse(courseId, query);
  }

  @Get('api/classes/:id')
  findOne(@Param('id') id: string) {
    return this.classService.findOne(id);
  }

  @Post('api/classes')
  @Roles('admin', 'teacher')
  create(@Body() dto: CreateClassDto, @Req() req: Request) {
    return this.classService.create(dto, (req as any).user);
  }

  @Patch('api/classes/:id')
  @Roles('admin', 'teacher')
  update(@Param('id') id: string, @Body() dto: Partial<CreateClassDto>, @Req() req: Request) {
    return this.classService.update(id, dto, (req as any).user);
  }
}
