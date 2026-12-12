import { useState } from "react";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import BookingsPage from "./pages/BookingsPage";
import { SiteHeader } from "./components/SiteHeader";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import EventsPage from "./pages/EventsPage";
import { eventCategories } from "./data/eventCategories";
import { SiteShell } from "./components/SiteShell";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import AdminEventsPage from "./pages/AdminEventsPage";

const landingEventHighlights = [
  {
    name: "Neon Hours: Live",
    category: "Live music",
    categoryValue: "concert",
    imageUrl:
      "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=85",
  },
  {
    name: "A Midsummer Room",
    category: "Theatre",
    categoryValue: "theatre",
    imageUrl:
      "https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1200&q=85",
  },
  {
    name: "The Weekend League",
    category: "Sport",
    categoryValue: "sports",
    imageUrl:
      "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=85",
  },
];

type LandingEventVisualProps = {
  event: (typeof landingEventHighlights)[number];
  className?: string;
  featured?: boolean;
};

function LandingEventVisual({
  event,
  className = "",
  featured = false,
}: LandingEventVisualProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <Link
      className={`group relative min-h-0 overflow-hidden rounded-sm bg-[linear-gradient(135deg,#f6dfdd_0%,#d99891_100%)] text-white no-underline focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft ${className}`}
      to={`/events?category=${event.categoryValue}`}
    >
      {!imageFailed ? (
        <img
          className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-[1.05]"
          src={event.imageUrl}
          alt=""
          loading={featured ? "eager" : "lazy"}
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span
          className="absolute -right-7 -bottom-16 font-editorial text-[220px] leading-none text-white/25"
          aria-hidden="true"
        >
          ✳
        </span>
      )}
      <span
        className="absolute inset-0 bg-gradient-to-t from-[#201115]/85 via-[#201115]/20 to-transparent"
        aria-hidden="true"
      />
      <span className="absolute inset-x-0 bottom-0 p-5 max-[700px]:p-3.5">
        <span className="mb-2 block text-[10px] font-bold tracking-[1.4px] text-white/85 uppercase">
          {event.category}
        </span>
        <span
          className={`block font-editorial leading-tight tracking-[-0.5px] ${
            featured
              ? "text-[clamp(25px,3vw,36px)]"
              : "text-[clamp(18px,2vw,24px)]"
          }`}
        >
          {event.name}
        </span>
        <span className="mt-2 inline-flex items-center gap-2 text-xs font-semibold text-white/90">
          Explore event <span aria-hidden="true">↗</span>
        </span>
      </span>
    </Link>
  );
}

