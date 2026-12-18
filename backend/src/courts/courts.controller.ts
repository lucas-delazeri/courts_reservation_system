import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/login/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from '../auth/login/guards/jwt-auth.guard';
import { CourtsService } from './courts.service';
import { GeocodePostalCodeDto } from './dto/geocode-postal-code.dto';
import { FindNearbyCourtsDto } from './dto/find-nearby-courts.dto';

@Controller('courts')
export class CourtsController {
  constructor(private readonly courtsService: CourtsService) {}

  @Post('geocode')
  geocodePostalCode(@Body() dto: GeocodePostalCodeDto) {
    return this.courtsService.geocodePostalCode(dto.postalCode);
  }

  @Get('nearby')
  @UseGuards(JwtAuthGuard)
  findNearby(
    @Req() request: AuthenticatedRequest,
    @Query() filters: FindNearbyCourtsDto,
  ) {
    return this.courtsService.findNearby(request.user!.sub, filters);
  }
}
