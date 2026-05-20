import { wrap, type EntityData } from '@mikro-orm/core';
import { type FastifyInstance } from 'fastify';
import { randomBytes, randomUUID } from 'node:crypto';
import { hash, verify } from 'argon2';
import { z } from 'zod';
import { JWT_KEY_ID } from '../../auth/keys.js';
import { initORM } from '../../db.js';
import { type User } from './user.entity.js';
import { AuthError, getUserFromToken } from '../common/utils.js';

const socialSchema = z.object({
  twitter: z.string().optional(),
  facebook: z.string().optional(),
  linkedin: z.string().optional(),
});

const userSchema = z.object({
  email: z.string(),
  fullName: z.string(),
  password: z.string(),
  bio: z.string().optional(),
  social: socialSchema.optional(),
});

const refreshTokenSchema = z.object({
  refreshToken: z.string(),
});

function signUserToken(app: FastifyInstance, user: User) {
  return app.jwt.sign({}, {
    sub: user.id,
    kid: JWT_KEY_ID,
    keyid: JWT_KEY_ID,
    aud: 'powersync-dev',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
    algorithm: 'RS256',
  });
}

function createRefreshToken() {
  const tokenId = randomUUID();
  const secret = randomBytes(32).toString('base64url');

  return {
    tokenId,
    secret,
    token: `${tokenId}.${secret}`,
  };
}

async function issueSessionTokens(app: FastifyInstance, user: User) {
  const refreshToken = createRefreshToken();
  user.refreshTokenId = refreshToken.tokenId;
  user.refreshTokenHash = await hash(refreshToken.secret);
  user.token = signUserToken(app, user);
  user.refreshToken = refreshToken.token;
}

export async function registerUserRoutes(app: FastifyInstance) {
  const db = initORM();

  // register new user
  app.post('/sign-up', async request => {
    const dto = userSchema.parse(request.body);

    if (await db.user.exists(dto.email)) {
      throw new Error('This email is already registered, maybe you want to sign in?');
    }

    // thanks to zod, our `dto` is fully typed and passes the `em.create()` checks
    const user = db.user.create(dto);
    await db.em.flush(); // no need for explicit `em.persist()` when we use `em.create()`

    // after flush, we have the `user.id` set
    await issueSessionTokens(app, user);
    await db.em.flush();

    return user;
  });

  // login existing user
  app.post('/sign-in', async request => {
    const { email, password } = request.body as { email: string; password: string };
    const user = await db.user.login(email, password);
    await issueSessionTokens(app, user);
    await db.em.flush();

    return user;
  });

  app.post('/refresh', async request => {
    const { refreshToken } = refreshTokenSchema.parse(request.body);
    const [refreshTokenId, secret] = refreshToken.split('.');

    if (!refreshTokenId || !secret) {
      throw new AuthError('Invalid refresh token');
    }

    const user = await db.user.findOne({ refreshTokenId }, { populate: ['refreshTokenHash'] });
    if (!user?.refreshTokenHash || !(await verify(user.refreshTokenHash, secret))) {
      throw new AuthError('Invalid refresh token');
    }

    await issueSessionTokens(app, user);
    await db.em.flush();

    return user;
  });

  app.get('/profile', async request => {
    const user = getUserFromToken(request);
    return user;
  });

  app.patch('/profile', async request => {
    const user = getUserFromToken(request);
    wrap(user).assign(request.body as EntityData<User>);
    await db.em.flush();
    return user;
  });
}
