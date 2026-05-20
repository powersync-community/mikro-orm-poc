import { Migration } from '@mikro-orm/migrations';

export class Migration20260520084056 extends Migration {

  override up(): void | Promise<void> {
    this.addSql(`create table "tag" ("id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "name" varchar(20) not null, primary key ("id"));`);

    this.addSql(`create table "user" ("id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "full_name" varchar(255) not null, "email" varchar(255) not null, "password" varchar(255) not null, "bio" text not null default '', "social" jsonb null, primary key ("id"));`);
    this.addSql(`alter table "user" add constraint "user_email_unique" unique ("email");`);

    this.addSql(`create table "article" ("id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "slug" varchar(255) not null, "title" varchar(255) not null, "description" varchar(1000) not null, "text" text not null, "author_id" uuid not null, primary key ("id"));`);
    this.addSql(`alter table "article" add constraint "article_slug_unique" unique ("slug");`);
    this.addSql(`create index "article_title_index" on "article" ("title");`);

    this.addSql(`create table "comment" ("id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "text" varchar(255) not null, "article_id" uuid not null, "author_id" uuid not null, "deleted_at" timestamptz null, primary key ("id"));`);

    this.addSql(`create table "article_tags" ("article_id" uuid not null, "tag_id" uuid not null, primary key ("article_id", "tag_id"));`);

    this.addSql(`alter table "article" add constraint "article_author_id_foreign" foreign key ("author_id") references "user" ("id");`);

    this.addSql(`alter table "comment" add constraint "comment_article_id_foreign" foreign key ("article_id") references "article" ("id");`);
    this.addSql(`alter table "comment" add constraint "comment_author_id_foreign" foreign key ("author_id") references "user" ("id");`);

    this.addSql(`alter table "article_tags" add constraint "article_tags_article_id_foreign" foreign key ("article_id") references "article" ("id") on update cascade on delete cascade;`);
    this.addSql(`alter table "article_tags" add constraint "article_tags_tag_id_foreign" foreign key ("tag_id") references "tag" ("id") on update cascade on delete cascade;`);
  }

}
