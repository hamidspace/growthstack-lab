import { Link } from 'react-router-dom';
import { LinkButton } from '../components/ui';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-start px-4 py-20 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-slate-900">This page does not exist</h1>
      <p className="mt-2 text-sm text-slate-600">
        The link may be outdated. The tools index and the SEO audit are still one click away.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <LinkButton href="/">Back home</LinkButton>
        <LinkButton href="/tools" variant="outline">
          All tools
        </LinkButton>
      </div>
      <p className="mt-6 text-sm text-slate-500">
        Looking for something specific?{' '}
        <Link to="/docs" className="font-medium text-brand-700 hover:text-brand-900">
          Read the docs
        </Link>
        .
      </p>
    </div>
  );
}


