import { AbstractPowerSyncDatabase, PowerSyncBackendConnector, UpdateType } from '@powersync/web';

const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL ?? 'http://localhost:3001').replace(/\/$/, '');

export class DemoConnector implements PowerSyncBackendConnector {
  readonly powersyncUrl: string;
  private authToken: string | null = null;

  constructor() {
    this.powersyncUrl = import.meta.env.VITE_POWERSYNC_URL ?? 'http://localhost:8080';
  }

  setAuthToken(token: string | null) {
    this.authToken = token;
  }

  async fetchCredentials() {
    if (!this.authToken) {
      throw new Error('Not authenticated');
    }

    return {
      endpoint: this.powersyncUrl,
      token: this.authToken,
    };
  }

  async uploadData(database: AbstractPowerSyncDatabase): Promise<void> {
    const transaction = await database.getNextCrudTransaction();
    if (!transaction) {
      return;
    }

    if (!this.authToken) {
      throw new Error('Not authenticated');
    }

    for (const op of transaction.crud) {
      if (op.op !== UpdateType.PUT) {
        throw new Error(`Local ${op.op} operations are not supported yet for ${op.table}.`);
      }

      if (op.table === 'article') {
        await this.backendRequest('/article', {
          id: op.id,
          slug: stringValue(op.opData?.slug),
          title: stringValue(op.opData?.title),
          description: stringValue(op.opData?.description),
          text: stringValue(op.opData?.text),
        });
        continue;
      }

      if (op.table === 'comment') {
        const articleId = stringValue(op.opData?.article_id ?? op.opData?.articleId);
        await this.backendRequest(`/article/${articleId}/comment`, {
          id: op.id,
          text: stringValue(op.opData?.text),
        });
        continue;
      }

      throw new Error(`Local writes are not supported yet for ${op.table}.`);
    }

    await transaction.complete();
  }

  private async backendRequest(path: string, body: Record<string, unknown>) {
    const response = await fetch(`${BACKEND_URL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.authToken}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => undefined);
      throw new Error(data?.error ?? `Upload failed with status ${response.status}`);
    }
  }
}

function stringValue(value: unknown) {
  return typeof value === 'string' ? value : '';
}
