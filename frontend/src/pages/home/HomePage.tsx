import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Footer } from '../../components/layout/Footer';
import { HomeNavbar } from '../../components/layout/HomeNavbar';
import { useLanguage } from '../../context/LanguageContext';

export function HomePage() {
  const { t } = useLanguage();
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [newsIndex, setNewsIndex] = useState(0);
  const [newsPaused, setNewsPaused] = useState(false);

  const heroSlides = [
    { src: '/img/carousel-image-1.png', alt: 'Mi Salud 1' },
    { src: '/img/carousel-image-2.png', alt: 'Mi Salud 2' },
    { src: '/img/carousel-image-3.png', alt: 'Mi Salud 3' },
  ];

  const newsSlides = [
    {
      title: t('news.new1Title'),
      description: t('news.new1Description'),
      image: '/img/new-image-3.png',
    },
    {
      title: t('news.new2Title'),
      description: t('news.new2Description'),
      image: '/img/new-image-2.png',
    },
    {
      title: t('news.new3Title'),
      description: t('news.new3Description'),
      image: '/img/new-image-1.png',
    },
  ];

  useEffect(() => {
    if (heroPaused) return undefined;
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroSlides.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [heroPaused, heroSlides.length]);

  useEffect(() => {
    if (newsPaused) return undefined;
    const timer = window.setInterval(() => {
      setNewsIndex((prev) => (prev + 1) % newsSlides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [newsPaused, newsSlides.length]);

  const services = [
    { icon: '/img/calendar-icon.png', text: t('services.service1'), to: '/patient/appointments' },
    { icon: '/img/scheduled-icon.png', text: t('services.service2'), to: '/patient/appointments' },
    { icon: '/img/authorized-icon.png', text: t('services.service3'), to: '/patient/authorizations' },
    { icon: '/img/document-icon.png', text: t('services.service4'), to: '/patient/results' },
    { icon: '/img/history-icon.png', text: t('services.service5'), to: '/patient/history' },
    { icon: '/img/medicines-icon.png', text: t('services.service6'), to: '/patient/medicines' },
  ];

  return (
    <div style={{ backgroundColor: 'var(--ms-canvas)' }}>
      <HomeNavbar />

      {/* Sub-navigation bar for home page */}
      <ul className="nav justify-content-center home-subnav">
        <li className="nav-item">
          <a className="nav-link" href="#featured">
            {t('featured')}
          </a>
        </li>
        <li className="nav-item">
          <a className="nav-link" href="#services">
            {t('services')}
          </a>
        </li>
        <li className="nav-item">
          <a className="nav-link" href="#news">
            {t('news')}
          </a>
        </li>
        <li className="nav-item">
          <a className="nav-link" href="#footer">
            {t('moreInformation')}
          </a>
        </li>
      </ul>

      {/* Carousel with featured elements */}
      <section id="featured" className="home-hero-section">
        <div
          className="container"
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => setHeroPaused(false)}
        >
          <div className="home-featured-carousel ms-animate-fade-up">
            <div id="carouselExampleAutoplaying" className="carousel slide">
              <div className="carousel-inner">
                {heroSlides.map((slide, idx) => (
                  <div key={slide.src} className={`carousel-item ${idx === heroIndex ? 'active' : ''}`}>
                    <img src={slide.src} className="d-block w-100" alt={slide.alt} />
                  </div>
                ))}
              </div>
              <button
                className="carousel-control-prev"
                type="button"
                aria-label="Previous"
                onClick={() => setHeroIndex((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)}
              >
                <span className="carousel-control-prev-icon" aria-hidden="true" />
                <span className="visually-hidden">Previous</span>
              </button>
              <button
                className="carousel-control-next"
                type="button"
                aria-label="Next"
                onClick={() => setHeroIndex((prev) => (prev + 1) % heroSlides.length)}
              >
                <span className="carousel-control-next-icon" aria-hidden="true" />
                <span className="visually-hidden">Next</span>
              </button>
            </div>
          </div>
          <div className="news-carousel-dots" role="tablist" aria-label="Featured slides">
            {heroSlides.map((slide, idx) => (
              <button
                key={slide.src}
                type="button"
                className={`news-carousel-dot ${idx === heroIndex ? 'active' : ''}`}
                aria-label={`Slide ${idx + 1}`}
                aria-pressed={idx === heroIndex}
                onClick={() => setHeroIndex(idx)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Services section */}
      <section id="services" className="home-services">
        <div className="container">
          <div className="row align-items-center g-4">
            <div className="col-lg-5 ms-animate-fade-up">
              <span className="home-section-badge">
                <i className="bi bi-stars" />
                {t('services')}
              </span>
              <h1>{t('servicesTitle')}</h1>
              <p className="text-muted fs-5 pe-lg-4">{t('servicesDescription')}</p>
            </div>
            <div className="col-lg-7">
              <div className="row g-3">
                {services.map((item, idx) => (
                  <div className="col-md-6" key={idx}>
                    <Link to={item.to} className="home-service-card">
                      <img src={item.icon} alt="" className="home-service-img" />
                      <span className="fw-bold flex-grow-1">{item.text}</span>
                      <i className="bi bi-arrow-right text-success" aria-hidden="true" />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* News section */}
      <section id="news" className="home-news">
        <div className="container">
          <div className="row align-items-center g-4">
            <div className="col-lg-9 order-2 order-lg-1">
              <div
                className="news-cards"
                onMouseEnter={() => setNewsPaused(true)}
                onMouseLeave={() => setNewsPaused(false)}
              >
                <div className="news-carousel-shell">
                  <button
                    type="button"
                    className="news-carousel-nav-btn"
                    aria-label="Previous"
                    onClick={() => setNewsIndex((prev) => (prev - 1 + newsSlides.length) % newsSlides.length)}
                  >
                    <i className="bi bi-chevron-left" />
                  </button>

                  <div id="newsCarousel" className="news-carousel-viewport flex-grow-1">
                    {newsSlides.map((slide, idx) => {
                      if (idx !== newsIndex) return null;
                      return (
                        <div className="card news-slide-card ms-animate-fade-up" key={slide.image}>
                          <div className="row g-0 h-100 align-items-stretch">
                            <div className="col-md-5 h-100 news-slide-text-col">
                              <div className="card-body p-4 p-lg-5 d-flex flex-column justify-content-center h-100">
                                <h5 className="card-title">{slide.title}</h5>
                                <hr />
                                <p className="card-text mb-0">{slide.description}</p>
                              </div>
                            </div>
                            <div className="col-md-7 h-100 news-slide-media-col">
                              <img
                                src={slide.image}
                                className="img-fluid h-100 w-100"
                                style={{ objectFit: 'cover' }}
                                alt={slide.title}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    className="news-carousel-nav-btn"
                    aria-label="Next"
                    onClick={() => setNewsIndex((prev) => (prev + 1) % newsSlides.length)}
                  >
                    <i className="bi bi-chevron-right" />
                  </button>
                </div>

                <div className="news-carousel-dots" role="tablist" aria-label={t('news')}>
                  {newsSlides.map((slide, idx) => (
                    <button
                      key={slide.image}
                      type="button"
                      className={`news-carousel-dot${idx === newsIndex ? ' active' : ''}`}
                      aria-label={`Slide ${idx + 1}`}
                      aria-pressed={idx === newsIndex}
                      onClick={() => setNewsIndex(idx)}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="col-lg-3 order-1 order-lg-2">
              <span className="home-section-badge">
                <i className="bi bi-newspaper" />
                {t('news')}
              </span>
              <h1>{t('newsTitle')}</h1>
              <p>{t('newsDescription')}</p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
