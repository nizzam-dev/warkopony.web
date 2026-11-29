
import { Test, TestingModule } from '@nestjs/testing';
import { UserService } from './user.service';
import { PrismaService } from '../prisma/prisma.service';

describe('UserService', () => {
    let service: UserService;

    const txMock = {
        user: {
            findUnique: vi.fn(),
            count: vi.fn(),
            delete: vi.fn(),
        },
    };

    const prismaMock = {
        user: {
            findUnique: vi.fn(),
            findMany: vi.fn(),
            create: vi.fn(),
        },
        $transaction: vi.fn(),
    };

    beforeEach(async () => {
        vi.clearAllMocks();

        prismaMock.$transaction.mockImplementation(
            async (callback: (tx: typeof txMock) => unknown) =>
                callback(txMock),
        );

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                UserService,
                {
                    provide: PrismaService,
                    useValue: prismaMock,
                },
            ],
        }).compile();

        service = module.get<UserService>(UserService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    it('should return users without password hashes', async () => {
        const users = [
            {
                id: 1,
                name: 'Admin',
                email: 'admin@example.com',
                role: 'ADMIN',
                createdAt: new Date(),
            },
        ];

        prismaMock.user.findMany.mockResolvedValue(users);

        await expect(service.findAllUsers()).resolves.toEqual({
            status: 'success',
            data: users,
        });

        expect(prismaMock.user.findMany).toHaveBeenCalledWith({
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true,
            },
            orderBy: { id: 'asc' },
        });
    });

    it('should reject deleting own account', async () => {
        await expect(service.deleteUser(1, 1)).rejects.toThrow(
            'Tidak dapat menghapus akun sendiri',
        );

        expect(prismaMock.$transaction).not.toHaveBeenCalled();
    });

    it('should reject deleting the last ADMIN', async () => {
        txMock.user.findUnique.mockResolvedValue({
            id: 2,
            role: 'ADMIN',
        });
        txMock.user.count.mockResolvedValue(1);

        await expect(service.deleteUser(2, 1)).rejects.toThrow(
            'Tidak dapat menghapus ADMIN terakhir',
        );

        expect(txMock.user.delete).not.toHaveBeenCalled();
    });

    it('should delete a KASIR account', async () => {
        txMock.user.findUnique.mockResolvedValue({
            id: 2,
            role: 'KASIR',
        });
        txMock.user.delete.mockResolvedValue({ id: 2 });

        await expect(service.deleteUser(2, 1)).resolves.toEqual({
            status: 'success',
            message: 'User berhasil dihapus',
        });

        expect(txMock.user.delete).toHaveBeenCalledWith({
            where: { id: 2 },
        });
    });
});
