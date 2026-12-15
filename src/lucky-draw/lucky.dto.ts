import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsISO8601,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';
import {
  IsOwnUploadedImageUrl,
  trimmedOrNull,
} from '../lottery/dto/lottery-dream.dto';

export class CreateCampaignDto {
  /** One UUID per admin draft, reused after a lost response. */
  @IsUUID('4') id: string;
  @Transform(({ value }) => trimmedOrNull(value))
  @IsString()
  @Length(1, 120)
  name: string;
  @Transform(({ value }) => trimmedOrNull(value))
  @IsString()
  @Length(1, 2000)
  description: string;
  @IsString() @Length(1, 1000) @IsOwnUploadedImageUrl() pictureUrl: string;
  @IsISO8601({ strict: true }) @Matches(/(Z|[+-]\d\d:\d\d)$/) startsAt: string;
  @IsISO8601({ strict: true }) @Matches(/(Z|[+-]\d\d:\d\d)$/) endsAt: string;
  @IsInt() @Min(1) @Max(10000000) price: number;
  @IsInt() @Min(0) @Max(999999) first: number;
  @IsInt() @Min(0) @Max(999999) last: number;
}
export class BuyLuckyDto {
  @IsUUID('4') requestKey: string;
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(100)
  @ArrayUnique()
  @IsInt({ each: true })
  numbers: number[];
}
export class LuckyPageDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(1000000) page = 1;
}

export class TicketSearchDto extends LuckyPageDto {
  @IsOptional() @IsString() @Length(0, 100) search?: string;
}
