import { Link, useParams } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import PageMeta from '../components/common/PageMeta.jsx';
import useDivisionDetailData from '../components/division/useDivisionDetailData.js';
import DivisionDistrictsSection from '../components/division/DivisionDistrictsSection.jsx';
import DivisionHeritageSection from '../components/division/DivisionHeritageSection.jsx';
import DivisionDestinationsSection from '../components/division/DivisionDestinationsSection.jsx';
import '../components/division/DivisionShared.css';
import './DivisionDetailPage.css';

export default function DivisionDetailPage() {
  const { divisionSlug } = useParams();
  const {
    divisionState,
    districtsState,
    heritageState,
    destinationsState,
    reloadDivision,
    reloadDistricts,
    reloadHeritage,
    reloadDestinations,
  } = useDivisionDetailData(divisionSlug);

  if (divisionState.status === 'loading') {
    return (
      <section
        className="hb-division-page-state"
        aria-label="Loading division profile"
      >
        <div className="hb-division-container">
          <nav className="hb-division-hero__nav" aria-label="Breadcrumb">
            <Link className="hb-division-hero__back" to="/#divisions">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Back to Divisions</span>
            </Link>
          </nav>

          <div className="hb-division-state-box" role="status" aria-live="polite">
            <p className="hb-mono hb-division-state-box__eyebrow">
              DIVISION PROFILE · LOADING
            </p>
            <p className="hb-lead hb-division-state-box__message">
              Loading division details…
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (divisionState.status === 'not_found') {
    return (
      <section
        className="hb-division-page-state"
        aria-label="Division not found"
      >
        <PageMeta title="Division Not Found" noIndex />
        <div className="hb-division-container">
          <nav className="hb-division-hero__nav" aria-label="Breadcrumb">
            <Link className="hb-division-hero__back" to="/#divisions">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Back to Divisions</span>
            </Link>
          </nav>

          <div className="hb-division-state-box" role="status">
            <p className="hb-mono hb-division-state-box__eyebrow">
              DIVISION PROFILE · NOT FOUND
            </p>
            <h1 className="hb-h1 hb-division-state-box__title">
              Division not found
            </h1>
            <p className="hb-lead hb-prose hb-division-state-box__message">
              No administrative division matches “{divisionSlug}”. Return to
              the homepage to browse all available divisions.
            </p>
            <div className="hb-division-state-box__actions">
              <Button variant="brand" to="/#divisions">
                Return to Divisions
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (divisionState.status === 'error' || !divisionState.division) {
    return (
      <section
        className="hb-division-page-state"
        aria-label="Division lookup error"
      >
        <PageMeta title="Unable to Load Division" noIndex />
        <div className="hb-division-container">
          <nav className="hb-division-hero__nav" aria-label="Breadcrumb">
            <Link className="hb-division-hero__back" to="/#divisions">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Back to Divisions</span>
            </Link>
          </nav>

          <div className="hb-division-state-box" role="alert">
            <p className="hb-mono hb-division-state-box__eyebrow">
              DIVISION PROFILE · UNAVAILABLE
            </p>
            <h1 className="hb-h1 hb-division-state-box__title">
              Unable to load division
            </h1>
            <p className="hb-lead hb-prose hb-division-state-box__message">
              {divisionState.error ||
                'Division information could not be retrieved right now.'}
            </p>
            <div className="hb-division-state-box__actions">
              <Button variant="brand" onClick={reloadDivision}>
                Try again
              </Button>
              <Button variant="secondary" to="/#divisions">
                Back to Divisions
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const { division } = divisionState;
  const districtCount =
    districtsState.status === 'ready'
      ? typeof districtsState.total === 'number'
        ? districtsState.total
        : districtsState.items.length
      : division.districtCount;

  const summaryStats = [];
  if (typeof districtCount === 'number') {
    summaryStats.push(
      `${districtCount} ${districtCount === 1 ? 'District' : 'Districts'}`
    );
  }
  if (heritageState.status === 'ready') {
    const hCount =
      typeof heritageState.total === 'number'
        ? heritageState.total
        : heritageState.records.length;
    summaryStats.push(
      `${hCount} Published Heritage ${hCount === 1 ? 'Record' : 'Records'}`
    );
  }
  if (destinationsState.status === 'ready') {
    const dCount =
      typeof destinationsState.total === 'number'
        ? destinationsState.total
        : destinationsState.items.length;
    summaryStats.push(
      `${dCount} Published ${dCount === 1 ? 'Destination' : 'Destinations'}`
    );
  }

  return (
    <>
      <PageMeta
        title={`${division.name} Division`}
        description={division.description || undefined}
      />
      <header className="hb-division-hero">
        <div className="hb-division-container">
          <nav className="hb-division-hero__nav" aria-label="Breadcrumb">
            <Link className="hb-division-hero__back" to="/#divisions">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Back to Divisions</span>
            </Link>
          </nav>

          <p className="hb-eyebrow hb-division-hero__eyebrow">
            Division Profile
          </p>
          <h1 className="hb-display hb-division-hero__title">
            {division.name} Division
          </h1>

          {division.description ? (
            <p className="hb-lead hb-prose hb-division-hero__desc">
              {division.description}
            </p>
          ) : (
            <p className="hb-division-hero__note">
              Editorial overview is not yet published for this division. Below
              are its live constituent districts, published heritage records,
              and mapped destinations.
            </p>
          )}

          {summaryStats.length > 0 ? (
            <ul className="hb-division-hero__stats" aria-label="Division summary">
              {summaryStats.map((item) => (
                <li key={item} className="hb-mono hb-division-hero__stat">
                  {item}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </header>

      <DivisionDistrictsSection
        divisionName={division.name}
        districtsState={districtsState}
        onRetry={reloadDistricts}
      />

      <DivisionHeritageSection
        divisionName={division.name}
        heritageState={heritageState}
        onRetry={reloadHeritage}
      />

      <DivisionDestinationsSection
        divisionName={division.name}
        destinationsState={destinationsState}
        onRetry={reloadDestinations}
      />
    </>
  );
}
