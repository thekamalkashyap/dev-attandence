type CommitItem = {
  sha: string;
  html_url: string;
  commit: {
    message: string;
    author: {
      date: string;
    };
  };
  repository: {
    full_name: string;
  };
};

type IssueItem = {
  created_at: string;
  closed_at: string | null;
};

export type DailyActivity = {
  date: string;
  commits: number;
  commitMessages: string[];
  prsOpened: number;
  prsMerged: number;
};

export type RecentCommit = {
  message: string;
  repo: string;
  date: string;
  url: string;
  sha: string;
};

export type GithubActivityResponse = {
  rangeStart: string;
  rangeEnd: string;
  rangeDays: number;
  days: DailyActivity[];
  recentCommits: RecentCommit[];
  totals: {
    commits: number;
    prsOpened: number;
    prsMerged: number;
    repos: number;
  };
  summary: string;
};

export type OrgMember = {
  login: string;
  avatar_url: string;
};

const GITHUB_API = "https://api.github.com";

const toDateKey = (iso: string) => iso.slice(0, 10);

const toDateOnly = (value: Date) => value.toISOString().slice(0, 10);

const getDateRange = (start?: string, end?: string) => {
  if (!start || !end) {
    const days: string[] = [];
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

    const cursor = new Date(monthStart);
    while (cursor <= now) {
      days.push(toDateOnly(cursor));
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    return days;
  }

  const startDate = new Date(`${start}T00:00:00Z`);
  const endDate = new Date(`${end}T00:00:00Z`);

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    throw new Error("Invalid date range.");
  }

  if (startDate > endDate) {
    throw new Error("Start date must be before end date.");
  }

  const days: string[] = [];
  const cursor = new Date(startDate);

  while (cursor <= endDate) {
    days.push(toDateOnly(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return days;
};

const fetchJson = async <T>(
  url: string,
  token: string,
  accept = "application/vnd.github+json",
): Promise<T> => {
  const res = await fetch(url, {
    headers: {
      Accept: accept,
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub API error ${res.status}: ${text}`);
  }

  return (await res.json()) as T;
};

export const getOrgMembers = async (
  org: string,
  token: string,
): Promise<OrgMember[]> => {
  const url = `${GITHUB_API}/orgs/${encodeURIComponent(
    org,
  )}/members?per_page=100`;
  return fetchJson<OrgMember[]>(url, token);
};

export const getGithubActivity = async (
  username: string,
  token: string,
  org?: string,
  startDate?: string,
  endDate?: string,
): Promise<GithubActivityResponse> => {
  const days = getDateRange(startDate, endDate);
  const rangeStart = days[0];
  const rangeEnd = days[days.length - 1];
  const orgQualifier = org ? ` org:${org}` : "";

  const commitsUrl = `${GITHUB_API}/search/commits?q=${encodeURIComponent(
    `author:${username}${orgQualifier} author-date:>=${rangeStart}`,
  )}&per_page=100&sort=author-date&order=desc`;

  const openedPrsUrl = `${GITHUB_API}/search/issues?q=${encodeURIComponent(
    `type:pr author:${username}${orgQualifier} created:>=${rangeStart}`,
  )}&per_page=100&sort=created&order=desc`;

  const mergedPrsUrl = `${GITHUB_API}/search/issues?q=${encodeURIComponent(
    `type:pr author:${username}${orgQualifier} is:merged merged:>=${rangeStart}`,
  )}&per_page=100&sort=updated&order=desc`;

  const [commitsResponse, openedPrsResponse, mergedPrsResponse] =
    await Promise.all([
      fetchJson<{ items: CommitItem[] }>(
        commitsUrl,
        token,
        "application/vnd.github.cloak-preview+json",
      ),
      fetchJson<{ items: IssueItem[] }>(openedPrsUrl, token),
      fetchJson<{ items: IssueItem[] }>(mergedPrsUrl, token),
    ]);

  const activityByDate = new Map<string, DailyActivity>();
  days.forEach((date) => {
    activityByDate.set(date, {
      date,
      commits: 0,
      commitMessages: [],
      prsOpened: 0,
      prsMerged: 0,
    });
  });

  const repoSet = new Set<string>();

  commitsResponse.items.forEach((item) => {
    const dateKey = toDateKey(item.commit.author.date);
    const entry = activityByDate.get(dateKey);
    if (!entry) return;

    entry.commits += 1;
    entry.commitMessages.push(item.commit.message.split("\n")[0]);
    repoSet.add(item.repository.full_name);
  });

  openedPrsResponse.items.forEach((item) => {
    const dateKey = toDateKey(item.created_at);
    const entry = activityByDate.get(dateKey);
    if (!entry) return;
    entry.prsOpened += 1;
  });

  mergedPrsResponse.items.forEach((item) => {
    if (!item.closed_at) return;
    const dateKey = toDateKey(item.closed_at);
    const entry = activityByDate.get(dateKey);
    if (!entry) return;
    entry.prsMerged += 1;
  });

  const recentCommits: RecentCommit[] = commitsResponse.items
    .slice(0, 12)
    .map((item) => ({
      message: item.commit.message.split("\n")[0],
      repo: item.repository.full_name,
      date: item.commit.author.date,
      url: item.html_url,
      sha: item.sha,
    }));

  const daysArray = days.map((date) => activityByDate.get(date)!);

  const totals = daysArray.reduce(
    (acc, day) => {
      acc.commits += day.commits;
      acc.prsOpened += day.prsOpened;
      acc.prsMerged += day.prsMerged;
      return acc;
    },
    { commits: 0, prsOpened: 0, prsMerged: 0 },
  );

  const summary = `Worked on ${repoSet.size} ${
    repoSet.size === 1 ? "repository" : "repositories"
  }, made ${totals.commits} ${totals.commits === 1 ? "commit" : "commits"}, and opened ${
    totals.prsOpened
  } ${totals.prsOpened === 1 ? "PR" : "PRs"} in this range.`;

  return {
    rangeStart,
    rangeEnd,
    rangeDays: daysArray.length,
    days: daysArray,
    recentCommits,
    totals: {
      ...totals,
      repos: repoSet.size,
    },
    summary,
  };
};
