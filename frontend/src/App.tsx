import "./App.css";
import "./AuthPages.css";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";

const categories = [
  { label: "Live music", value: "concert" },
  { label: "Theatre", value: "theatre" },
  { label: "Sport", value: "sports" },
  { label: "Ideas & culture", value: "conference" },
];

function LandingPage() {
  return (
    <div className="site-shell">
      <header className="site-header">
        <Link className="brand" to="/" aria-label="Moment home">
          <span className="brand__mark" aria-hidden="true">
            m.
          </span>
          <span className="brand__name">moment</span>
        </Link>

        <nav className="main-nav" aria-label="Main navigation">
          <a className="main-nav__link main-nav__link--active" href="#events">
            Discover
          </a>
          <a className="main-nav__link" href="/bookings">
            My bookings
          </a>
        </nav>

        <div className="header-actions">
          <Link className="login-link" to="/login">
            Log in
          </Link>
          <Link className="button button--small button--red" to="/register">
            Create account
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow__dot" aria-hidden="true" />
              A good night starts somewhere
            </p>
            <h1>
              Make room for{" "}
              <br />
              <em>something</em>{" "}
              <br />
              unforgettable.
            </h1>
            <p className="hero-description">
              Find the live shows, big ideas, and shared moments that make
              getting out feel like the best part of the week.
            </p>
            <div className="hero-actions">
              <a className="button button--red" href="#events">
                Explore events <span aria-hidden="true">↗</span>
              </a>
              <a className="text-link" href="#how-it-works">
                How Moment works <span aria-hidden="true">↓</span>
              </a>
            </div>
            <div className="hero-note">
              <span className="hero-note__line" aria-hidden="true" />
              <span>Less scrolling. More stories to tell.</span>
            </div>
          </div>

          <div className="hero-art" aria-hidden="true">
            <div className="hero-art__halo" />
            <div className="hero-art__shape hero-art__shape--one" />
            <div className="hero-art__shape hero-art__shape--two" />
            <div className="ticket-card">
              <div className="ticket-card__topline">
                <span>YOUR NEXT PLAN</span>
                <span className="ticket-card__spark">✳</span>
              </div>
              <div className="ticket-card__title">
                Starts with
                <br />
                showing up.
              </div>
              <div className="ticket-card__rule" />
              <div className="ticket-card__bottom">
                <span>LIVE · LOCAL · UNFORGETTABLE</span>
                <span className="ticket-card__arrow">↗</span>
              </div>
            </div>
            <div className="art-stamp">
              <span>MAKE</span>
              <span>IT A</span>
              <span>MOMENT</span>
            </div>
            <span className="art-caption">GOOD THINGS HAPPEN OUT THERE</span>
          </div>
        </section>

        <section
          className="discovery-strip"
          id="events"
          aria-labelledby="discovery-title"
        >
          <div className="discovery-strip__heading">
            <p className="eyebrow">A little inspiration</p>
            <h2 id="discovery-title">What are you in the mood for?</h2>
          </div>
          <div className="category-list" aria-label="Event categories">
            {categories.map((category, index) => (
              <a
                className="category-pill"
                href={`/events?category=${category.value}`}
                key={category.value}
              >
                <span className="category-pill__number">
                  {`0${index + 1}`}
                </span>
                {category.label}
                <span className="category-pill__arrow" aria-hidden="true">
                  ↗
                </span>
              </a>
            ))}
          </div>
        </section>

        <section className="manifesto" id="how-it-works">
          <span className="manifesto__asterisk" aria-hidden="true">
            ✳
          </span>
          <p>
            The best memories don’t happen in another tab.
            <br />
            <em>They happen out there.</em>
          </p>
          <a className="manifesto__link" href="#events">
            Find your moment <span aria-hidden="true">↗</span>
          </a>
        </section>
      </main>

      <footer className="site-footer">
        <Link className="brand brand--footer" to="/" aria-label="Moment home">
          <span className="brand__mark" aria-hidden="true">
            m.
          </span>
          <span className="brand__name">moment</span>
        </Link>
        <span>Make time for what moves you.</span>
        <span className="site-footer__copyright">© Moment</span>
      </footer>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="*" element={<LandingPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
