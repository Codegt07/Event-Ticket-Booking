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

          <div
            className="relative grid min-h-[490px] place-items-center overflow-hidden bg-[linear-gradient(140deg,#f8e9e5_2%,#f4ded9_54%,#f1d8d1_100%)] max-[1020px]:min-h-[405px] max-[700px]:min-h-[365px]"
            aria-hidden="true"
          >
            <div className="pointer-events-none absolute top-1/2 left-1/2 size-[390px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-crimson/15 max-[700px]:size-[310px]">
              <div className="absolute inset-7 rounded-full border border-crimson/10" />
              <div className="absolute inset-[62px] rounded-full border border-crimson/10" />
            </div>
            <div className="absolute top-[42px] right-[51px] size-[116px] rounded-full bg-crimson opacity-95 max-[700px]:top-[30px] max-[700px]:right-8 max-[700px]:size-[77px]" />
            <div className="absolute bottom-[76px] left-[74px] size-5 rounded-full bg-[#d29b79]" />
            <div className="relative z-10 flex min-h-[282px] w-[min(76%,372px)] -rotate-[5deg] flex-col justify-between bg-[#fffdfa] px-[30px] pt-[27px] pb-[21px] shadow-[0_25px_80px_rgb(87_35_33_/_17%)] max-[1020px]:min-h-[240px] max-[1020px]:px-[23px] max-[1020px]:pt-[22px] max-[1020px]:pb-[18px] max-[700px]:min-h-[225px] max-[700px]:w-[min(76%,330px)] max-[700px]:px-[21px] max-[700px]:pt-5 max-[700px]:pb-4">
              <span className="absolute top-[69%] left-[-9px] size-[17px] rounded-full bg-[#f3dfda]" />
              <span className="absolute top-[69%] right-[-9px] size-[17px] rounded-full bg-[#f3dfda]" />
              <div className="flex items-center justify-between text-[11px] font-bold tracking-[1.4px] text-[#8c817c]">
                <span>YOUR NEXT PLAN</span>
                <span className="text-[21px] font-normal text-crimson">
                  ✳
                </span>
              </div>
              <div className="font-editorial text-[42px] leading-[1.05] tracking-[-1.8px] text-ink max-[1020px]:text-[32px] max-[700px]:text-[34px]">
                Starts with
                <br />
                showing up.
              </div>
              <div className="h-px border-t border-dashed border-[#d9c9c2]" />
              <div className="flex items-center justify-between text-xs font-bold tracking-[1.05px] text-crimson">
                <span>LIVE · LOCAL · UNFORGETTABLE</span>
                <span className="text-[19px] font-normal">↗</span>
              </div>
            </div>
            <div className="absolute right-[9%] bottom-[12%] z-20 flex size-[91px] rotate-[9deg] flex-col items-center justify-center rounded-full bg-crimson text-xs font-bold leading-[1.55] tracking-[1.4px] text-white max-[700px]:right-[5%] max-[700px]:bottom-[11%] max-[700px]:size-[76px]">
              <span>MAKE</span>
              <span>IT A</span>
              <span>MOMENT</span>
            </div>
            <span className="absolute bottom-[21px] left-[25px] text-xs font-bold tracking-[1.5px] text-[#9c7770]">
              GOOD THINGS HAPPEN OUT THERE
            </span>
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
