import 'dotenv/config';

export default {
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env.DATABASE_URL || 'postgresql://postgres:root@localhost:5432/stock?schema=public',
  },
  generator: {
    client: {
      output: '../src/generated/prisma',
    },
  },
}