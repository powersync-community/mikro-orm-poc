import React from 'react';
import { ARTICLES_ROUTE } from '@/app/router';
import { NavigationPage } from '@/components/navigation/NavigationPage';
import { useAuth } from '@/library/auth/AuthContext';
import { createLocalComment } from '@/library/mikro-orm/articleMutations';
import type { ArticleDetail, CommentListItem } from '@/library/mikro-orm/articleQueries';
import { LocalArticle, LocalArticleTag, LocalComment, LocalTag, LocalUser } from '@/library/mikro-orm/entities';
import { useClientOrm } from '@/library/mikro-orm/MikroOrmContext';
import { useMikroOrmQuery } from '@/library/mikro-orm/useMikroOrmQuery';
import SendIcon from '@mui/icons-material/Send';
import { Box, Button, Chip, Divider, Paper, Stack, TextField, Typography } from '@mui/material';
import { Link, useParams } from 'react-router-dom';

export default function ArticleDetailPage() {
  const { slug = '' } = useParams();
  const auth = useAuth();
  const orm = useClientOrm();
  const [commentText, setCommentText] = React.useState('');
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const { data: articleRows } = useMikroOrmQuery(
    (em) => em.createQueryBuilder(LocalArticle).select('*').where({ slug }).limit(1),
    [slug]
  );
  const articleRow = articleRows[0] ?? null;
  const articleId = articleRow?.id ?? '';
  const { data: users } = useMikroOrmQuery((em) => em.createQueryBuilder(LocalUser).select('*'));
  const { data: articleTags } = useMikroOrmQuery(
    (em) => em.createQueryBuilder(LocalArticleTag).select('*').where({ articleId }),
    [articleId]
  );
  const { data: tags } = useMikroOrmQuery((em) => em.createQueryBuilder(LocalTag).select('*'));
  const { data: commentRows } = useMikroOrmQuery(
    (em) =>
      em.createQueryBuilder(LocalComment).select('*').where({ articleId, deletedAt: null }).orderBy({ createdAt: 'asc' }),
    [articleId]
  );

  const article = React.useMemo<ArticleDetail | null>(() => {
    if (!articleRow) {
      return null;
    }

    const usersById = new Map(users.map((user) => [user.id, user]));
    const tagsById = new Map(tags.map((tag) => [tag.id, tag]));

    return {
      ...articleRow,
      authorName: articleRow.authorId ? usersById.get(articleRow.authorId)?.fullName : undefined,
      tags: articleTags
        .map((articleTag) => tagsById.get(articleTag.tagId)?.name)
        .filter((tag): tag is string => Boolean(tag))
    };
  }, [articleRow, articleTags, tags, users]);

  const comments = React.useMemo<CommentListItem[]>(() => {
    const usersById = new Map(users.map((user) => [user.id, user]));

    return commentRows.map((comment) => ({
      ...comment,
      authorName: comment.authorId ? usersById.get(comment.authorId)?.fullName : undefined
    }));
  }, [commentRows, users]);

  const createComment = async () => {
    const text = commentText.trim();
    if (!text || !article) {
      return;
    }

    setSubmitError(null);
    try {
      if (!auth.user?.id) {
        throw new Error('Please sign in again before commenting.');
      }

      await createLocalComment(orm.em.fork({ clear: true }), {
        articleId: article.id,
        authorId: auth.user.id,
        text,
      });
      setCommentText('');
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Could not create comment');
    }
  };

  if (!article) {
    return (
      <NavigationPage title="Article">
        <Paper variant="outlined" sx={{ p: 4 }}>
          <Typography variant="h6">Article not found locally yet</Typography>
          <Button component={Link} to={ARTICLES_ROUTE} sx={{ mt: 2 }}>
            Back to articles
          </Button>
        </Paper>
      </NavigationPage>
    );
  }

  return (
    <NavigationPage title={article.title ?? 'Article'}>
      <Stack spacing={2.5}>
        <Button component={Link} to={ARTICLES_ROUTE} sx={{ alignSelf: 'flex-start' }}>
          Back to articles
        </Button>

        <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 } }}>
          <Stack spacing={2}>
            <Box>
              <Typography variant="h3" sx={{ fontWeight: 800 }}>
                {article.title}
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                {article.description}
              </Typography>
            </Box>
            <Stack direction="row" gap={1} flexWrap="wrap">
              <Chip label={article.authorName ?? 'Unknown author'} variant="outlined" />
              {article.tags.map((tag) => (
                <Chip key={tag} label={tag} />
              ))}
            </Stack>
            <Divider />
            <Typography sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.75 }}>{article.text}</Typography>
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 } }}>
          <Typography variant="h5" sx={{ mb: 2 }}>
            Comments
          </Typography>
          <Stack spacing={1.5}>
            {comments.map((comment) => (
              <Box key={comment.id} sx={{ borderBottom: '1px solid', borderColor: 'divider', pb: 1.5 }}>
                <Typography sx={{ fontWeight: 700 }}>{comment.authorName ?? 'Unknown author'}</Typography>
                <Typography color="text.secondary">{comment.text}</Typography>
              </Box>
            ))}
            {comments.length === 0 ? <Typography color="text.secondary">No comments yet.</Typography> : null}
          </Stack>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 2 }}>
            <TextField
              fullWidth
              label="Add a comment"
              value={commentText}
              onChange={(event) => setCommentText(event.target.value)}
              multiline
              minRows={2}
            />
            <Button variant="contained" endIcon={<SendIcon />} onClick={createComment} disabled={!commentText.trim()}>
              Post
            </Button>
          </Stack>
          {submitError ? (
            <Typography color="error" sx={{ mt: 1 }}>
              {submitError}
            </Typography>
          ) : null}
        </Paper>
      </Stack>
    </NavigationPage>
  );
}
