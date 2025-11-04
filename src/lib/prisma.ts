import { PrismaClient } from '@prisma/client';

// Declare a global variable to hold the PrismaClient instance.
// This is necessary to prevent creating a new PrismaClient instance on every hot reload in development.
declare global {
  var prisma: PrismaClient | undefined;
}

const prisma = global.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}

export default prisma;
