
import { Test, TestingModule } from '@nestjs/testing';
import {
    BadRequestException,
    NotFoundException,
} from '@nestjs/common';

import { ReservationService } from './reservation.service';
import { PrismaService } from '../prisma/prisma.service';
import { databaseHelper } from '../common/helpers/database.helper';
import { ReservationStatus } from '../generated/prisma/client';

describe('ReservationService', () => {
    let service: ReservationService;

    const prismaMock = {
        reservation: {
            create: vi.fn(),
            findMany: vi.fn(),
            findUnique: vi.fn(),
            update: vi.fn(),
        },
    };

    const databaseHelperMock = {
        searchTable: vi.fn(),
    };

    beforeEach(async () => {
        vi.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ReservationService,
                {
                    provide: PrismaService,
                    useValue: prismaMock,
                },
                {
                    provide: databaseHelper,
                    useValue: databaseHelperMock,
                },
            ],
        }).compile();

        service = module.get<ReservationService>(ReservationService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('readReservation', () => {
        it('should return reservations ordered by reservation date', async () => {
            const reservations = [
                { id: '1', bookingCode: 'WK-AAAA-BBBB' },
            ];

            prismaMock.reservation.findMany.mockResolvedValue(reservations);

            await expect(service.readReservation()).resolves.toEqual({
                status: 'success',
                data: reservations,
            });

            expect(prismaMock.reservation.findMany).toHaveBeenCalledWith({
                orderBy: {
                    reservationAt: 'asc',
                },
            });
        });
    });

    describe('readReservationByCode', () => {
        it('should return public reservation data', async () => {
            databaseHelperMock.searchTable.mockResolvedValue({
                name: 'Test Customer',
                bookingCode: 'WK-AAAA-BBBB',
                guestCount: 3,
                reservationAt: new Date('2026-12-01T12:00:00.000Z'),
                status: ReservationStatus.PENDING,
            });

            const result = await service.readReservationByCode({
                code: 'WK-AAAA-BBBB',
            });

            expect(result.status).toBe('success');
            expect(result.data).toMatchObject({
                name: 'Test Customer',
                code: 'WK-AAAA-BBBB',
                guests: 3,
                status: ReservationStatus.PENDING,
            });

            expect(result.data).not.toHaveProperty('phone');
        });

        it('should throw when booking code does not exist', async () => {
            databaseHelperMock.searchTable.mockResolvedValue(null);

            await expect(
                service.readReservationByCode({
                    code: 'WK-AAAA-BBBB',
                }),
            ).rejects.toThrow(NotFoundException);
        });
    });

    describe('updateReservationStatus', () => {
        const id = '00000000-0000-4000-8000-000000000001';

        it('should allow PENDING to CONFIRMED', async () => {
            prismaMock.reservation.findUnique.mockResolvedValue({
                id,
                status: ReservationStatus.PENDING,
            });

            const updatedReservation = {
                id,
                bookingCode: 'WK-AAAA-BBBB',
                status: ReservationStatus.CONFIRMED,
            };

            prismaMock.reservation.update.mockResolvedValue(
                updatedReservation,
            );

            await expect(
                service.updateReservationStatus(id, {
                    status: ReservationStatus.CONFIRMED,
                }),
            ).resolves.toMatchObject({
                status: 'success',
                data: updatedReservation,
            });
        });

        it('should allow PENDING to CANCELLED', async () => {
            prismaMock.reservation.findUnique.mockResolvedValue({
                id,
                status: ReservationStatus.PENDING,
            });

            prismaMock.reservation.update.mockResolvedValue({
                id,
                bookingCode: 'WK-AAAA-BBBB',
                status: ReservationStatus.CANCELLED,
            });

            await expect(
                service.updateReservationStatus(id, {
                    status: ReservationStatus.CANCELLED,
                }),
            ).resolves.toMatchObject({
                status: 'success',
            });
        });

        it('should allow CONFIRMED to CANCELLED', async () => {
            prismaMock.reservation.findUnique.mockResolvedValue({
                id,
                status: ReservationStatus.CONFIRMED,
            });

            prismaMock.reservation.update.mockResolvedValue({
                id,
                bookingCode: 'WK-AAAA-BBBB',
                status: ReservationStatus.CANCELLED,
            });

            await expect(
                service.updateReservationStatus(id, {
                    status: ReservationStatus.CANCELLED,
                }),
            ).resolves.toMatchObject({
                status: 'success',
            });
        });

        it('should reject invalid status transition', async () => {
            prismaMock.reservation.findUnique.mockResolvedValue({
                id,
                status: ReservationStatus.CANCELLED,
            });

            await expect(
                service.updateReservationStatus(id, {
                    status: ReservationStatus.CONFIRMED,
                }),
            ).rejects.toThrow(BadRequestException);

            expect(prismaMock.reservation.update).not.toHaveBeenCalled();
        });

        it('should throw when reservation does not exist', async () => {
            prismaMock.reservation.findUnique.mockResolvedValue(null);

            await expect(
                service.updateReservationStatus(id, {
                    status: ReservationStatus.CONFIRMED,
                }),
            ).rejects.toThrow(NotFoundException);

            expect(prismaMock.reservation.update).not.toHaveBeenCalled();
        });
    });
});
