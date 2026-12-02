import { lazy, Suspense } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { de } from './i18n/de-AT';
import Account from './pages/account/Account';
import DashCustomers from './pages/dashboard/Customers';
import DashDaysOff from './pages/dashboard/DaysOff';
import DashInquiries from './pages/dashboard/Inquiries';
import DashOverview from './pages/dashboard/Overview';
import DashServices from './pages/dashboard/ServicesAdmin';
import Dogs from './pages/account/Dogs';
import ForgotPassword from './pages/account/ForgotPassword';
import Inquiries from './pages/account/Inquiries';
import NewInquiry from './pages/account/NewInquiry';
import Register from './pages/account/Register';
import ResetPassword from './pages/account/ResetPassword';
import SignIn from './pages/account/SignIn';
import VerifyEmail from './pages/account/VerifyEmail';
import Contact from './pages/public/Contact';
import Home from './pages/public/Home';
import LegalPage from './pages/public/LegalPage';
import Services from './pages/public/Services';

// FullCalendar (~350 kB) se učitava tek kad vlasnica otvori kalendar, ne za posjetitelje i kupce.
const DashCalendar = lazy(() => import('./pages/dashboard/Calendar'));

const customerPage = (node) => <ProtectedRoute role="customer">{node}</ProtectedRoute>;
const ownerPage = (node) => <ProtectedRoute role="owner">{node}</ProtectedRoute>;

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

        <Route path="/registrieren" element={<Register />} />
        <Route path="/passwort-vergessen" element={<ForgotPassword />} />
        <Route path="/passwort-zuruecksetzen" element={<ResetPassword />} />
        <Route path="/anmelden" element={<SignIn />} />
        <Route path="/email-bestaetigen" element={<VerifyEmail />} />

        <Route path="/konto" element={customerPage(<Account />)} />
        <Route path="/konto/hunde" element={customerPage(<Dogs />)} />
        <Route path="/konto/anfragen" element={customerPage(<Inquiries />)} />
        <Route path="/konto/anfrage-neu" element={customerPage(<NewInquiry />)} />

        <Route path="/dashboard" element={ownerPage(<DashOverview />)} />
        <Route path="/dashboard/anfragen" element={ownerPage(<DashInquiries />)} />
        <Route path="/dashboard/kalender" element={ownerPage(
              <Suspense fallback={<p>{de.common.loading}</p>}>
                <DashCalendar />
              </Suspense>,
            )} />
        <Route path="/dashboard/kunden" element={ownerPage(<DashCustomers />)} />
        <Route path="/dashboard/leistungen" element={ownerPage(<DashServices />)} />
        <Route path="/dashboard/freie-tage" element={ownerPage(<DashDaysOff />)} />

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
