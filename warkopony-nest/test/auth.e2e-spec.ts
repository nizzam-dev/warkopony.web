import 'dotenv/config';

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import * as bcrypt from 'bcrypt';

import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { Role } from '../src/generated/prisma/client';

describe('Authentication & Authorization (e2e)', () => {
    let app: INestApplication;
    let prisma: PrismaService;

    let adminToken: string;
    let cashierToken: string;

    const adminEmail = 'e2e-admin@warkopony.test';
    const cashierEmail = 'e2e-cashier@warkopony.test';
    const createdUserEmail = 'e2e-created@warkopony.test';
    const password = 'TestPassword123';

    beforeAll(async () => {
        const moduleFixture: TestingModule =
            await Test.createTestingModule({
                imports: [AppModule],
            }).compile();

        app = moduleFixture.createNestApplication();

        app.useGlobalPipes(
            new ValidationPipe({
                whitelist: true,
                forbidNonWhitelisted: true,
                transform: true,
            }),
        );

        await app.init();

        prisma = app.get(PrismaService);

        // Bersihkan hanya akun khusus E2E.
        await prisma.user.deleteMany({
            where: {
                email: {
                    in: [adminEmail, cashierEmail, createdUserEmail],
                },
            },
        });

        const passwordHash = await bcrypt.hash(password, 12);

        await prisma.user.createMany({
            data: [
                {
                    name: 'E2E Admin',
                    email: adminEmail,
                    passwordHash,
                    role: Role.ADMIN,
                },
                {
                    name: 'E2E Cashier',
                    email: cashierEmail,
                    passwordHash,
                    role: Role.KASIR,
                },
            ],
        });

        // Login untuk memperoleh token yang digunakan di test berikutnya.
        const adminLogin = await request(app.getHttpServer())
            .post('/auth/login')
            .send({ email: adminEmail, password });

        adminToken = adminLogin.body.data.accessToken;

        const cashierLogin = await request(app.getHttpServer())
            .post('/auth/login')
            .send({ email: cashierEmail, password });

        cashierToken = cashierLogin.body.data.accessToken;
    });

    afterAll(async () => {
        if (prisma) {
            await prisma.user.deleteMany({
                where: {
                    email: {
                        in: [adminEmail, cashierEmail, createdUserEmail],
                    },
                },
            });
        }

        if (app) {
            await app.close();
        }
    });

    it('should login successfully', async () => {
        const response = await request(app.getHttpServer())
            .post('/auth/login')
            .send({
                email: adminEmail,
                password,
            })
            .expect(201);

        expect(response.body.data.accessToken).toBeDefined();
        expect(response.body.data.user.role).toBe('ADMIN');
    });

    it('should reject invalid password', async () => {
        await request(app.getHttpServer())
            .post('/auth/login')
            .send({
                email: adminEmail,
                password: 'WrongPassword123',
            })
            .expect(401);
    });

    it('should reject protected endpoint without token', async () => {
        await request(app.getHttpServer())
            .get('/reservation')
            .expect(401);
    });

    it('should allow ADMIN to access reservations', async () => {
        await request(app.getHttpServer())
            .get('/reservation')
            .set('Authorization', `Bearer ${adminToken}`)
            .expect(200);
    });

    it('should allow KASIR to access reservations', async () => {
        await request(app.getHttpServer())
            .get('/reservation')
            .set('Authorization', `Bearer ${cashierToken}`)
            .expect(200);
    });

    it('should reject KASIR when creating a user', async () => {
        await request(app.getHttpServer())
            .post('/users')
            .set('Authorization', `Bearer ${cashierToken}`)
            .send({
                name: 'Unauthorized User',
                email: createdUserEmail,
                password,
                role: 'KASIR',
            })
            .expect(403);
    });

    it('should allow ADMIN to create a user', async () => {
        const response = await request(app.getHttpServer())
            .post('/users')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                name: 'E2E Created User',
                email: createdUserEmail,
                password,
                role: 'KASIR',
            })
            .expect(201);

        expect(response.body.data.email).toBe(createdUserEmail);
        expect(response.body.data).not.toHaveProperty('passwordHash');
    });
});
