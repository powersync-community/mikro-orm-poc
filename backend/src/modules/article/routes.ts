import { type FastifyInstance } from 'fastify';
import { wrap, type EntityData } from '@mikro-orm/core';
import { initORM } from '../../db.js';
import { type IArticle } from './article.entity.js';
import { getUserFromToken, verifyArticlePermissions } from '../common/utils.js';

export async function registerArticleRoutes(app: FastifyInstance) {
  const db = initORM();

  // list articles
  app.get('/', async request => {
    const { limit, offset } = request.query as { limit?: number; offset?: number };

    const { items, total } = await db.article.listArticles({
      limit, offset, cache: 5_000,
    });

    return { items, total };
  });

  // article detail
  app.get('/:slug', async request => {
    const { slug } = request.params as { slug: string };
    return db.article.findOneOrFail({ $or: [{ slug }, { id: slug }] }, {
      populate: ['author', 'comments.author', 'text'],
    });
  });

  // create comment
  app.post('/:slug/comment', async request => {
    const { slug } = request.params as { slug: string };
    const { id, text } = request.body as { id?: string; text: string };
    const author = getUserFromToken(request);
    const article = await db.article.findOneOrFail({ $or: [{ slug }, { id: slug }] });
    const comment = db.comment.create({ id, author, article, text });

    // mention this is in fact a no-op, as it will be automatically propagated by setting Comment.author
    article.comments.add(comment);

    // mention we don't need to persist anything explicitly
    await db.em.flush();

    return comment;
  });

  // create article
  app.post('/', async request => {
    const { id, slug, title, description, text } = request.body as {
      id?: string;
      slug?: string;
      title: string;
      description: string;
      text: string;
    };
    const author = getUserFromToken(request);
    const article = db.article.create({
      id, slug, title, description, text,
      author,
    });

    await db.em.flush();

    return article;
  });

  // update article
  app.patch('/:id', async request => {
    const user = getUserFromToken(request);
    const params = request.params as { id: string };
    const article = await db.article.findOneOrFail(params.id);
    verifyArticlePermissions(user, article);
    wrap(article).assign(request.body as EntityData<IArticle>);
    await db.em.flush();

    return article;
  });

  // delete article
  app.delete('/:id', async request => {
    const user = getUserFromToken(request);
    const params = request.params as { id: string };
    const article = await db.article.findOne(params.id);

    if (!article) {
      return { notFound: true };
    }

    verifyArticlePermissions(user, article);
    // mention `nativeDelete` alternative if we don't care about validations much
    await db.em.remove(article).flush();

    return { success: true };
  });
}
