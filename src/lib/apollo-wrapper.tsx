"use client";

import { ApolloClient, ApolloProvider, InMemoryCache, createHttpLink, from, type FieldMergeFunction, type TypePolicies } from "@apollo/client";
import { setContext } from "@apollo/client/link/context";
import { onError } from "@apollo/client/link/error";
import { useLayoutEffect, useMemo, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

// "Load more" pages append; a first page (no cursor) starts the list over.
// Connections add edges, plain lists add items.
const appendEdges: FieldMergeFunction = (existing, incoming, { args }) =>
  args?.after ? { ...incoming, edges: [...(existing?.edges || []), ...(incoming.edges || [])] } : incoming;
const appendItems: FieldMergeFunction = (existing = [], incoming, { args }) =>
  args?.after ? [...existing, ...incoming] : incoming;

export const typePolicies: TypePolicies = {
  // A run's ticks are a set the server sends whole: an untick shrinks it
  Run: { fields: { achievements: { merge: false } } },
  Query: {
    fields: {
      // first too, so the catalog's 24, the search pickers' 8 and admin's 30 don't share one list
      games: { keyArgs: ["search", "platformSlug", "orderBy", "hasAchievements", "first"], merge: appendEdges },
      // first too, so the dashboard's one-user count doesn't share /admin/users' list
      users: { keyArgs: ["search", "first"], merge: appendEdges },
      products: { keyArgs: ["releaseId", "search", "platformSlug"], merge: appendItems },
      achievementSets: { keyArgs: ["gameId", "search"], merge: appendItems },
    },
  },
};

function createApolloClientWithAuth(getToken: () => Promise<string | null>) {
  const httpLink = createHttpLink({
    uri: process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:4000/graphql",
    credentials: "include",
  });

  const errorLink = onError(({ graphQLErrors, networkError }) => {
    if (graphQLErrors) {
      graphQLErrors.forEach(({ message, locations, path, extensions }) => {
        console.error(
          `[GraphQL error]: Message: ${message}, Location: ${locations}, Path: ${path}, Code: ${extensions?.code}`
        );
      });
    }
    if (networkError) {
      console.error(`[Network error]: ${networkError}`);
    }
  });

  const authLink = setContext(async (_, { headers }) => {
    const token = await getToken();

    return {
      headers: {
        ...headers,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    };
  });

  return new ApolloClient({
    link: from([errorLink, authLink, httpLink]),
    cache: new InMemoryCache({ typePolicies }),
    defaultOptions: {
      watchQuery: {
        fetchPolicy: "cache-and-network",
      },
    },
  });
}

async function getSupabaseToken(): Promise<string | null> {
  const supabase = getSupabaseBrowserClient();
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export function ApolloWrapper({ children }: { children: React.ReactNode }) {
  const client = useMemo(() => {
    return createApolloClientWithAuth(getSupabaseToken);
  }, []);

  // The cache holds what the signed-in user (or a visitor) was shown. When
  // that user changes without a page load, e.g. a session from another tab,
  // drop it and refetch. A layout effect runs before newly mounted queries
  // start, so the reset doesn't cancel them mid-flight.
  const { isLoaded, userId } = useAuth();
  const cachedFor = useRef<string | null | undefined>(undefined);
  useLayoutEffect(() => {
    if (!isLoaded) return;
    if (cachedFor.current !== undefined && cachedFor.current !== userId) {
      // Each refetched query reports its own failure
      client.resetStore().catch(() => {});
    }
    cachedFor.current = userId;
  }, [client, isLoaded, userId]);

  return <ApolloProvider client={client}>{children}</ApolloProvider>;
}
