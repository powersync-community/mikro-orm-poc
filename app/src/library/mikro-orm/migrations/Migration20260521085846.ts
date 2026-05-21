import { Migration } from '@mikro-orm/migrations';

export class Migration20260521085846 extends Migration {

  override up(): void | Promise<void> {
    this.addSql(`create table \`article\` (\`id\` text not null primary key, \`created_at\` text null, \`updated_at\` text null, \`slug\` text null, \`title\` text not null, \`description\` text null, \`text\` text not null, \`author_id\` text null);`);

    this.addSql(`create table \`article_tags\` (\`id\` text not null primary key, \`article_id\` text not null, \`tag_id\` text not null);`);

    this.addSql(`create table \`comment\` (\`id\` text not null primary key, \`created_at\` text null, \`updated_at\` text null, \`text\` text not null, \`article_id\` text not null, \`author_id\` text null, \`deleted_at\` text null);`);

    this.addSql(`create table \`tag\` (\`id\` text not null primary key, \`created_at\` text null, \`updated_at\` text null, \`name\` text not null);`);

    this.addSql(`create table \`user\` (\`id\` text not null primary key, \`created_at\` text null, \`updated_at\` text null, \`full_name\` text null, \`email\` text null, \`bio\` text null, \`social\` text null);`);
  }

}
