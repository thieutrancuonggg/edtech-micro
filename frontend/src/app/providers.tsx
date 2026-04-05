'use client';

import { RecoilRoot } from 'recoil';
import { ApolloProvider } from '@apollo/client';
import { apolloClient } from '@/lib/apollo-client';
import { Toaster } from 'react-hot-toast';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <RecoilRoot>
      <ApolloProvider client={apolloClient}>
        {children}
        <Toaster position="top-right" />
      </ApolloProvider>
    </RecoilRoot>
  );
}
