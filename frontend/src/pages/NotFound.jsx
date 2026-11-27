import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <Logo />
        <ThemeToggle />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-primary/10 text-primary">
            <Compass size={38} />
          </div>
          <p className="mt-6 font-display text-6xl font-extrabold tracking-tight text-ink">404</p>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-ink">This page moved on</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
            The page you are looking for does not exist or may have been removed.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Link to="/dashboard" className="btn-primary">
              <ArrowLeft size={15} />
              Back to dashboard
            </Link>
            <Link to="/" className="btn-secondary">
              Go to homepage
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
