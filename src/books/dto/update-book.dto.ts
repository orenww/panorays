import { IsInt, IsString, MaxLength, Min, MinLength } from "class-validator";

export class UpdateBookDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(120)
  author?: string;

  @IsInt()
  @Min(0)
  year?: number;
}
