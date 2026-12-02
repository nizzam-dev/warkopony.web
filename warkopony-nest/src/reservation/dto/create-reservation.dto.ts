import {
  IsString,
  IsNotEmpty,
  IsDateString,
  Min,
  Max,
  IsInt,
  MaxLength,
} from 'class-validator';

export class CreateReservationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(18)
  phone!: string;

  @IsDateString()
  @IsNotEmpty()
  reservationAt!: string;

  @IsInt({ message: 'Jumlah orang harus berupa bilangan bulat.' })
  @Min(1, { message: 'Jumlah orang minimal 1.' })
  @Max(20, { message: 'Maksimal 20 orang per reservasi.' })
  guestCount!: number;
}
