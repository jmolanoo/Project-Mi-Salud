import { useLanguage } from '../../context/LanguageContext';

interface WelcomeBannerProps {
  firstName: string;
  message: string;
  imageSrc: string;
  imageAlt?: string;
}

export function WelcomeBanner({
  firstName,
  message,
  imageSrc,
  imageAlt = 'Portal preview',
}: WelcomeBannerProps) {
  const { t } = useLanguage();

  return (
    <section className="ms-welcome-hero ms-animate-fade-up">
      <div className="row g-0 align-items-center position-relative" style={{ zIndex: 1 }}>
        <div className="col-lg-8">
          <div className="p-4 p-md-5">
            <span className="ms-welcome-kicker">
              <i className="bi bi-heart-pulse-fill" aria-hidden="true" />
              {t('secureHealthPlatform')}
            </span>
            <h1 className="ms-welcome-title">
              {t('hi')} {firstName}
            </h1>
            <p className="ms-welcome-subtitle">{message}</p>
          </div>
        </div>
        <div className="col-lg-4 text-center px-4 pb-3 pb-lg-0">
          <img src={imageSrc} className="img-fluid ms-welcome-img" alt={imageAlt} />
        </div>
      </div>
    </section>
  );
}
