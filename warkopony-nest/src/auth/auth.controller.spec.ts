
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
    let controller: AuthController;

    const authServiceMock = {
        login: vi.fn(),
    };

    beforeEach(async () => {
        vi.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            controllers: [AuthController],
            providers: [
                {
                    provide: AuthService,
                    useValue: authServiceMock,
                },
            ],
        }).compile();

        controller = module.get<AuthController>(AuthController);
    });

    it('should be defined', () => {
        expect(controller).toBeDefined();
    });

    it('should call AuthService.login with email and password', async () => {
        const dto = {
            email: 'admin@warkopony.com',
            password: 'Password123',
        };

        authServiceMock.login.mockResolvedValue({
            status: 'success',
            data: {
                accessToken: 'fake-access-token',
            },
        });

        await controller.login(dto);

        expect(authServiceMock.login).toHaveBeenCalledTimes(1);
        expect(authServiceMock.login).toHaveBeenCalledWith(
            dto.email,
            dto.password,
        );
    });

    it('should return the result from AuthService', async () => {
        const dto = {
            email: 'admin@warkopony.com',
            password: 'Password123',
        };

        const expectedResult = {
            status: 'success',
            data: {
                accessToken: 'fake-access-token',
            },
        };

        authServiceMock.login.mockResolvedValue(expectedResult);

        const result = await controller.login(dto);

        expect(result).toEqual(expectedResult);
    });
});