function LandingPage() {
  return (
    <SiteShell>
      <SiteHeader />

      <main>
        <section className="grid min-h-[660px] grid-cols-[1fr_0.92fr] items-center gap-[5.5%] px-[5.3%] pt-[72px] pb-[86px] max-[1020px]:min-h-[590px] max-[1020px]:grid-cols-[1fr_0.85fr] max-[1020px]:gap-[4%] max-[1020px]:px-[2%] max-[1020px]:pt-[55px] max-[1020px]:pb-[65px] max-[700px]:grid-cols-1 max-[700px]:gap-[39px] max-[700px]:px-0 max-[700px]:pt-[62px] max-[700px]:pb-[47px]">
          <div className="relative z-[1] py-3 pb-5 max-[700px]:px-[1%] max-[700px]:py-0">
            <p className="m-0 flex items-center gap-2.5 text-xs font-bold tracking-[1.65px] text-crimson uppercase">
              <span
                className="inline-block size-[7px] rounded-full bg-crimson shadow-[0_0_0_4px_var(--color-crimson-wash)]"
                aria-hidden="true"
              />
              A good night starts somewhere
            </p>
            <h1 className="mt-[25px] mb-[22px] font-editorial text-[clamp(54px,6vw,88px)] leading-[0.99] tracking-[-4.7px] text-ink max-[1020px]:text-[clamp(52px,7vw,72px)] max-[1020px]:tracking-[-3.4px] max-[700px]:mt-[21px] max-[700px]:mb-4 max-[700px]:text-[clamp(53px,12vw,70px)] max-[700px]:tracking-[-3px]">
              Make room for{" "}
              <br />
              <em className="font-normal text-crimson">something</em>{" "}
              <br />
              unforgettable.
            </h1>
            <p className="m-0 max-w-[460px] text-[17px] leading-[1.8] text-muted max-[700px]:text-base">
              Find the live shows, big ideas, and shared moments that make
              getting out feel like the best part of the week.
            </p>
            <div className="mt-[31px] flex items-center gap-7 max-[700px]:mt-[25px] max-[700px]:flex-wrap max-[700px]:gap-[18px]">
              <a
                className="inline-flex min-h-[54px] items-center justify-center gap-6 rounded-sm bg-crimson px-[23px] text-[15px] font-semibold text-white no-underline transition hover:-translate-y-0.5 hover:bg-crimson-dark hover:shadow-[0_10px_24px_rgb(143_22_41_/_15%)] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft max-[700px]:min-h-[49px] max-[700px]:gap-[19px] max-[700px]:px-[17px] max-[700px]:text-sm"
                href="#events"
              >
                Explore events <span aria-hidden="true">↗</span>
              </a>
              <a
                className="inline-flex items-center gap-2.5 text-sm font-semibold text-ink no-underline focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
                href="#how-it-works"
              >
                How Moment works{" "}
                <span className="text-crimson" aria-hidden="true">
                  ↓
                </span>
              </a>
            </div>
            <div className="mt-[52px] flex items-center gap-3 text-[13px] tracking-[0.1px] text-[#817a75] max-[700px]:mt-[31px]">
              <span className="h-px w-7 bg-crimson" aria-hidden="true" />
              <span>Less scrolling. More stories to tell.</span>
            </div>
          </div>

          <div className="grid min-h-[490px] grid-cols-[1.08fr_0.92fr] gap-3 max-[1020px]:min-h-[405px] max-[700px]:min-h-[365px] max-[700px]:grid-cols-2 max-[700px]:grid-rows-[1.7fr_1fr]">
            <LandingEventVisual
              event={landingEventHighlights[0]}
              featured
              className="max-[700px]:col-span-2"
            />
            <div className="grid min-h-0 grid-rows-2 gap-3 max-[700px]:contents">
              {landingEventHighlights.slice(1).map((event) => (
                <LandingEventVisual event={event} key={event.name} />
              ))}
            </div>
          </div>
        </section>

        <section
          className="grid grid-cols-[minmax(240px,0.8fr)_1.7fr] items-center gap-12 border-y border-line px-[5.3%] py-[45px] max-[1020px]:grid-cols-1 max-[1020px]:gap-[23px] max-[1020px]:px-[2%] max-[700px]:gap-[18px] max-[700px]:px-0 max-[700px]:py-[33px]"
          id="events"
          aria-labelledby="discovery-title"
        >
          <div>
            <p className="m-0 text-xs font-bold tracking-[1.65px] text-crimson uppercase">
              A little inspiration
            </p>
            <h2
              className="mt-2 mb-0 font-editorial text-[28px] leading-[1.25] tracking-[-0.5px] text-ink"
              id="discovery-title"
            >
              What are you in the mood for?
            </h2>
          </div>
          <div
            className="grid grid-cols-4 gap-2.5 max-[700px]:grid-cols-2 max-[700px]:gap-2"
            aria-label="Event categories"
          >
            {eventCategories.map((category, index) => (
              <Link
                className="group flex min-h-[80px] items-center gap-[9px] border border-line px-[13px] text-sm font-semibold text-ink no-underline transition hover:border-crimson hover:bg-crimson hover:text-white focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft max-[700px]:min-h-[65px] max-[700px]:gap-[7px] max-[700px]:px-[10px] max-[700px]:text-[13px]"
                to={`/events?category=${category.value}`}
                key={category.value}
              >
                <span className="mt-[13px] self-start text-xs font-bold tracking-[0.7px] text-crimson group-hover:text-[#f7cbd0]">
                  {`0${index + 1}`}
                </span>
                {category.label}
                <span className="ml-auto text-sm text-crimson group-hover:text-white" aria-hidden="true">
                  ↗
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section
          className="relative flex min-h-[330px] flex-col items-center justify-center px-5 py-12 text-center max-[700px]:min-h-[250px]"
          id="how-it-works"
        >
          <span className="mb-[14px] text-[23px] text-crimson" aria-hidden="true">
            ✳
          </span>
          <p className="m-0 font-editorial text-[clamp(28px,3.5vw,43px)] leading-[1.3] tracking-[-1px] text-ink">
            The best memories don’t happen in another tab.
            <br />
            <em className="text-crimson">They happen out there.</em>
          </p>
          <a
            className="mt-[23px] inline-flex gap-[11px] text-[13px] font-bold text-ink no-underline focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
            href="#events"
          >
            Find your moment <span aria-hidden="true">↗</span>
          </a>
        </section>
      </main>

      <footer className="flex min-h-20 items-center justify-between border-t border-line text-xs text-muted max-[700px]:min-h-[72px] max-[700px]:gap-2">
        <Link
          className="inline-flex items-center gap-2 text-ink no-underline focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
          to="/"
          aria-label="Moment home"
        >
          <span
            className="grid size-[27px] place-items-center rounded-full bg-crimson pb-[3px] pr-[2px] font-editorial text-[15px] font-bold tracking-[-2px] text-white"
            aria-hidden="true"
          >
            m.
          </span>
          <span className="text-[15px] font-bold tracking-[-1px]">moment</span>
        </Link>
        <span className="max-[700px]:hidden">Make time for what moves you.</span>
        <span className="text-[#9d9690]">© Moment</span>
      </footer>
    </SiteShell>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/bookings" element={<BookingsPage />} />
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/events" element={<AdminEventsPage />} />
        <Route path="*" element={<LandingPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
