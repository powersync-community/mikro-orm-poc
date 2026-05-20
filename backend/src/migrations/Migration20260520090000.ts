import { Migration } from '@mikro-orm/migrations';

export class Migration20260520090000 extends Migration {

  override up(): void | Promise<void> {
    this.addSql(`alter table "user" add column "refresh_token_id" varchar(255) null, add column "refresh_token_hash" varchar(255) null;`);
    this.addSql(`alter table "user" add constraint "user_refresh_token_id_unique" unique ("refresh_token_id");`);
  }

}
