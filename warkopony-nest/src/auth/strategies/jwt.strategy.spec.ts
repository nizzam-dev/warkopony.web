
import { Test, TestingModule } from '@nestjs/testing';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { UnauthorizedException } from '@nestjs/common';

import { JwtStrategy } from './jwt.strategy';
import { PrismaService } from '../../prisma/prisma.service';

describe('JwtStrategy', () => {
    let strategy: JwtStrategy;

    const prismaMock = {
        user: {
            findUnique: vi.fn(),
        },
    };

    beforeEach(async () => {
        vi.stubEnv('JWT_SECRET', 'test-secret');
        vi.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                JwtStrategy,
                {
                    provide: PrismaService,
                    useValue: prismaMock,
                },
            ],
        }).compile();

        strategy = module.get<JwtStrategy>(JwtStrategy);
    });

    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it('should be defined', () => {
        expect(strategy).toBeDefined();
    });

    it('should return user data when user exists', async () => {
        prismaMock.user.findUnique.mockResolvedValue({
            id: 1,
            name: 'Admin',
            email: 'admin@warkopony.com',
            role: 'ADMIN',
            passwordHash: 'hashed-password',
        });

        const payload = {
            sub: 1,
            email: 'admin@warkopony.com',
            role: 'ADMIN',
        };

        const result = await strategy.validate(payload);

        expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
            where: { id: payload.sub },
        });

        expect(result).toEqual({
            id: 1,
            name: 'Admin',
            email: 'admin@warkopony.com',
            role: 'ADMIN',
        });

        expect(result).not.toHaveProperty('passwordHash');
    });

    it('should throw UnauthorizedException when user does not exist', async () => {
        prismaMock.user.findUnique.mockResolvedValue(null);

        const payload = {
            sub: 999,
            email: 'unknown@warkopony.com',
            role: 'ADMIN',
        };

        await expect(
            strategy.validate(payload),
        ).rejects.toThrow(UnauthorizedException);
    });
});
