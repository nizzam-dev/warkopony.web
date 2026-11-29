import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module';
import { ReservationController } from './reservation.controller';
import { ReservationService } from './reservation.service';
import { helpersModule } from '../common/helpers/helpers.module';

@Module({
    imports: [
        PrismaModule,
        helpersModule,
    ],
    controllers: [
        ReservationController,
    ],
    providers: [
        ReservationService,
    ],
})
export class ReservationModule {}