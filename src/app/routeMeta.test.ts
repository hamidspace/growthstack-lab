import { describe, expect, it } from 'vitest';
import { router } from './router';
import { NOT_FOUND_META, ROUTE_META } from './routeMeta';

/**
 * Regression guard: a route without an entry here inherits the 404 title and description.
 * That shipped once (the two Phase 8 tool pages went live advertising "Page not found"), so
 * the map is now asserted against the router itself.
 */
describe('route head metadata', () => {
  const root = router.routes[0];
  const concretePaths = (root.children ?? [])
    .map((route) => route.path)
    .filter((path): path is string => Boolean(path) && path !== '*')
    .map((path) => `/${path}`);

  it('has a concrete route list to check', () => {
    expect(concretePaths).toContain('/tools/meta-rewriter');
    expect(concretePaths).toContain('/tools/schema-generator');
  });

  it('covers every concrete route', () => {
    for (const path of concretePaths) {
      expect(ROUTE_META[path], `missing head metadata for ${path}`).toBeDefined();
    }
  });

  it('never reuses the 404 copy', () => {
    for (const [path, meta] of Object.entries(ROUTE_META)) {
      expect(meta.title, `${path} uses the 404 title`).not.toBe(NOT_FOUND_META.title);
      expect(meta.description, `${path} uses the 404 description`).not.toBe(NOT_FOUND_META.description);
      expect(meta.title.length).toBeGreaterThan(0);
      expect(meta.description.length).toBeGreaterThan(0);
    }
  });
});
