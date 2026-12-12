import { CreateTable, JoinTable } from "@/components/CreateTable";
import { HeroCards, PreferencesButton, RecentTables } from "@/components/home/HomeExtras";
import { Monogram } from "@/components/table/TopBar";

/**
 * The entry screen: start a private table or get back to one. No marketing:
 * on a phone the first screen holds the wordmark, Join and the top of Create
 * (whose button stays pinned to the bottom); on a laptop it's all in view.
 */
export default function Home() {
  return (
    <div className="table-room grain flex min-h-dvh flex-1 flex-col">
      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-8 px-4 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,35rem)] lg:gap-16 lg:px-10 lg:pt-14">
        <div className="flex flex-col gap-7 lg:sticky lg:top-14 lg:self-start lg:pb-10">
          <div className="hidden pb-2 lg:block">
            <HeroCards />
          </div>
          <header className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <Monogram size={36} />
                <h1 className="font-display text-[30px] font-medium leading-none tracking-[-0.02em] text-ivory-50 sm:text-[34px]">GaragePoker</h1>
              </div>
              <p className="max-w-[24rem] text-[15px] leading-relaxed text-ivory-400">
                Private poker tables for your home game. Free, no accounts, no real money.
              </p>
            </div>
          </header>

          <section aria-labelledby="join-title" className="flex flex-col gap-2.5">
            <h2 id="join-title" className="text-[13px] font-medium text-ivory-400">
              Join a table
            </h2>
            <JoinTable />
          </section>

          <RecentTables />

          <div className="hidden lg:block">
            <PreferencesButton />
          </div>
        </div>

        <main
          aria-labelledby="create-title"
          className="flex flex-col rounded-t-[22px] bg-graphite-850 px-5 pt-6 shadow-[inset_0_1px_0_rgb(255_255_255/.06),0_0_0_1px_rgb(255_255_255/.05),var(--shadow-3)] lg:mb-14 lg:rounded-[22px]"
        >
          <div className="mb-6 flex flex-col gap-1">
            <h2 id="create-title" className="font-display text-[24px] font-medium tracking-[-0.01em] text-ivory-50">
              New private table
            </h2>
            <p className="text-[13.5px] text-ivory-500">Only people you send the link to can find it. You approve every seat.</p>
          </div>
          <CreateTable />
          <div className="flex justify-center pb-4 pt-2 lg:hidden">
            <PreferencesButton />
          </div>
        </main>
      </div>
    </div>
  );
}
