import React from 'react';
import { CircularProgress, Grid, styled } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/library/auth/AuthContext';
import { ARTICLES_ROUTE, AUTH_ROUTE } from './router';

/** Entry route that sends users to articles or auth based on their backend session. */
export default function EntryPage() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading } = useAuth();

  React.useEffect(() => {
    if (isLoading) {
      return;
    }

    if (isAuthenticated) {
      navigate(ARTICLES_ROUTE);
    } else {
      navigate(AUTH_ROUTE);
    }
  }, [isAuthenticated, isLoading, navigate]);

  return (
    <S.MainGrid container>
      <S.CenteredGrid item xs={12} md={6} lg={5}>
        <CircularProgress />
      </S.CenteredGrid>
    </S.MainGrid>
  );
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
