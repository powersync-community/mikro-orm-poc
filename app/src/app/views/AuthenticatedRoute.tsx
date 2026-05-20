import { AUTH_ROUTE } from '@/app/router';
import { useAuth } from '@/library/auth/AuthContext';
import { CircularProgress, Grid, styled } from '@mui/material';
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

type AuthenticatedRouteProps = {
  children: React.ReactNode;
};

/** Guards authenticated app routes until a backend session is available. */
export function AuthenticatedRoute({ children }: AuthenticatedRouteProps) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <S.MainGrid container>
        <S.CenteredGrid item xs={12}>
          <CircularProgress />
        </S.CenteredGrid>
      </S.MainGrid>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={AUTH_ROUTE} replace state={{ from: location }} />;
  }

  return children;
}

namespace S {
  export const CenteredGrid = styled(Grid)`
    display: flex;
    justify-content: center;
    align-items: center;
  `;

  export const MainGrid = styled(CenteredGrid)`
    min-height: 100vh;
  `;
}
