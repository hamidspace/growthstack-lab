import { createBrowserRouter } from 'react-router-dom';
import { App } from './App';
import { AboutPage } from '../pages/AboutPage';
import { DocsPage } from '../pages/DocsPage';
import { HomePage } from '../pages/HomePage';
import { MethodologyPage } from '../pages/MethodologyPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ToolsPage } from '../pages/ToolsPage';
import { SeoAuditPage } from '../features/seo-audit/pages/SeoAuditPage';
import { MetaRewriterPage } from '../features/meta-rewriter/pages/MetaRewriterPage';
import { SchemaGeneratorPage } from '../features/schema-generator/pages/SchemaGeneratorPage';
import { PageWeightPage } from '../features/page-weight/pages/PageWeightPage';
import { ContentGapPage } from '../features/content-gap/pages/ContentGapPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'tools', element: <ToolsPage /> },
      { path: 'tools/seo-audit', element: <SeoAuditPage /> },
      { path: 'tools/seo-audit/methodology', element: <MethodologyPage /> },
      { path: 'tools/meta-rewriter', element: <MetaRewriterPage /> },
      { path: 'tools/schema-generator', element: <SchemaGeneratorPage /> },
      { path: 'tools/page-weight', element: <PageWeightPage /> },
      { path: 'tools/content-gap', element: <ContentGapPage /> },
      { path: 'docs', element: <DocsPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
