
import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, Role } from '../src/generated/prisma/client';
import * as bcrypt from 'bcrypt';

async function main() {
    const connectionString = process.env.DATABASE_URL;
    const name = process.env.ADMIN_NAME?.trim();
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!connectionString || !name || !email || !password) {
        throw new Error(
            'DATABASE_URL, ADMIN_NAME, ADMIN_EMAIL, dan ADMIN_PASSWORD wajib diisi',
        );
    }

    if (Buffer.byteLength(password, 'utf8') > 72) {
        throw new Error('ADMIN_PASSWORD maksimal 72 byte');
    }

    const adapter = new PrismaPg(connectionString);
    const prisma = new PrismaClient({ adapter });

    try {
        const existingAdmin = await prisma.user.findUnique({
            where: { email },
            select: { id: true },
        });

        if (existingAdmin) {
            console.log(`User ${email} sudah ada. Seeder dilewati.`);
            return;
        }

        const passwordHash = await bcrypt.hash(password, 12);

        await prisma.user.create({
            data: {
                name,
                email,
                passwordHash,
                role: Role.ADMIN,
            },
        });

        console.log(`ADMIN ${email} berhasil dibuat.`);
    } finally {
        await prisma.$disconnect();
    }
}

main().catch((error) => {
    console.error('Seeder gagal:', error);
    process.exitCode = 1;
});
