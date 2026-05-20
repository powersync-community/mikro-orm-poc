/**
 * Runs the local PowerSync + Postgres Docker stack, backend API, and Vite app.
 */
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const ENV_FILE = fs.existsSync(path.join(REPO_ROOT, '.env'))
  ? path.join(REPO_ROOT, '.env')
  : path.join(REPO_ROOT, '.env.template');

const color = {
  blue: (value: string) => `\x1b[34m${value}\x1b[0m`,
  bold: (value: string) => `\x1b[1m${value}\x1b[0m`,
  cyan: (value: string) => `\x1b[36m${value}\x1b[0m`,
  green: (value: string) => `\x1b[32m${value}\x1b[0m`,
  red: (value: string) => `\x1b[31m${value}\x1b[0m`,
  yellow: (value: string) => `\x1b[33m${value}\x1b[0m`,
};

function logStep(message: string) {
  console.info(`${color.blue(color.bold('[local-dev]'))} ${message}`);
}

function logError(error: unknown) {
  console.error(
    `${color.red(color.bold('[local-dev:error]'))} ${error instanceof Error ? error.stack : String(error)}`
  );
}

async function run() {
  const env = {
    ...process.env,
    ...readEnvFile(ENV_FILE),
  };
  const backendPort = env.BACKEND_PORT ?? '3001';
  const vitePort = env.VITE_PORT ?? '5173';
  env.BACKEND_PORT = backendPort;
  env.VITE_PORT = vitePort;
  env.VITE_BACKEND_URL ??= `http://localhost:${backendPort}`;
  env.PS_JWKS_URL = `http://host.docker.internal:${backendPort}/.well-known/jwks.json`;
  env.VITE_POWERSYNC_URL ??= `http://localhost:${env.PS_PORT ?? '8080'}`;

  logStep(`Using ${color.yellow(path.relative(REPO_ROOT, ENV_FILE))} for local environment variables.`);
  await freeOwnedPort('backend', backendPort);
  await freeOwnedPort('Vite', vitePort);

  logStep(`Starting ${color.cyan('Postgres')} and ${color.cyan('PowerSync')} services with the PowerSync CLI...`);
  await runCommand('pnpm', ['exec', 'powersync', 'docker', 'start', '--directory', 'powersync'], {
    cwd: REPO_ROOT,
    env,
  });

  logStep(
    `Starting ${color.green('backend')} on port ${backendPort} and ${color.green('Vite')} on port ${vitePort} with PowerSync at ${
      env.VITE_POWERSYNC_URL
    }...`
  );
  const backend = spawnProcess('pnpm', ['--filter', '@mikro-orm/getting-started', 'start'], {
    cwd: REPO_ROOT,
    env,
    name: 'backend',
  });
  const vite = spawnProcess('pnpm', ['--filter', '@powersync/mikro-orm-articles-demo', 'dev', '--', '--port', vitePort, '--strictPort'], {
    cwd: REPO_ROOT,
    env,
    name: 'vite',
  });

  await watchDevProcesses([backend, vite]);
}

async function watchDevProcesses(children: ChildProcess[]) {
  const stopAll = async () => {
    await Promise.all(children.map(stopChildProcess));
  };

  process.once('SIGINT', () => {
    void stopAll().finally(() => process.exit(130));
  });
  process.once('SIGTERM', () => {
    void stopAll().finally(() => process.exit(143));
  });

  await new Promise<void>((resolve, reject) => {
    for (const child of children) {
      child.once('exit', (code, signal) => {
        void stopAll().finally(() => {
          if (code === 0) {
            resolve();
          } else {
            reject(new Error(`${child.spawnargs.join(' ')} exited with ${signal ?? code}`));
          }
        });
      });
    }
  });
}

function readEnvFile(filePath: string) {
  const env: NodeJS.ProcessEnv = {};
  const content = fs.readFileSync(filePath, 'utf8');

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim().replace(/^['"]|['"]$/g, '');
    env[key] = expandEnvValue(value, { ...process.env, ...env });
  }

  return env;
}

function expandEnvValue(value: string, env: NodeJS.ProcessEnv) {
  return value.replace(/\$\{([^}]+)\}/g, (_, key: string) => env[key] ?? '');
}

