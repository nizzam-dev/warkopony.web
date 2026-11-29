
import { describe, expect, it } from 'vitest';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
    it('should be defined', () => {
        const guard = new JwtAuthGuard();

        expect(guard).toBeDefined();
    });
});
