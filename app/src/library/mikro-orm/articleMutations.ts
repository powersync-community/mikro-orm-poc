import type { ClientEntityManager } from './MikroOrmContext';
import { LocalArticle, LocalComment } from './entities';

type CreateArticleValues = {
  authorId: string;
  title: string;
  description: string;
  text: string;
};

type CreateCommentValues = {
  articleId: string;
  authorId: string;
  text: string;
};

export async function createLocalArticle(em: ClientEntityManager, values: CreateArticleValues) {
  const now = new Date().toISOString();
  const article = em.create(LocalArticle, {
    id: crypto.randomUUID(),
    slug: slugify(values.title),
    title: values.title,
    description: values.description || values.text.slice(0, 999),
    text: values.text,
    authorId: values.authorId,
    createdAt: now,
    updatedAt: now,
  });

  await em.flush();
  return article;
}

export async function createLocalComment(em: ClientEntityManager, values: CreateCommentValues) {
  const now = new Date().toISOString();
  const comment = em.create(LocalComment, {
    id: crypto.randomUUID(),
    text: values.text,
    articleId: values.articleId,
    authorId: values.authorId,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  await em.flush();
  return comment;
}

function slugify(value: string) {
  const slug = value
    .toLowerCase()
    .replace(/[^\w ]+/g, '')
    .trim()
    .replace(/ +/g, '-');

  return slug || crypto.randomUUID();
}
