import { BrowserRouter, Routes, Route } from 'react-router';
import { NavBar } from './navbar';
import { BackofficeConsole } from './backoffice-console';
import { Mailbox } from './mailbox';

export default function App() {
  return (
    <BrowserRouter>
      <NavBar />
      <Routes>
        <Route path="/" element={<BackofficeConsole />} />
        <Route path="/mailbox" element={<Mailbox />} />
      </Routes>
    </BrowserRouter>
  );
}