async function freeOwnedPort(name: string, port: string | undefined) {
  if (!port) {
    return;
  }

  const pids = await findPidsUsingPort(port);
  if (pids.length === 0) {
    return;
  }

  logStep(`Stopping ${color.yellow(name)} process${pids.length === 1 ? '' : 'es'} on port ${port}: ${pids.join(', ')}`);
  for (const pid of pids) {
    try {
      process.kill(pid, 'SIGTERM');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ESRCH') {
        throw error;
      }
    }
  }

  const released = await waitForPortRelease(port, 5_000);
  if (released) {
    return;
  }

  logStep(`Port ${port} is still busy; forcing shutdown for ${pids.join(', ')}`);
  for (const pid of pids) {
    try {
      process.kill(pid, 'SIGKILL');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ESRCH') {
        throw error;
      }
    }
  }

  if (!(await waitForPortRelease(port, 2_000))) {
    throw new Error(`Port ${port} is still in use after stopping ${name}.`);
  }
}

async function findPidsUsingPort(port: string) {
  if (process.platform === 'win32') {
    return [];
  }

  const output = await collectCommandOutput('lsof', ['-ti', `tcp:${port}`], { cwd: REPO_ROOT, env: process.env });
  return [...new Set(output
    .split(/\s+/)
    .map((value) => Number(value))
    .filter((pid) => Number.isInteger(pid) && pid > 0 && pid !== process.pid))];
}

async function waitForPortRelease(port: string, timeoutMs: number) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if ((await findPidsUsingPort(port)).length === 0) {
      return true;
    }
    await delay(200);
  }

  return (await findPidsUsingPort(port)).length === 0;
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function collectCommandOutput(command: string, args: string[], options: SpawnOptions) {
  return new Promise<string>((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: options.env,
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: process.platform === 'win32',
    });
    const chunks: Buffer[] = [];
    const errorChunks: Buffer[] = [];

    child.stdout?.on('data', (chunk: Buffer) => chunks.push(chunk));
    child.stderr?.on('data', (chunk: Buffer) => errorChunks.push(chunk));
    child.once('error', reject);
    child.once('exit', (code) => {
      if (code === 0 || code === 1) {
        resolve(Buffer.concat(chunks).toString('utf8'));
      } else {
        const stderr = Buffer.concat(errorChunks).toString('utf8').trim();
        reject(new Error(`${command} ${args.join(' ')} ended with code ${code}${stderr ? `: ${stderr}` : ''}`));
      }
    });
  });
}

async function runCommand(command: string, args: string[], options: SpawnOptions) {
  await new Promise<void>((resolve, reject) => {
    const child = spawnProcess(command, args, options);
    child.once('error', reject);
    child.once('exit', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} ${args.join(' ')} ended with code ${code}`));
      }
    });
  });
}

type SpawnOptions = {
  cwd: string;
  env: NodeJS.ProcessEnv;
  name?: string;
};

function spawnProcess(command: string, args: string[], options: SpawnOptions) {
  const child = spawn(command, args, {
    cwd: options.cwd,
    env: options.env,
    stdio: 'inherit',
    detached: process.platform !== 'win32',
    shell: process.platform === 'win32',
  });

  child.once('error', (error) => {
    logError(new Error(`${options.name ?? command} failed to start`, { cause: error }));
  });

  return child;
}

async function stopChildProcess(child: ChildProcess) {
  if (child.exitCode !== null || child.killed) {
    return;
  }

  await new Promise<void>((resolve) => {
    child.once('exit', () => resolve());
    if (process.platform === 'win32' || !child.pid) {
      child.kill('SIGTERM');
      return;
    }

    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch {
      child.kill('SIGTERM');
    }
  });
}

run().catch((error) => {
  logError(error);
  process.exitCode = 1;
});
