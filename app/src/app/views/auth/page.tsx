import React from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { useFormik, type FormikHelpers } from 'formik';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/library/auth/AuthContext';
import { publicAssetPath } from '@/library/publicAsset';
import { DEFAULT_ENTRY_ROUTE } from '../../router';

type AuthFormValues = {
  fullName: string;
  email: string;
  password: string;
};

type AuthFormStatus = {
  submitError?: string;
};

function TabPanel(props: { children?: React.ReactNode; index: number; value: number }) {
  const { children, value, index } = props;
  return (
    <div role="tabpanel" hidden={value !== index}>
      {value === index && <Box sx={{ pt: 2 }}>{children}</Box>}
    </div>
  );
}

function BrandLogos() {
  return (
    <Stack direction="row" alignItems="center" justifyContent="center" useFlexGap sx={{ gap: 2.5 }}>
      <Box
        component="img"
        src={publicAssetPath('powersync-logo.svg')}
        alt="PowerSync"
        sx={{ width: 170, maxWidth: '46vw', height: 52, objectFit: 'contain' }}
      />
      <Typography variant="h5" sx={{ fontWeight: 800 }}>
        MikroORM
      </Typography>
    </Stack>
  );
}

export function LoginPage() {
  const [tab, setTab] = React.useState(0);
  const navigate = useNavigate();
  const auth = useAuth();
  const isSignIn = tab === 0;

  React.useEffect(() => {
    if (auth.isAuthenticated) {
      navigate(DEFAULT_ENTRY_ROUTE, { replace: true });
    }
  }, [auth.isAuthenticated, navigate]);

  const formik = useFormik<AuthFormValues>({
    initialValues: {
      fullName: '',
      email: '',
      password: '',
    },
    onSubmit: async (values, helpers: FormikHelpers<AuthFormValues>) => {
      helpers.setStatus(undefined);
      try {
        if (isSignIn) {
          await auth.signIn(values.email.trim(), values.password);
        } else {
          await auth.signUp({
            fullName: values.fullName.trim(),
            email: values.email.trim(),
            password: values.password,
          });
        }
        navigate(DEFAULT_ENTRY_ROUTE);
      } catch (err) {
        helpers.setStatus({
          submitError: err instanceof Error ? err.message : isSignIn ? 'Sign in failed' : 'Sign up failed',
        } satisfies AuthFormStatus);
      } finally {
        helpers.setSubmitting(false);
      }
    },
  });

  const authStatus = formik.status as AuthFormStatus | undefined;

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '420px 1fr' },
        bgcolor: 'background.default',
      }}
    >
      <Card
        sx={{
          borderRadius: 0,
          minHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          borderRight: { md: '1px solid' },
          borderColor: { md: 'divider' },
        }}
        elevation={0}
      >
        <CardContent sx={{ p: { xs: 3, sm: 5 } }}>
          <Stack alignItems="center" spacing={2.5} sx={{ mb: 3 }}>
            <BrandLogos />
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h4" component="h1" sx={{ mb: 0.75 }}>
                Blog sync demo
              </Typography>
              <Typography color="text.secondary" sx={{ maxWidth: 340 }}>
                Sign in to create articles and comments through the MikroORM backend.
              </Typography>
            </Box>
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" justifyContent="center">
              <Chip size="small" label="PostgreSQL" color="primary" variant="outlined" />
              <Chip size="small" label="PowerSync" color="secondary" variant="outlined" />
            </Stack>
          </Stack>

          <Tabs
            value={tab}
            onChange={(_, next) => {
              setTab(next);
              formik.setStatus(undefined);
            }}
            variant="fullWidth"
            textColor="primary"
            indicatorColor="primary"
            sx={{ borderBottom: 1, borderColor: 'divider' }}
          >
            <Tab label="Sign in" />
            <Tab label="Sign up" />
          </Tabs>

          {authStatus?.submitError ? (
            <Alert severity="error" sx={{ mb: 2, mt: 2 }}>
              {authStatus.submitError}
            </Alert>
          ) : null}

          <Box component="form" onSubmit={formik.handleSubmit}>
            <TabPanel value={tab} index={0}>
              <TextField fullWidth label="Email" name="email" type="email" value={formik.values.email} onChange={formik.handleChange} margin="normal" required disabled={formik.isSubmitting} />
              <TextField fullWidth label="Password" name="password" type="password" value={formik.values.password} onChange={formik.handleChange} margin="normal" required disabled={formik.isSubmitting} />
            </TabPanel>

            <TabPanel value={tab} index={1}>
              <TextField fullWidth label="Full name" name="fullName" value={formik.values.fullName} onChange={formik.handleChange} margin="normal" required disabled={formik.isSubmitting} />
              <TextField fullWidth label="Email" name="email" type="email" value={formik.values.email} onChange={formik.handleChange} margin="normal" required disabled={formik.isSubmitting} />
              <TextField fullWidth label="Password" name="password" type="password" value={formik.values.password} onChange={formik.handleChange} margin="normal" required disabled={formik.isSubmitting} />
            </TabPanel>

            <Button type="submit" fullWidth variant="contained" size="large" sx={{ mt: 2.5 }} disabled={formik.isSubmitting}>
              {formik.isSubmitting ? <CircularProgress size={24} /> : isSignIn ? 'Sign In' : 'Sign Up'}
            </Button>
          </Box>
        </CardContent>
      </Card>

      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'center',
          px: { md: 7, lg: 10 },
          background:
            'linear-gradient(135deg, rgba(37, 99, 235, 0.14), rgba(16, 185, 129, 0.10)), #0f172a',
          color: '#f8fafc',
        }}
      >
        <Typography variant="h2" sx={{ fontWeight: 800, maxWidth: 680, mb: 2 }}>
          Articles, comments, and tags synced into local SQLite.
        </Typography>
        <Typography sx={{ color: 'rgba(226, 232, 240, 0.84)', fontSize: '1.1rem', maxWidth: 620 }}>
          The backend owns writes through Fastify and MikroORM. PowerSync streams PostgreSQL changes to the browser for fast reads and offline inspection.
        </Typography>
      </Box>
    </Box>
  );
}
