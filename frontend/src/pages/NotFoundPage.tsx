import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-6 pt-24 text-center">
      <span className="font-display text-7xl font-bold text-brand-500">404</span>
      <h1 className="font-display text-2xl font-bold">Page not found</h1>
      <p className="text-fg-muted">The page you are looking for doesn't exist or was moved.</p>
      <Link to="/"><Button>Back to home</Button></Link>
    </div>
  );
}