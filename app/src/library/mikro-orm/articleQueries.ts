import type { ClientEntityManager } from './MikroOrmContext';
import { LocalArticle, LocalArticleTag, LocalComment, LocalTag, LocalUser } from './entities';

export type ArticleListItem = LocalArticle & {
  authorName?: string | null;
  commentCount: number;
  tags: string[];
};

export type ArticleDetail = LocalArticle & {
  authorName?: string | null;
  tags: string[];
};

export type CommentListItem = LocalComment & {
  authorName?: string | null;
};

export async function listArticles(em: ClientEntityManager): Promise<ArticleListItem[]> {
  const articles = await em.find(LocalArticle, {}, { orderBy: { createdAt: 'desc' } });
  if (articles.length === 0) {
    return [];
  }

  const articleIds = articles.map((article) => article.id);
  const [authors, comments, articleTags] = await Promise.all([
    loadUsers(em, articles.map((article) => article.authorId)),
    em.find(LocalComment, { articleId: { $in: articleIds }, deletedAt: null }),
    em.find(LocalArticleTag, { articleId: { $in: articleIds } }),
  ]);
  const tags = await loadTags(em, articleTags.map((articleTag) => articleTag.tagId));

  return articles.map((article) => ({
    ...article,
    authorName: article.authorId ? authors.get(article.authorId)?.fullName : undefined,
    commentCount: comments.filter((comment) => comment.articleId === article.id).length,
    tags: articleTags
      .filter((articleTag) => articleTag.articleId === article.id)
      .map((articleTag) => tags.get(articleTag.tagId)?.name)
      .filter((tag): tag is string => Boolean(tag)),
  }));
}

export async function getArticleDetail(em: ClientEntityManager, slug: string): Promise<ArticleDetail | null> {
  const article = await em.findOne(LocalArticle, { slug });
  if (!article) {
    return null;
  }

  const [authors, articleTags] = await Promise.all([
    loadUsers(em, [article.authorId]),
    em.find(LocalArticleTag, { articleId: article.id }),
  ]);
  const tags = await loadTags(em, articleTags.map((articleTag) => articleTag.tagId));

  return {
    ...article,
    authorName: article.authorId ? authors.get(article.authorId)?.fullName : undefined,
    tags: articleTags
      .map((articleTag) => tags.get(articleTag.tagId)?.name)
      .filter((tag): tag is string => Boolean(tag)),
  };
}

export async function listArticleComments(em: ClientEntityManager, articleId: string): Promise<CommentListItem[]> {
  if (!articleId) {
    return [];
  }

  const comments = await em.find(
    LocalComment,
    { articleId, deletedAt: null },
    { orderBy: { createdAt: 'asc' } },
  );
  const authors = await loadUsers(em, comments.map((comment) => comment.authorId));

  return comments.map((comment) => ({
    ...comment,
    authorName: comment.authorId ? authors.get(comment.authorId)?.fullName : undefined,
  }));
}

async function loadUsers(em: ClientEntityManager, ids: Array<string | null | undefined>) {
  const userIds = uniqueStrings(ids);
  const users = userIds.length > 0 ? await em.find(LocalUser, { id: { $in: userIds } }) : [];
  return new Map(users.map((user) => [user.id, user]));
}

async function loadTags(em: ClientEntityManager, ids: Array<string | null | undefined>) {
  const tagIds = uniqueStrings(ids);
  const tags = tagIds.length > 0 ? await em.find(LocalTag, { id: { $in: tagIds } }) : [];
  return new Map(tags.map((tag) => [tag.id, tag]));
}

function uniqueStrings(values: Array<string | null | undefined>) {
  return [...new Set(values.filter((value): value is string => Boolean(value)))];
}
