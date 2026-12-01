
import { Test, TestingModule } from '@nestjs/testing';
import { ReservationController } from './reservation.controller';
import { ReservationService } from './reservation.service';

describe('ReservationController', () => {
  let controller: ReservationController;

  const reservationServiceMock = {
    createReservation: vi.fn(),
    readReservationByCode: vi.fn(),
    updateReservationStatus: vi.fn(),
    readReservation: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReservationController],
      providers: [
        {
          provide: ReservationService,
          useValue: reservationServiceMock,
        },
      ],
    }).compile();

    controller = module.get<ReservationController>(ReservationController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should delegate createReservation to ReservationService', async () => {
    const dto = {
      name: 'Test User',
      phone: '08123456789',
      reservationAt: '2026-12-01T12:00:00.000Z',
      guestCount: 3,
    };

    const expected = { code: 'WK-1234-5678' };

    reservationServiceMock.createReservation.mockResolvedValue(expected);

    await expect(controller.createReservation(dto)).resolves.toEqual(expected);

    expect(reservationServiceMock.createReservation).toHaveBeenCalledWith(dto);
  });

  it('should delegate getByCode to ReservationService', async () => {
    const dto = { code: 'WK-1234-5678' };
    const expected = { status: 'success', data: {} };

    reservationServiceMock.readReservationByCode.mockResolvedValue(expected);

    await expect(controller.getByCode(dto)).resolves.toEqual(expected);

    expect(reservationServiceMock.readReservationByCode).toHaveBeenCalledWith(dto);
  });

  it('should delegate updateReservationStatus to ReservationService', async () => {
    const id = '00000000-0000-4000-8000-000000000001';
    const dto = { status: 'CONFIRMED' };
    const expected = { status: 'success' };

    reservationServiceMock.updateReservationStatus.mockResolvedValue(expected);

    await expect(controller.updateReservationStatus(id, dto)).resolves.toEqual(expected);

    expect(reservationServiceMock.updateReservationStatus).toHaveBeenCalledWith(id, dto);
  });

  it('should delegate getAll to ReservationService', async () => {
    const expected = { status: 'success', data: [] };

    reservationServiceMock.readReservation.mockResolvedValue(expected);

    await expect(controller.getAll()).resolves.toEqual(expected);

    expect(reservationServiceMock.readReservation).toHaveBeenCalledOnce();
  });
});
