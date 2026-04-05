import { Controller, Get, Post, Patch, Body, Param, UseGuards } from '@nestjs/common';
import { FeePlanService } from './fee-plan.service';
import { CreateFeePlanDto, UpdateFeePlanDto } from './dto/fee-plan.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class FeePlanController {
  constructor(private feePlanService: FeePlanService) {}

  @Get('api/classes/:classId/fee-plans')
  findByClass(@Param('classId') classId: string) {
    return this.feePlanService.findByClass(classId);
  }

  @Get('api/fee-plans/:id')
  findOne(@Param('id') id: string) {
    return this.feePlanService.findOne(id);
  }

  @Post('api/fee-plans')
  @Roles('admin', 'accountant')
  create(@Body() dto: CreateFeePlanDto) {
    return this.feePlanService.create(dto);
  }

  @Patch('api/fee-plans/:id')
  @Roles('admin', 'accountant')
  update(@Param('id') id: string, @Body() dto: UpdateFeePlanDto) {
    return this.feePlanService.update(id, dto);
  }
}
