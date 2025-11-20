// Root component with routing
import { Show } from 'solid-js';
import { Router } from './Router';
import { App } from './App';
import { Gallery } from '../pages/Gallery';
import { ArtworkView } from '../pages/ArtworkView';
import { useFarcaster } from '../context/FarcasterContext';
import '../styles/components/loading-screen.css';
import type p5 from 'p5';

interface RootAppProps {
  p5Instance: p5;
  requestRedraw: () => void;
}

export function RootApp(props: RootAppProps) {
  const farcaster = useFarcaster();

  return (
    <Show
      when={farcaster.isReady}
      fallback={
        <div class="loading-screen">
          <div class="loading-spinner"></div>
          <p>Loading WheelGen...</p>
        </div>
      }
    >
      <Router
        routes={[
          {
            path: '/create',
            component: () => <App p5Instance={props.p5Instance} requestRedraw={props.requestRedraw} />,
          },
          {
            path: '/gallery',
            component: () => <Gallery />,
          },
          {
            path: '/art/:id',
            component: () => <ArtworkView />,
          },
          {
            path: '/',
            component: () => <App p5Instance={props.p5Instance} requestRedraw={props.requestRedraw} />,
          },
        ]}
        fallback={() => (
          <div class="not-found">
            <h1>404 - Page Not Found</h1>
            <p>The page you're looking for doesn't exist.</p>
          </div>
        )}
      />
    </Show>
  );
}
