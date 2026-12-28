import Footer from "@/components/Footer";
import ChatPopup from "@/components/ChatPopup";
import FocusTimer from "@/components/FocusTimer";

const Home = () => {
  return (
    <div className="flex min-h-screen w-full flex-col">
      <div aria-hidden="true" className="ambient-space">
        {[
          { left: "9%", top: "18%", delay: "0s" },
          { left: "22%", top: "11%", delay: "1.2s" },
          { left: "38%", top: "22%", delay: "2.1s" },
          { left: "57%", top: "13%", delay: "0.7s" },
          { left: "72%", top: "31%", delay: "1.8s" },
          { left: "87%", top: "42%", delay: "0.4s" },
          { left: "14%", top: "46%", delay: "2.5s" },
          { left: "31%", top: "58%", delay: "0.9s" },
          { left: "51%", top: "49%", delay: "1.6s" },
          { left: "68%", top: "65%", delay: "0.2s" },
          { left: "91%", top: "76%", delay: "2.8s" },
          { left: "22%", top: "83%", delay: "1.1s" },
          { left: "43%", top: "91%", delay: "2.3s" },
          { left: "77%", top: "89%", delay: "0.6s" },
        ].map((star, index) => (
          <span
            key={index}
            className="ambient-star"
            style={{
              left: star.left,
              top: star.top,
              animationDelay: star.delay,
            }}
          />
        ))}
        <span className="ambient-planet ambient-planet--ringed" />
        <span className="ambient-planet ambient-planet--small" />
        <span className="ambient-planet ambient-planet--tiny" />
      </div>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-12 pt-8 sm:px-6 sm:pt-12 lg:px-8">
        <header className="mb-12 flex flex-col gap-8 lg:mb-16 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-cyan-100/15 bg-cyan-100/[0.05] px-3 py-1.5 text-xs font-medium text-cyan-100">
              <span
                className="h-1.5 w-1.5 rounded-full bg-cyan-200"
                aria-hidden="true"
              />
              A calmer way to study
            </p>
            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Make space for
              <span className="block bg-gradient-to-r from-cyan-200 to-violet-300 bg-clip-text text-transparent">
                how you learn.
              </span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
              Discover the study approaches that work for you, get a practical
              mix of strategies, and make your next focus session feel more
              intentional.
            </p>
          </div>
          <nav aria-label="Page sections" className="flex flex-wrap gap-3">
            <a
              className="rounded-xl bg-gradient-to-r from-cyan-200 to-violet-300 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:brightness-110"
              href="#quiz"
            >
              Explore my study style
            </a>
            <a
              className="rounded-xl border border-white/10 px-4 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/[0.05]"
              href="#focus"
            >
              Open focus timer
            </a>
          </nav>
        </header>

        <section id="quiz" className="scroll-mt-8">
          <ChatPopup />
        </section>

        <section
          aria-labelledby="focus-title"
          className="mt-16 scroll-mt-8 sm:mt-20"
          id="focus"
        >
          <div className="mb-5 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-violet-200/80">
              Your study toolkit
            </p>
            <h2
              id="focus-title"
              className="mt-2 text-2xl font-semibold text-white sm:text-3xl"
            >
              Make room to focus
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-300 sm:text-base">
              A simple focus timer is here whenever you want to turn a good
              strategy into a study session.
            </p>
          </div>
          <FocusTimer />
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              ["See it", "Sketch a process or map the big ideas."],
              ["Say it", "Explain the concept aloud in your own words."],
              ["Try it", "Use a practice problem or real example."],
            ].map(([title, detail]) => (
              <div
                key={title}
                className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4"
              >
                <h3 className="text-sm font-semibold text-white">{title}</h3>
                <p className="mt-1 text-xs leading-5 text-slate-400">
                  {detail}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Home;
