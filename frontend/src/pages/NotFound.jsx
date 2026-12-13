import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container-app flex flex-col items-center py-24 text-center">
      <p className="text-7xl font-extrabold text-primary-600">404</p>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 text-slate-500">The page you are looking for does not exist.</p>
      <Link to="/" className="btn-primary mt-8">Go to home</Link>
    </div>
  );
}
