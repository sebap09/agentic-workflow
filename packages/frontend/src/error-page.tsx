import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import "./error-page.css";

export const ErrorPage = () => (
  <main className="error-page">
    <div className="error-page__icon">
      <ExclamationTriangleIcon className="h-8 w-8" />
    </div>
    <h1 className="error-page__title">Page not found</h1>
    <p className="error-page__text">
      The page you are looking for does not exist or has been moved.
    </p>
  </main>
);
