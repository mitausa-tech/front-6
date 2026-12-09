import { Link } from 'react-router-dom';
import InfoCircle from 'react-bootstrap-icons/dist/icons/info-circle';
import Blocks from '../../components/Blocks';
import Picture from '../../components/Picture';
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
      <section className="hero">
        <div>
          <h1>{de.home.title}</h1>
          <p className="lead">{de.home.intro}</p>
          <p className="d-flex gap-2 flex-wrap mb-0">
            <Link className="btn btn-accent btn-lg" to="/leistungen">
              {de.home.servicesLink}
            </Link>
            <Link className="btn btn-outline-primary btn-lg" to="/registrieren">
              {de.home.registerLink}
            </Link>
          </p>
        </div>
        <Picture slot="hero" eager />
      </section>

      <div className="section-band">
        <div className="alert alert-info mb-0" role="note">
          <h2 className="h5 d-flex align-items-center gap-2">
            <InfoCircle aria-hidden="true" />
            {de.home.noticeTitle}
          </h2>
          <p className="mb-0">{de.home.notice}</p>
        </div>
      </div>

      <section className="about">
        <Picture slot="meda" />
        <div>
          <h2 className="h3">{de.home.medaTitle}</h2>
          {age ? <p>{de.home.meda(age)}</p> : null}
          {/* Priča piše vlasnica u wp-adminu (stranica „Startseite“); dok je prazna, ne prikazuje se ništa. */}
          <Blocks blocks={data?.blocks ?? []} />
        </div>
      </section>
    </>
  );
}
