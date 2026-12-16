# Migration bootstrap

The Prisma schema is `../schema.prisma`. The initial MySQL migration is generated on the first `npm run db:setup` by `../generate-migration.mjs` and written under `20261210000000_init_mysql/migration.sql`.

After setup, commit the generated migration SQL with the backend changes so every teammate applies the same schema using `npm run db:deploy`. For subsequent schema changes, use `npm run db:migrate` and commit each new Prisma migration directory.
