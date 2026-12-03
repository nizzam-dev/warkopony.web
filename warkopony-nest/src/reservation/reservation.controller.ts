
import {
    Body,
    Controller,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';

import { ReservationService } from './reservation.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { getByCodeResrvationDto } from './dto/getByCode-reservation.dto';
import { UpdateReservationStatusDto } from './dto/update-reservation-status.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('reservation')
export class ReservationController {
    constructor(
        private readonly reservationService: ReservationService,
    ) {}

    @Throttle({
        default: {
            limit: 3,
            ttl: 60000,
        },
    })
    @Post()
    createReservation(@Body() dto: CreateReservationDto) {
        return this.reservationService.createReservation(dto);
    }

    @Get(':code')
    getByCode(@Param() dto: getByCodeResrvationDto) {
        return this.reservationService.readReservationByCode(dto);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('ADMIN', 'KASIR')
    @Patch(':id/status')
    updateReservationStatus(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateReservationStatusDto,
    ) {
        return this.reservationService.updateReservationStatus(id, dto);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('ADMIN', 'KASIR')
    @Get()
    getAll() {
        return this.reservationService.readReservation();
    }

    @Roles('KASIR')
    @Get('/now/now')
    getByDate(){
        return this.reservationService.readReservationByDate();
    }
}
