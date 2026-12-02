import { Link } from 'react-router-dom';
import { de } from '../../i18n/de-AT';
import { useAsync } from '../../hooks/useAsync';
import { fetchPage } from '../../services/content';
import { ageFromBirthYear } from '../../utils/format';

export default function Home() {
  const { data } = useAsync(() => fetchPage('startseite'));
  // Dob se računa iz godine rođenja (ACF polje na stranici „startseite“); bez podatka se rečenica o dobi izostavlja.
  const age = ageFromBirthYear(data?.acf?.medaBirthYear);

  return (
    <>
      <h1>{de.home.title}</h1>
      <p className="lead">{de.home.intro}</p>

      <div className="alert alert-info" role="note">
        <h2 className="h5">{de.home.noticeTitle}</h2>
        <p className="mb-0">{de.home.notice}</p>
      </div>

      <h2 className="h4 mt-4">{de.home.medaTitle}</h2>
      {age ? <p>{de.home.meda(age)}</p> : null}

      <p className="d-flex gap-2 flex-wrap">
        <Link className="btn btn-primary" to="/leistungen">
          {de.home.servicesLink}
        </Link>
        <Link className="btn btn-outline-primary" to="/registrieren">
          {de.home.registerLink}
        </Link>
      </p>
    </>
  );
}
