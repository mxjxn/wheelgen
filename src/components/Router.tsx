// Simple client-side router for WheelGen
import { createSignal, createEffect, JSX, Show } from 'solid-js';

export type Route = {
  path: string;
  component: () => JSX.Element;
};

interface RouterProps {
  routes: Route[];
  fallback?: () => JSX.Element;
}

function matchRoute(path: string, routes: Route[]): Route | null {
  // Exact match first
  const exactMatch = routes.find(r => r.path === path);
  if (exactMatch) return exactMatch;

  // Pattern matching for dynamic routes like /art/:id
  for (const route of routes) {
    const pattern = route.path.replace(/:\w+/g, '([^/]+)');
    const regex = new RegExp(`^${pattern}$`);
    if (regex.test(path)) {
      return route;
    }
  }

  return null;
}

export function Router(props: RouterProps) {
  const [currentPath, setCurrentPath] = createSignal(window.location.pathname);

  // Listen for navigation events
  createEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  });

  const currentRoute = () => {
    const path = currentPath();
    const route = matchRoute(path, props.routes);
    return route;
  };

  return (
    <Show
      when={currentRoute()}
      fallback={props.fallback ? props.fallback() : <div>404 Not Found</div>}
    >
      {route => route()!.component()}
    </Show>
  );
}

// Navigation helper
export function navigate(path: string) {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

// Get route params (e.g., /art/123 -> { id: '123' })
export function useParams(pattern: string): Record<string, string> {
  const path = window.location.pathname;
  const patternParts = pattern.split('/');
  const pathParts = path.split('/');

  const params: Record<string, string> = {};

  for (let i = 0; i < patternParts.length; i++) {
    if (patternParts[i].startsWith(':')) {
      const key = patternParts[i].slice(1);
      params[key] = pathParts[i];
    }
  }

  return params;
}
