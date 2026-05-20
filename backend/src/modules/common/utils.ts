import { type FastifyRequest } from 'fastify';
import { User } from '../user/user.entity.js';
import { type IArticle } from '../article/article.entity.js';

export function getUserFromToken(req: FastifyRequest): User {
  if (!req.user) {
    throw new AuthError('Please provide a valid token via Authorization header');
  }

  return req.user as User;
}

export function verifyArticlePermissions(user: User, article: IArticle): void {
  if (article.author.id !== user.id) {
    throw new Error('You are not the author of this article!');
  }
}

export class AuthError extends Error {}
