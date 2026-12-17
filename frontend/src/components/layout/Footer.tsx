import { useLanguage } from '../../context/LanguageContext';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer id="footer" className="footer pt-5 pb-4">
      <div className="container position-relative" style={{ zIndex: 1 }}>
        <div className="row g-4">
          <div className="col-lg-3 col-md-6">
            <img
              src="/img/logo-2.png"
              width={150}
              height={96}
              style={{ objectFit: 'contain' }}
              alt="Mi Salud"
              className="mb-3"
            />
            <p className="small">{t('portalTagline')}</p>
          </div>
          <div className="col-lg-3 col-md-6">
            <h3>
              <i className="bi bi-telephone-inbound me-2 text-success" />
              {t('attentionLines')}
            </h3>
            <hr />
            <p className="fw-semibold text-white">{t('nationalLine')}</p>
            <p>Bogota: 0000</p>
            <p>Medellin: 0000</p>
            <p>Cali: 0000</p>
            <p>Barranquilla: 0000</p>
            <p>Bucaramanga: 0000</p>
            <p>Neiva: 0000</p>
            <p>Cartagena: 0000</p>
          </div>
          <div className="col-lg-3 col-md-6">
            <h3>
              <i className="bi bi-geo-alt me-2 text-success" />
              {t('offices')}
            </h3>
            <hr />
            <p className="fw-semibold text-white mb-0">Bogota</p>
            <p>Carrera 00 #00-00</p>
            <p className="fw-semibold text-white mb-0">Medellin</p>
            <p>Carrera 00 #00-00</p>
            <p className="fw-semibold text-white mb-0">Neiva</p>
            <p>Carrera 00 #00-00</p>
          </div>
          <div className="col-lg-3 col-md-6">
            <h3>
              <i className="bi bi-share me-2 text-success" />
              {t('socialNetworks')}
            </h3>
            <hr />
            <div className="d-flex flex-column align-items-start gap-1">
              <a href="https://facebook.com" target="_blank" rel="noreferrer">
                <i className="bi bi-facebook" /> Facebook
              </a>
              <a href="https://x.com" target="_blank" rel="noreferrer">
                <i className="bi bi-twitter-x" /> Twitter
              </a>
              <a href="https://instagram.com" target="_blank" rel="noreferrer">
                <i className="bi bi-instagram" /> Instagram
              </a>
            </div>
          </div>
        </div>
        <div className="footer-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
          <span>© {new Date().getFullYear()} Mi Salud</span>
          <span>{t('secureHealthPlatform')}</span>
        </div>
      </div>
    </footer>
  );
}
