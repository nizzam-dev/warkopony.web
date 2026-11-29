
import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';

import { Prisma, Role } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserService {
    constructor(
        private readonly prisma: PrismaService,
    ) {}

    async createUser(
        name: string,
        email: string,
        password: string,
        role: Role = Role.KASIR,
    ) {
        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await this.prisma.user.findUnique({
            where: { email: normalizedEmail },
        });

        if (existingUser) {
            throw new ConflictException('Email sudah digunakan');
        }

        const passwordHash = await bcrypt.hash(password, 12);

        try {
            const user = await this.prisma.user.create({
                data: {
                    name,
                    email: normalizedEmail,
                    passwordHash,
                    role,
                },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    role: true,
                    createdAt: true,
                },
            });

            return {
                status: 'success',
                data: user,
            };
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2002'
            ) {
                throw new ConflictException('Email sudah digunakan');
            }

            throw error;
        }
    }

    async findAllUsers() {
        const users = await this.prisma.user.findMany({
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true,
            },
            orderBy: {
                id: 'asc',
            },
        });

        return {
            status: 'success',
            data: users,
        };
    }

    async deleteUser(targetId: number, currentUserId: number) {
        if (targetId === currentUserId) {
            throw new BadRequestException(
                'Tidak dapat menghapus akun sendiri',
            );
        }

        try {
            await this.prisma.$transaction(
                async (tx) => {
                    const target = await tx.user.findUnique({
                        where: { id: targetId },
                        select: {
                            id: true,
                            role: true,
                        },
                    });

                    if (!target) {
                        throw new NotFoundException(
                            'User tidak ditemukan',
                        );
                    }

                    if (target.role === Role.ADMIN) {
                        const adminCount = await tx.user.count({
                            where: { role: Role.ADMIN },
                        });

                        if (adminCount <= 1) {
                            throw new BadRequestException(
                                'Tidak dapat menghapus ADMIN terakhir',
                            );
                        }
                    }

                    await tx.user.delete({
                        where: { id: targetId },
                    });
                },
                {
                    isolationLevel:
                        Prisma.TransactionIsolationLevel.Serializable,
                },
            );

            return {
                status: 'success',
                message: 'User berhasil dihapus',
            };
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2025'
            ) {
                throw new NotFoundException('User tidak ditemukan');
            }

            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2034'
            ) {
                throw new ConflictException(
                    'Terjadi perubahan data bersamaan, silakan coba lagi',
                );
            }

            throw error;
        }
    }
}
