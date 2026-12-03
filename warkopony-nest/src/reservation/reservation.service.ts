
import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';

import { randomBytes } from 'node:crypto';
import { Prisma, ReservationStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { getByCodeResrvationDto } from './dto/getByCode-reservation.dto';
import { UpdateReservationStatusDto } from './dto/update-reservation-status.dto';
import { formatUtils } from '../common/utils/format.utils';
import { databaseHelper } from '../common/helpers/database.helper';

@Injectable()
export class ReservationService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly dbHelper: databaseHelper,
    ) { }

    async createReservation(dto: CreateReservationDto) {
        const reservationAt = new Date(dto.reservationAt);
        const now = Date.now();

        const earliestReservation = now + 3 * 60 * 60 * 1000;
        const latestReservation = now + 7 * 24 * 60 * 60 * 1000;

        if (reservationAt.getTime() < earliestReservation) {
            throw new BadRequestException(
                'Reservasi harus dibuat minimal 3 jam sebelum waktu kedatangan.',
            );
        }

        if (reservationAt.getTime() > latestReservation) {
            throw new BadRequestException(
                'Reservasi hanya dapat dibuat maksimal 7 hari ke depan.',
            );
        }

        const whatsappNumber = process.env.WHATSAPP_NUMBER?.replace(/\D/g, '');

        if (!whatsappNumber) {
            throw new Error('WHATSAPP_NUMBER belum dikonfigurasi');
        }

        const bookingCode = `WK-${randomBytes(2).toString('hex').toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`;

        const reservation = await this.prisma.reservation.create({
            data: {
                bookingCode,
                name: dto.name,
                phone: dto.phone,
                reservationAt,
                guestCount: dto.guestCount,
            },
        });

        const formattedDate = formatUtils.formatDate(
            reservation.reservationAt,
        );

        const message = `Halo Warkopony!
Saya ingin melakukan reservasi.

Booking Code: ${reservation.bookingCode}
Nama: ${reservation.name}
Nomor HP: ${reservation.phone}
Tanggal Reservasi: ${formattedDate}
Jumlah Tamu: ${reservation.guestCount}

Mohon konfirmasi reservasi saya.
Terima kasih!

*NOTE: JIKA PESAN TIDAK DIKIRIM OLEH PELANGGAN/PESAN TIDAK MASUK KE KASIR, MAKA DINYATAKAN BATAL*`;

        const encodedMessage = encodeURIComponent(message);
        const url = `https://wa.me/${whatsappNumber}?text=${encodedMessage}`;

        return {
            code: reservation.bookingCode,
            date: formattedDate,
            uri: encodedMessage,
            url,
        };
    }

    async readReservation() {
        const reservations = await this.prisma.reservation.findMany({
            orderBy: {
                reservationAt: 'asc',
            },
        });

        const formattedReservations = reservations.map((reservation) => ({
            ...reservation,
            reservationAt: reservation.reservationAt
                ? formatUtils.formatDate(reservation.reservationAt)
                : null,
        }));

        return {
            status: 'success',
            data: formattedReservations
        };
    }

    async readReservationByCode(dto: getByCodeResrvationDto) {
        const reservation = await this.dbHelper.searchTable(
            'reservation',
            'findUnique',
            'bookingCode',
            dto.code,
        );

        if (!reservation) {
            throw new NotFoundException('Code tidak ditemukan');
        }

        const formattedDate = formatUtils.formatDate(
            reservation.reservationAt,
        );

        return {
            status: 'success',
            data: {
                name: reservation.name,
                code: reservation.bookingCode,
                guests: reservation.guestCount,
                date: formattedDate,
                status: reservation.status,
            },
        };
    }

    async readReservationByDate() {

        const now = Date.now();

        const startOfDayUTC = new Date(now);
        startOfDayUTC.setUTCHours(0, 0, 0, 0);

        const endOfDayUTC = new Date(now);
        endOfDayUTC.setUTCHours(23, 59, 59, 999);

        const reservations = await this.prisma.reservation.findMany({
            where: {
                reservationAt: {
                    gte: startOfDayUTC,
                    lte: endOfDayUTC,
                }
            },
        });

        const formattedReservations = reservations.map((reservation) => ({
            ...reservation,
            reservationAt: reservation.reservationAt
                ? formatUtils.formatDate(reservation.reservationAt)
                : null,
        }));

        return {
            status: 'success',
            data: formattedReservations
        };
    }

    async updateReservationStatus(
        id: string,
        dto: UpdateReservationStatusDto,
    ) {
        const reservation = await this.prisma.reservation.findUnique({
            where: { id },
            select: {
                id: true,
                status: true,
            },
        });

        if (!reservation) {
            throw new NotFoundException('Reservasi tidak ditemukan');
        }

        const allowedTransitions: Record<
            ReservationStatus,
            ReservationStatus[]
        > = {
            [ReservationStatus.PENDING]: [
                ReservationStatus.CONFIRMED,
                ReservationStatus.CANCELLED,
            ],
            [ReservationStatus.CONFIRMED]: [
                ReservationStatus.CANCELLED,
            ],
            [ReservationStatus.CANCELLED]: [],
        };

        const allowedStatuses = allowedTransitions[reservation.status];

        if (!allowedStatuses.includes(dto.status)) {
            throw new BadRequestException(
                `Status tidak dapat diubah dari ${reservation.status} ke ${dto.status}`,
            );
        }

        try {
            const updatedReservation = await this.prisma.reservation.update({
                where: { id },
                data: {
                    status: dto.status,
                },
                select: {
                    id: true,
                    bookingCode: true,
                    status: true,
                },
            });

            return {
                status: 'success',
                message: 'Status reservasi berhasil diperbarui',
                data: updatedReservation,
            };
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2025'
            ) {
                throw new NotFoundException('Reservasi tidak ditemukan');
            }

            throw error;
        }
    }
}
