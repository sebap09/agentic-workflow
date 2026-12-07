import { Link } from "react-router";
import { Cog6ToothIcon, EnvelopeIcon } from "@heroicons/react/24/outline";
import "./home-page.css";

export const HomePage = () => (
  <main className="home">
    <h1 className="home__title">Home</h1>
    <div className="home__cards">
      <Link to="/mailbox" id="mailbox" className="home-card">
        <div className="home-card__logo">
          <EnvelopeIcon className="h-8 w-8" />
        </div>
        <h2 className="home-card__title">Mailbox</h2>
        <p className="home-card__text">Description</p>
      </Link>
      <Link to="/backoffice-console" id="backoffice-console" className="home-card">
        <div className="home-card__logo">
          <Cog6ToothIcon className="h-8 w-8" />
        </div>
        <h2 className="home-card__title">Backoffice Console</h2>
        <p className="home-card__text">Description</p>
      </Link>
    </div>
  </main>
);
