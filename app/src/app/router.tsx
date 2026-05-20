import { appBasename } from '@/library/appBasename';
import { Outlet, createBrowserRouter } from 'react-router-dom';
import EntryPage from './page';
import { LoginPage } from './views/auth/page';
import { AuthenticatedRoute } from './views/AuthenticatedRoute';
import ArticleDetailPage from './views/articles/ArticleDetailPage';
import ArticlesPage from './views/articles/page';
import ViewsLayout from './views/layout';
import SQLConsolePage from './views/sql-console/page';

export const ARTICLES_ROUTE = '/views/articles';
export const ARTICLE_ROUTE = `${ARTICLES_ROUTE}/:slug`;
export const SQL_CONSOLE_ROUTE = '/sql-console';
export const AUTH_ROUTE = '/auth';

/**
 * Navigate to this route after authentication
 */
export const DEFAULT_ENTRY_ROUTE = ARTICLES_ROUTE;

export const router = createBrowserRouter(
  [
    {
      path: '/',
      element: <EntryPage />
    },
    {
      path: AUTH_ROUTE,
      element: <LoginPage />
    },
    {
      element: (
        <AuthenticatedRoute>
          <ViewsLayout>
            <Outlet />
          </ViewsLayout>
        </AuthenticatedRoute>
      ),
      children: [
        {
          path: ARTICLES_ROUTE,
          element: <ArticlesPage />
        },
        {
          path: ARTICLE_ROUTE,
          element: <ArticleDetailPage />
        },
        {
          path: SQL_CONSOLE_ROUTE,
          element: <SQLConsolePage />
        }
      ]
    }
  ],
  { basename: appBasename() }
);
