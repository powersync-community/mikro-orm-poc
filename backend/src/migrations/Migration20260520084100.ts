import { Migration } from '@mikro-orm/migrations';

export class Migration20260520084100 extends Migration {

  override up(): void {
    this.addSql(`create publication powersync for table "user", "article", "tag", "article_tags", "comment";`);
  }

  override down(): void {
    this.addSql(`drop publication if exists powersync;`);
  }

}
