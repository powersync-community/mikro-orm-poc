# Change Log

## 0.0.1

- Initial experimental PowerSync MikroORM driver.
- Executes MikroORM-generated SQLite queries against an existing PowerSync local
  database.
- Provides `definePowerSyncSqliteConfig()` and `PowerSyncSqliteMikroORM`.
- Provides `toCompatibleQuery()` for PowerSync watched query hooks.
