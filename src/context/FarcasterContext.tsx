// Farcaster SDK Context for WheelGen
import { createContext, useContext, createSignal, createEffect, onMount, JSX } from 'solid-js';
import sdk from '@farcaster/frame-sdk';
import type { FarcasterContext as FarcasterContextType } from '../types/api';

interface FarcasterProviderState {
  isReady: boolean;
  context: FarcasterContextType | null;
  error: string | null;
}

const FarcasterContext = createContext<FarcasterProviderState>({
  isReady: false,
  context: null,
  error: null,
});

export function FarcasterProvider(props: { children: JSX.Element }) {
  const [isReady, setIsReady] = createSignal(false);
  const [context, setContext] = createSignal<FarcasterContextType | null>(null);
  const [error, setError] = createSignal<string | null>(null);

  onMount(async () => {
    try {
      // Wait for SDK to load
      const frameContext = await sdk.context;

      // Set context data
      setContext({
        user: {
          fid: frameContext.user.fid,
          username: frameContext.user.username,
          displayName: frameContext.user.displayName,
          pfpUrl: frameContext.user.pfpUrl,
        },
        client: {
          clientFid: frameContext.client.clientFid,
          added: frameContext.client.added,
        },
      });

      // Signal to host that app is ready
      sdk.actions.ready();

      setIsReady(true);
      console.log('Farcaster SDK ready:', frameContext);
    } catch (err) {
      console.error('Failed to initialize Farcaster SDK:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');

      // Fallback for development outside Farcaster
      if (import.meta.env.DEV) {
        console.warn('Running in dev mode without Farcaster - using mock context');
        setContext({
          user: {
            fid: 1,
            username: 'dev-user',
            displayName: 'Dev User',
            pfpUrl: undefined,
          },
          client: {
            clientFid: 1,
            added: false,
          },
        });
        setIsReady(true);
      }
    }
  });

  const state = {
    get isReady() { return isReady(); },
    get context() { return context(); },
    get error() { return error(); },
  };

  return (
    <FarcasterContext.Provider value={state}>
      {props.children}
    </FarcasterContext.Provider>
  );
}

export function useFarcaster() {
  const context = useContext(FarcasterContext);
  if (!context) {
    throw new Error('useFarcaster must be used within FarcasterProvider');
  }
  return context;
}

// Helper to get auth token for API requests
export async function getAuthToken(): Promise<string | null> {
  try {
    const token = await sdk.quickAuth.getToken();
    return token;
  } catch (err) {
    console.error('Failed to get auth token:', err);
    return null;
  }
}
