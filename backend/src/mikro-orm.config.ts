import { defineConfig } from '@mikro-orm/postgresql';
import { UserSchema, SocialSchema } from './modules/user/user.entity.js';
import { ArticleSchema } from './modules/article/article.entity.js';
import { ArticleListingSchema } from './modules/article/article-listing.entity.js';
import { TagSchema } from './modules/article/tag.entity.js';
import { CommentSchema } from './modules/article/comment.entity.js';
import { SeedManager } from '@mikro-orm/seeder';
import { Migrator } from '@mikro-orm/migrations';
import { SoftDeleteSubscriber } from './modules/common/soft-delete.subscriber.js';

export default defineConfig({
  ...(process.env.DATABASE_URL
    ? { clientUrl: process.env.DATABASE_URL }
    : {
        host: process.env.POSTGRES_HOST ?? 'localhost',
        port: Number(process.env.POSTGRES_PORT ?? 5432),
        user: process.env.POSTGRES_USER ?? 'postgres',
        password: process.env.POSTGRES_PASSWORD ?? 'postgres',
        dbName: process.env.POSTGRES_DB ?? 'powersync_mikro_orm',
      }),
  // explicitly list your entities
  entities: [UserSchema, SocialSchema, ArticleSchema, ArticleListingSchema, TagSchema, CommentSchema],
  // enable debug mode to log SQL queries and discovery information
  debug: true,
  extensions: [SeedManager, Migrator],
  subscribers: [new SoftDeleteSubscriber()],
});
