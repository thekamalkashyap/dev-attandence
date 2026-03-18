import ActivityChart from "@/components/ActivityChart";
import ThemeToggle from "@/components/ThemeToggle";
import { getGithubActivity, getOrgMembers } from "@/lib/github";

export const dynamic = "force-dynamic";

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

type HomeProps = {
  searchParams?: { user?: string; org?: string; start?: string; end?: string };
};

export default async function Home({ searchParams }: HomeProps) {
  const token = process.env.GITHUB_TOKEN;
  const username = process.env.GITHUB_USERNAME;
  const defaultOrg = process.env.GITHUB_ORG ?? "Wendor-in";
  const userParam = searchParams?.user?.trim();
  const orgParam = searchParams?.org?.trim();
  const startParam = searchParams?.start?.trim();
  const endParam = searchParams?.end?.trim();
  const effectiveUser =
    userParam && userParam.length > 0 ? userParam : username;
  const effectiveOrg = orgParam && orgParam.length > 0 ? orgParam : defaultOrg;

  if (!token || !username) {
    return (
      <main className="flex-1 px-6 py-16 lg:px-12">
        <div className="mx-auto max-w-3xl rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-elevated)] p-8 shadow-[var(--shadow)]">
          <h1 className="text-2xl font-semibold text-[color:var(--text)]">
            Missing GitHub credentials
          </h1>
          <p className="mt-3 text-[color:var(--muted)]">
            Add <span className="font-mono">GITHUB_TOKEN</span> and{" "}
            <span className="font-mono">GITHUB_USERNAME</span> to your
            environment variables to see your activity dashboard.
          </p>
        </div>
      </main>
    );
  }

  if (!effectiveUser) {
    return null;
  }

  const [data, orgMembers] = await Promise.all([
    getGithubActivity(
      effectiveUser,
      token,
      effectiveOrg,
      startParam || undefined,
      endParam || undefined,
    ),
    getOrgMembers(effectiveOrg, token).catch(() => []),
  ]);
  const members = orgMembers.map((member) => member.login);

  return (
    <main className="flex-1 px-6 py-10 lg:px-12">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <header className="flex flex-col gap-4">
          <div className="inline-flex items-center gap-3 text-sm uppercase tracking-[0.3em] text-[color:var(--muted)]">
            <span className="h-2 w-2 rounded-full bg-[color:var(--accent)]" />
            Manager Report
          </div>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-3xl font-semibold text-[color:var(--text)] md:text-4xl">
                Monthly Activity Report
              </h1>
              <p className="mt-2 text-[color:var(--muted)]">
                {data.rangeDays} days • {formatDate(data.rangeStart)} –{" "}
                {formatDate(data.rangeEnd)}
              </p>
            </div>
            <div className="flex flex-col items-start gap-3 lg:items-end">
              <ThemeToggle />
              <div className="flex flex-wrap items-center gap-2">
                <form
                  action="/"
                  method="get"
                  className="flex items-center gap-2 rounded-full border border-[color:var(--border)] bg-[color:var(--bg-elevated)] px-3 py-2 text-sm"
                >
                  <span className="text-[color:var(--muted)]">Member</span>
                  <input
                    name="user"
                    defaultValue={effectiveUser}
                    placeholder="github username"
                    list="org-members"
                    className="w-36 bg-transparent text-[color:var(--text)] outline-none placeholder:text-[color:var(--muted)]"
                  />
                  <datalist id="org-members">
                    {members.map((member) => (
                      <option key={member} value={member} />
                    ))}
                  </datalist>
                  <input
                    name="org"
                    defaultValue={effectiveOrg}
                    placeholder="org"
                    className="w-28 bg-transparent text-[color:var(--text)] outline-none placeholder:text-[color:var(--muted)]"
                  />
                  <span className="text-[color:var(--muted)]">Range</span>
                  <input
                    type="date"
                    name="start"
                    defaultValue={data.rangeStart}
                    className="bg-transparent text-[color:var(--text)] outline-none"
                  />
                  <span className="text-[color:var(--muted)]">→</span>
                  <input
                    type="date"
                    name="end"
                    defaultValue={data.rangeEnd}
                    className="bg-transparent text-[color:var(--text)] outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-full border border-[color:var(--border)] bg-[color:var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[color:var(--text)]"
                  >
                    Load
                  </button>
                </form>
                <p className="text-xs text-[color:var(--muted)]">
                  Org member list uses the token and may require{" "}
                  <span className="font-mono">read:org</span>.
                </p>
                <div className="rounded-full border border-[color:var(--border)] bg-[color:var(--bg-elevated)] px-4 py-2 text-sm text-[color:var(--muted)]">
                  Reporting on @{effectiveUser}
                </div>
              </div>
            </div>
          </div>
          <p className="max-w-3xl text-lg text-[color:var(--text)]">
            {data.summary}
          </p>
        </header>

        <section className="grid gap-4 md:grid-cols-3">
          {[
            {
              label: "Total commits",
              value: data.totals.commits,
            },
            {
              label: "PRs opened",
              value: data.totals.prsOpened,
            },
            {
              label: "PRs merged",
              value: data.totals.prsMerged,
            },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-elevated)] p-6 shadow-[var(--shadow)]"
            >
              <p className="text-sm text-[color:var(--muted)]">{card.label}</p>
              <p className="mt-4 text-3xl font-semibold text-[color:var(--text)]">
                {card.value}
              </p>
            </div>
          ))}
        </section>

        <section className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-elevated)] p-6 shadow-[var(--shadow)]">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[color:var(--text)]">
                Commits per day
              </h2>
              <div className="text-xs uppercase tracking-[0.2em] text-[color:var(--muted)]">
                {data.rangeDays} days
              </div>
            </div>
            <div className="mt-4">
              <ActivityChart
                data={data.days.map((day) => ({
                  date: day.date,
                  commits: day.commits,
                }))}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-elevated)] p-6 shadow-[var(--shadow)]">
            <h2 className="text-lg font-semibold text-[color:var(--text)]">
              Monthly focus
            </h2>
            <div className="mt-5 space-y-4 text-sm text-[color:var(--muted)]">
              <div className="flex items-center justify-between">
                <span>Repositories touched</span>
                <span className="font-semibold text-[color:var(--text)]">
                  {data.totals.repos}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Average commits / day</span>
                <span className="font-semibold text-[color:var(--text)]">
                  {(data.totals.commits / data.rangeDays).toFixed(1)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>PRs merged ratio</span>
                <span className="font-semibold text-[color:var(--text)]">
                  {data.totals.prsOpened === 0
                    ? "0%"
                    : `${Math.round(
                        (data.totals.prsMerged / data.totals.prsOpened) * 100,
                      )}%`}
                </span>
              </div>
              <p className="rounded-xl border border-dashed border-[color:var(--border)] bg-[color:var(--accent-soft)] px-4 py-3 text-[color:var(--text)]">
                Use this snapshot to answer: “What did the team member work on this month?”
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-elevated)] p-6 shadow-[var(--shadow)]">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[color:var(--text)]">
              Recent activity
            </h2>
            <span className="text-xs uppercase tracking-[0.2em] text-[color:var(--muted)]">
              Commits
            </span>
          </div>
          <div className="mt-6 space-y-3">
            {data.recentCommits.length === 0 ? (
              <p className="py-6 text-sm text-[color:var(--muted)]">
                No commits found for this range.
              </p>
            ) : (
              (() => {
                const todayKey = new Date().toISOString().slice(0, 10);
                const todayData = data.days.find(
                  (day) => day.date === todayKey,
                );
                const todayCommits = data.recentCommits.filter((commit) =>
                  commit.date.startsWith(todayKey),
                );

                return (
                  <div className="space-y-3">
                    {todayData && todayData.commits > 0 && (
                      <details className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg-elevated)] p-4 shadow-[var(--shadow)]">
                        <summary className="cursor-pointer text-sm font-semibold text-[color:var(--text)]">
                          Today summary • {todayData.commits}{" "}
                          {todayData.commits === 1 ? "commit" : "commits"}
                        </summary>
                        <div className="mt-3 space-y-2 text-sm text-[color:var(--muted)]">
                          <p className="text-[color:var(--text)]">
                            {todayCommits.length} commit
                            {todayCommits.length === 1 ? "" : "s"} across{" "}
                            {new Set(todayCommits.map((commit) => commit.repo))
                              .size}{" "}
                            repos today.
                          </p>
                          {todayCommits.map((commit) => (
                            <div key={commit.sha} className="flex flex-col">
                              <span className="text-[color:var(--text)]">
                                {commit.message}
                              </span>
                              <span className="text-xs">{commit.repo}</span>
                            </div>
                          ))}
                        </div>
                      </details>
                    )}

                    {data.recentCommits.map((commit) => (
                      <details
                        key={commit.sha}
                        className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg-elevated)] p-4 shadow-[var(--shadow)]"
                      >
                        <summary className="cursor-pointer text-sm font-semibold text-[color:var(--text)]">
                          {commit.message}
                        </summary>
                        <div className="mt-3 space-y-2 text-sm text-[color:var(--muted)]">
                          <p className="text-[color:var(--text)]">
                            Summary: {commit.message}
                          </p>
                          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                            <div>
                              <div className="text-[color:var(--text)]">
                                Repo: {commit.repo}
                              </div>
                              <div className="font-mono text-xs">
                                Commit: {commit.sha}
                              </div>
                            </div>
                            <div>
                              {new Date(commit.date).toLocaleString("en-US", {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </div>
                          </div>
                        </div>
                      </details>
                    ))}
                  </div>
                );
              })()
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
