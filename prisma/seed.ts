import "dotenv/config";
import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = 'admin@taskflow.local';
  
  // Check if admin already exists
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (existingAdmin) {
    console.log('Super Admin already exists. Email:', adminEmail);
    return;
  }

  // Hash password
  const hashedPassword = await bcrypt.hash('admin123', 12);

  // Create Super Admin
  const admin = await prisma.user.create({
    data: {
      name: 'System Admin',
      email: adminEmail,
      password: hashedPassword,
      role: Role.SUPER_ADMIN,
      isActive: true,
      mustChangePassword: false, 
    },
  });

  console.log('Created Super Admin user:');
  console.log('Email:', admin.email);
  console.log('Password: admin123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
