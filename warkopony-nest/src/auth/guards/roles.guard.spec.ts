
import { describe, expect, it, vi } from 'vitest';
import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { RolesGuard } from './roles.guard';
import { ROLES_KEY } from '../decorators/roles.decorator';

describe('RolesGuard', () => {
    const createContext = (user: any): ExecutionContext => {
        return {
            getHandler: vi.fn(),
            getClass: vi.fn(),
            switchToHttp: vi.fn().mockReturnValue({
                getRequest: vi.fn().mockReturnValue({ user }),
            }),
        } as unknown as ExecutionContext;
    };

    it('should allow access when no roles are required', () => {
        const reflector = {
            getAllAndOverride: vi.fn().mockReturnValue(undefined),
        } as unknown as Reflector;

        const guard = new RolesGuard(reflector);

        expect(guard.canActivate(createContext({
            id: 1,
            role: 'ADMIN',
        }))).toBe(true);
    });

    it('should allow access when user role matches', () => {
        const reflector = {
            getAllAndOverride: vi.fn().mockReturnValue(['ADMIN']),
        } as unknown as Reflector;

        const guard = new RolesGuard(reflector);

        expect(guard.canActivate(createContext({
            id: 1,
            role: 'ADMIN',
        }))).toBe(true);
    });

    it('should deny access when user role does not match', () => {
        const reflector = {
            getAllAndOverride: vi.fn().mockReturnValue(['ADMIN']),
        } as unknown as Reflector;

        const guard = new RolesGuard(reflector);

        expect(guard.canActivate(createContext({
            id: 2,
            role: 'CASHIER',
        }))).toBe(false);
    });

    it('should prioritize handler metadata over class metadata', () => {
        const handler = vi.fn();
        const controllerClass = vi.fn();

        const reflector = {
            getAllAndOverride: vi.fn().mockReturnValue(['CASHIER']),
        } as unknown as Reflector;

        const guard = new RolesGuard(reflector);

        const context = {
            ...createContext({
                id: 2,
                role: 'CASHIER',
            }),
            getHandler: vi.fn().mockReturnValue(handler),
            getClass: vi.fn().mockReturnValue(controllerClass),
        } as unknown as ExecutionContext;

        expect(guard.canActivate(context)).toBe(true);

        expect(reflector.getAllAndOverride).toHaveBeenCalledWith(
            ROLES_KEY,
            [handler, controllerClass],
        );
    });
});
