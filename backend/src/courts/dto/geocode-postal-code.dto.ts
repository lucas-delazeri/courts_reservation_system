import { IsString, Matches } from 'class-validator';

export class GeocodePostalCodeDto {
  @IsString()
  @Matches(/^\d{8}$/)
  postalCode: string;
}
