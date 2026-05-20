import React from 'react';
import { NavigationPage } from '@/components/navigation/NavigationPage';
import { useAuth } from '@/library/auth/AuthContext';
import { createLocalArticle } from '@/library/mikro-orm/articleMutations';
import type { ArticleListItem } from '@/library/mikro-orm/articleQueries';
import { LocalArticle, LocalArticleTag, LocalComment, LocalTag, LocalUser } from '@/library/mikro-orm/entities';
import { useClientOrm } from '@/library/mikro-orm/MikroOrmContext';
import { useMikroOrmQuery } from '@/library/mikro-orm/useMikroOrmQuery';
import AddIcon from '@mui/icons-material/Add';
import ArticleIcon from '@mui/icons-material/Article';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { ARTICLE_ROUTE } from '@/app/router';

type ArticleFormValues = {
  title: string;
  description: string;
  text: string;
};

export default function ArticlesPage() {
  const navigate = useNavigate();
  const auth = useAuth();
  const orm = useClientOrm();
  const [openCreate, setOpenCreate] = React.useState(false);
  const [formValues, setFormValues] = React.useState<ArticleFormValues>({ title: '', description: '', text: '' });
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const { data: articleRows } = useMikroOrmQuery((em) =>
    em.createQueryBuilder(LocalArticle).select('*').orderBy({ createdAt: 'desc' })
  );
  const { data: users } = useMikroOrmQuery((em) => em.createQueryBuilder(LocalUser).select('*'));
  const { data: comments } = useMikroOrmQuery((em) =>
    em.createQueryBuilder(LocalComment).select('*').where({ deletedAt: null })
  );
  const { data: articleTags } = useMikroOrmQuery((em) =>
    em.createQueryBuilder(LocalArticleTag).select('*')
  );
  const { data: tags } = useMikroOrmQuery((em) => em.createQueryBuilder(LocalTag).select('*'));

  const articles = React.useMemo<ArticleListItem[]>(() => {
    const usersById = new Map(users.map((user) => [user.id, user]));
    const tagsById = new Map(tags.map((tag) => [tag.id, tag]));

    return articleRows.map((article) => ({
      ...article,
      authorName: article.authorId ? usersById.get(article.authorId)?.fullName : undefined,
      commentCount: comments.filter((comment) => comment.articleId === article.id).length,
      tags: articleTags
        .filter((articleTag) => articleTag.articleId === article.id)
        .map((articleTag) => tagsById.get(articleTag.tagId)?.name)
        .filter((tag): tag is string => Boolean(tag))
    }));
  }, [articleRows, articleTags, comments, tags, users]);

  const updateForm = (key: keyof ArticleFormValues) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setFormValues((current) => ({ ...current, [key]: event.target.value }));
  };

  const createArticle = async () => {
    setSubmitError(null);
    setSubmitting(true);
    try {
      if (!auth.user?.id) {
        throw new Error('Please sign in again before creating an article.');
      }

      await createLocalArticle(orm.em.fork({ clear: true }), {
        authorId: auth.user.id,
        title: formValues.title.trim(),
        description: formValues.description.trim(),
        text: formValues.text.trim(),
      });
      setFormValues({ title: '', description: '', text: '' });
      setOpenCreate(false);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Could not create article');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <NavigationPage title="Articles">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, alignItems: 'center' }}>
          <Typography color="text.secondary" sx={{ maxWidth: 620 }}>
            Articles are written through the MikroORM backend and streamed into this local SQLite database by PowerSync.
          </Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpenCreate(true)}>
            New article
          </Button>
        </Box>

        <Grid container spacing={2}>
          {articles.map((article) => (
            <Grid item xs={12} md={6} xl={4} key={article.id}>
              <Paper variant="outlined" sx={{ height: '100%', overflow: 'hidden' }}>
                <List disablePadding>
                  <ListItemButton onClick={() => navigate(ARTICLE_ROUTE.replace(':slug', article.slug ?? article.id))}>
                    <ArticleIcon color="primary" sx={{ mr: 2 }} />
                    <ListItemText
                      primary={article.title}
                      secondaryTypographyProps={{ component: 'div' }}
                      secondary={
                        <Stack spacing={1} sx={{ mt: 1 }}>
                          <Typography component="span" variant="body2" color="text.secondary">
                            {article.description}
                          </Typography>
                          <Stack direction="row" gap={0.75} flexWrap="wrap">
                            <Chip size="small" label={article.authorName ?? 'Unknown author'} variant="outlined" />
                            <Chip size="small" label={`${article.commentCount} comments`} variant="outlined" />
                            {article.tags.map((tag) => (
                              <Chip key={tag} size="small" label={tag} />
                            ))}
                          </Stack>
                        </Stack>
                      }
                    />
                  </ListItemButton>
                </List>
              </Paper>
            </Grid>
          ))}
        </Grid>

        {articles.length === 0 ? (
          <Paper variant="outlined" sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="h6">No articles yet</Typography>
            <Typography color="text.secondary">Create one to see PostgreSQL changes stream into the app.</Typography>
          </Paper>
        ) : null}
      </Box>

      <Dialog open={openCreate} onClose={() => setOpenCreate(false)} fullWidth maxWidth="sm">
        <DialogTitle>New article</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          {submitError ? <Typography color="error">{submitError}</Typography> : null}
          <TextField label="Title" value={formValues.title} onChange={updateForm('title')} autoFocus />
          <TextField label="Description" value={formValues.description} onChange={updateForm('description')} />
          <TextField label="Body" value={formValues.text} onChange={updateForm('text')} multiline minRows={6} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenCreate(false)}>Cancel</Button>
          <Button variant="contained" onClick={createArticle} disabled={submitting || !formValues.title.trim() || !formValues.text.trim()}>
            Create
          </Button>
        </DialogActions>
      </Dialog>
    </NavigationPage>
  );
}
