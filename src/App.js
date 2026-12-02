import { Link, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { de } from './i18n/de-AT';
import SignIn from './pages/account/SignIn';
import Placeholder from './pages/Placeholder';
import Contact from './pages/public/Contact';
import Home from './pages/public/Home';
import LegalPage from './pages/public/LegalPage';
import Services from './pages/public/Services';

const page = (title) => <Placeholder title={title} />;
const customer = (title) => <ProtectedRoute role="customer">{page(title)}</ProtectedRoute>;
const owner = (title) => <ProtectedRoute role="owner">{page(title)}</ProtectedRoute>;

// Rute iz PLAN 2.4. Prave stranice dolaze u fazi 7.
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/leistungen" element={<Services />} />
        <Route path="/kontakt" element={<Contact />} />
        <Route path="/impressum" element={<LegalPage slug="impressum" title="Impressum" />} />
        <Route path="/datenschutz" element={<LegalPage slug="datenschutz" title="Datenschutz" />} />
        <Route path="/agb" element={<LegalPage slug="agb" title="AGB" />} />

        <Route path="/registrieren" element={page('Registrieren')} />
        <Route path="/anmelden" element={<SignIn />} />
        <Route path="/email-bestaetigen" element={page('E-Mail bestätigen')} />

        <Route path="/konto" element={customer('Übersicht')} />
        <Route path="/konto/hunde" element={customer('Meine Hunde')} />
        <Route path="/konto/anfragen" element={customer('Meine Anfragen und Termine')} />
        <Route path="/konto/anfrage-neu" element={customer('Neue Anfrage')} />

        <Route path="/dashboard" element={owner('Übersicht')} />
        <Route path="/dashboard/anfragen" element={owner('Anfragen bearbeiten')} />
        <Route path="/dashboard/kalender" element={owner('Kalender')} />
        <Route path="/dashboard/kunden" element={owner('Kunden & Hunde')} />
        <Route path="/dashboard/leistungen" element={owner('Leistungen & Preise')} />
        <Route path="/dashboard/freie-tage" element={owner('Freie Tage')} />

        <Route
          path="*"
          element={
            <>
              <h1>404</h1>
              <p>{de.common.notFound}</p>
              <Link to="/">{de.common.backHome}</Link>
            </>
          }
        />
      </Route>
    </Routes>
  );
}
