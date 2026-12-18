import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export const COURT_SPORT_FILTERS = ['football', 'padel', 'tennis'] as const;

export type CourtSportFilter = (typeof COURT_SPORT_FILTERS)[number];

export class FindNearbyCourtsDto {
  @IsOptional()
  @IsIn(COURT_SPORT_FILTERS)
  sport?: CourtSportFilter;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  radiusKm = 10;
}
