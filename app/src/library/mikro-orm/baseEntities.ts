// Keep this file limited to base MikroORM entity-schema declarations. The goal
// is to make it easy to replace with generated client SQLite mappings later,
// while keeping hand-written extension classes in entities.ts.
import { defineEntity, p } from '@powersync/mikro-orm';

export const UserSchema = defineEntity({
  name: 'LocalUser',
  tableName: 'user',
  properties: {
    id: p.uuid().primary(),
    createdAt: p.string().nullable().name('created_at'),
    updatedAt: p.string().nullable().name('updated_at'),
    fullName: p.string().nullable().name('full_name'),
    email: p.string().nullable(),
    bio: p.string().nullable(),
    social: p.string().nullable(),
  },
});

export const ArticleSchema = defineEntity({
  name: 'LocalArticle',
  tableName: 'article',
  properties: {
    id: p.uuid().primary(),
    createdAt: p.string().nullable().name('created_at'),
    updatedAt: p.string().nullable().name('updated_at'),
    slug: p.string().nullable(),
    title: p.string(),
    description: p.string().nullable(),
    text: p.string(),
    authorId: p.string().nullable().name('author_id'),
  },
});

export const TagSchema = defineEntity({
  name: 'LocalTag',
  tableName: 'tag',
  properties: {
    id: p.uuid().primary(),
    createdAt: p.string().nullable().name('created_at'),
    updatedAt: p.string().nullable().name('updated_at'),
    name: p.string(),
  },
});

export const ArticleTagSchema = defineEntity({
  name: 'LocalArticleTag',
  tableName: 'article_tags',
  properties: {
    id: p.uuid().primary(),
    articleId: p.string().name('article_id'),
    tagId: p.string().name('tag_id'),
  },
});

export const CommentSchema = defineEntity({
  name: 'LocalComment',
  tableName: 'comment',
  properties: {
    id: p.uuid().primary(),
    createdAt: p.string().nullable().name('created_at'),
    updatedAt: p.string().nullable().name('updated_at'),
    text: p.string(),
    articleId: p.string().name('article_id'),
    authorId: p.string().nullable().name('author_id'),
    deletedAt: p.string().nullable().name('deleted_at'),
  },
});
