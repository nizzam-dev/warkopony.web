
import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('bcrypt', () => ({
    compare: vi.fn(),
}));

describe('AuthService', () => {
    let service: AuthService;

    const prismaMock = {
        user: {
            findUnique: vi.fn(),
        },
    };

    const jwtMock = {
        signAsync: vi.fn(),
    };

    const mockUser = {
        id: 1,
        name: 'Admin',
        email: 'admin@warkopony.com',
        passwordHash: 'hashed-password',
        role: 'ADMIN',
    };

    beforeEach(async () => {
        vi.clearAllMocks();

        prismaMock.user.findUnique.mockResolvedValue(mockUser);
        jwtMock.signAsync.mockResolvedValue('mock-access-token');
        vi.mocked(bcrypt.compare).mockResolvedValue(true);

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                AuthService,
                {
                    provide: PrismaService,
                    useValue: prismaMock,
                },
                {
                    provide: JwtService,
                    useValue: jwtMock,
                },
            ],
        }).compile();

        service = module.get<AuthService>(AuthService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('login', () => {
        it('should login successfully with valid credentials', async () => {
            const result = await service.login(
                mockUser.email,
                'Password123',
            );

            expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
                where: { email: mockUser.email },
            });

            expect(bcrypt.compare).toHaveBeenCalledWith(
                'Password123',
                mockUser.passwordHash,
            );

            expect(result).toEqual({
                status: 'success',
                data: {
                    accessToken: 'mock-access-token',
                    user: {
                        id: mockUser.id,
                        name: mockUser.name,
                        email: mockUser.email,
                        role: mockUser.role,
                    },
                },
            });
        });

        it('should throw UnauthorizedException when user is not found', async () => {
            prismaMock.user.findUnique.mockResolvedValue(null);

            await expect(
                service.login('unknown@example.com', 'Password123'),
            ).rejects.toThrow(
                new UnauthorizedException('Email atau password salah'),
            );

            expect(bcrypt.compare).not.toHaveBeenCalled();
            expect(jwtMock.signAsync).not.toHaveBeenCalled();
        });

        it('should throw UnauthorizedException when password is invalid', async () => {
            vi.mocked(bcrypt.compare).mockResolvedValue(false);

            await expect(
                service.login(mockUser.email, 'WrongPassword'),
            ).rejects.toThrow(
                new UnauthorizedException('Email atau password salah'),
            );

            expect(jwtMock.signAsync).not.toHaveBeenCalled();
        });

        it('should sign JWT with correct payload', async () => {
            await service.login(mockUser.email, 'Password123');

            expect(jwtMock.signAsync).toHaveBeenCalledWith({
                sub: mockUser.id,
                email: mockUser.email,
                role: mockUser.role,
            });
        });

        it('should not expose passwordHash in response', async () => {
            const result = await service.login(
                mockUser.email,
                'Password123',
            );

            expect(result.data.user).not.toHaveProperty('passwordHash');
        });
    });
});
