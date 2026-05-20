import { ArticleSchema, ArticleTagSchema, CommentSchema, TagSchema, UserSchema } from './baseEntities';

export class LocalUser extends UserSchema.class {}
UserSchema.setClass(LocalUser);

export class LocalArticle extends ArticleSchema.class {}
ArticleSchema.setClass(LocalArticle);

export class LocalTag extends TagSchema.class {}
TagSchema.setClass(LocalTag);

export class LocalArticleTag extends ArticleTagSchema.class {}
ArticleTagSchema.setClass(LocalArticleTag);

export class LocalComment extends CommentSchema.class {}
CommentSchema.setClass(LocalComment);

export const CLIENT_ENTITIES = [LocalUser, LocalArticle, LocalTag, LocalArticleTag, LocalComment];
