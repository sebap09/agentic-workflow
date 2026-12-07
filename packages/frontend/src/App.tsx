import { BrowserRouter, Routes, Route, useLocation } from 'react-router';
import { NavBar } from './navbar';
import { BackofficeConsole } from './backoffice-console';
import { Mailbox } from './mailbox';
import { HomePage } from './home-page';
import { ErrorPage } from './error-page';
function Layout() {
  const { pathname } = useLocation();
  const showNavBar = pathname !== '/';

  return (
    <>
      {showNavBar && <NavBar />}
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/mailbox" element={<Mailbox />} />
        <Route path="/backoffice-console" element={<BackofficeConsole />} />
        <Route path="/*" element={<ErrorPage />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  );
}
