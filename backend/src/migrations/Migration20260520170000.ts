import { Migration } from '@mikro-orm/migrations';

export class Migration20260520170000 extends Migration {

  override up(): void | Promise<void> {
    this.addSql(`create extension if not exists "pgcrypto";`);
    this.addSql(`alter table "article_tags" drop constraint "article_tags_pkey";`);
    this.addSql(`alter table "article_tags" add column "id" uuid not null default gen_random_uuid();`);
    this.addSql(`alter table "article_tags" add constraint "article_tags_pkey" primary key ("id");`);
    this.addSql(`alter table "article_tags" add constraint "article_tags_article_id_tag_id_unique" unique ("article_id", "tag_id");`);
  }

}
