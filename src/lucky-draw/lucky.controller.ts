import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { PermissionsGuard } from '../roles/guards/permissions.guard';
import { RequirePermissions } from '../roles/decorators/permissions.decorator';
import { LuckyService } from './lucky.service';
import {
  TicketSearchDto,
  LuckyPageDto,
  BuyLuckyDto,
  CreateCampaignDto,
} from './lucky.dto';

@Controller('lottery/lucky-draws')
export class LuckyController {
  constructor(private readonly service: LuckyService) {}
  @Get() list(@Query() q: LuckyPageDto) {
    return this.service.list(q.page, 'active');
  }
  @Get('results') results(@Query() q: LuckyPageDto) {
    return this.service.list(q.page, 'results');
  }
  @Get('mine') mine(
    @CurrentUser() u: AuthenticatedUser,
    @Query() q: LuckyPageDto,
  ) {
    return this.service.list(q.page, 'mine', u.id);
  }
  @Get(':id') detail(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() u: AuthenticatedUser,
  ) {
    return this.service.detail(id, u.id);
  }
  @Post(':id/purchases') buy(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() u: AuthenticatedUser,
    @Body() body: BuyLuckyDto,
  ) {
    return this.service.buy(id, u.id, body);
  }
}

@Controller('lottery/admin/lucky-draws')
@UseGuards(PermissionsGuard)
export class LuckyAdminController {
  constructor(private readonly service: LuckyService) {}
  @Get() @RequirePermissions('LOTTERY.VIEW') list(@Query() q: LuckyPageDto) {
    return this.service.list(q.page, 'admin');
  }
  @Post() @RequirePermissions('LOTTERY.DRAWS_MANAGE') create(
    @Body() dto: CreateCampaignDto,
    @CurrentUser() u: AuthenticatedUser,
  ) {
    return this.service.create(dto, u.id);
  }
  @Get(':id') @RequirePermissions('LOTTERY.VIEW') detail(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.adminDetail(id);
  }
  @Get(':id/tickets') @RequirePermissions('LOTTERY.VIEW') tickets(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() q: TicketSearchDto,
  ) {
    return this.service.tickets(id, q.page, q.search);
  }
  @Post(':id/winner') @RequirePermissions('LOTTERY.RESULTS_PUBLISH') draw(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() u: AuthenticatedUser,
  ) {
    return this.service.draw(id, u.id);
  }
}
