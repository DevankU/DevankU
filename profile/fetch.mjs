import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_DIR = path.join(__dirname, 'data');
const OUT_PATH = path.join(DATA_DIR, 'github.json');

const OVERVIEW_QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    name
    createdAt
    followers {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      totalPullRequestContributions
      totalIssueContributions
      totalRepositoryContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
      totalCount
      nodes {
        name
        stargazerCount
        forkCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
}
`;

const YEAR_QUERY = `
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      restrictedContributionsCount
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

function levelToIndex(level) {
  switch (level) {
    case 'FIRST_QUARTILE':
      return 1;
    case 'SECOND_QUARTILE':
      return 2;
    case 'THIRD_QUARTILE':
      return 3;
    case 'FOURTH_QUARTILE':
      return 4;
    default:
      return 0;
  }
}

function computeStreaks(days) {
  let longest = { days: 0, start: null, end: null };
  let run = { days: 0, start: null, end: null };

  for (const d of days) {
    if (d.count > 0) {
      if (run.days === 0) run.start = d.date;
      run.days += 1;
      run.end = d.date;
      if (run.days > longest.days) {
        longest = { ...run };
      }
    } else {
      run = { days: 0, start: null, end: null };
    }
  }

  let current = { days: 0, start: null, end: null };
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].count === 0 && idx > 0 && days[idx - 1].count > 0) {
    idx -= 1;
  }
  while (idx >= 0 && days[idx].count > 0) {
    current.days += 1;
    if (!current.end) current.end = days[idx].date;
    current.start = days[idx].date;
    idx -= 1;
  }

  return { current, longest };
}

async function runGraphQL(token, username, query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${username}-profile-cards`,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL error ${res.status}: ${body}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL returned errors: ${JSON.stringify(json.errors)}`);
  }
  return json.data;
}

function formatCalendar(cc) {
  const weeks = cc.contributionCalendar.weeks.map((w) =>
    w.contributionDays.map((d) => ({
      date: d.date,
      count: d.contributionCount,
      level: levelToIndex(d.contributionLevel),
    }))
  );
  const flatDays = weeks.flat();
  const streaks = computeStreaks(flatDays);
  return {
    totalContributions: cc.contributionCalendar.totalContributions,
    weeks,
    currentStreak: streaks.current,
    longestStreak: streaks.longest,
  };
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log('No GITHUB_TOKEN found; skipping GitHub API fetch (render.mjs will use sample data).');
    process.exit(0);
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const username = config.username;

  const overview = await runGraphQL(token, username, OVERVIEW_QUERY, { login: username });
  const user = overview?.user;
  if (!user) {
    throw new Error(`GitHub user "${username}" not found.`);
  }

  const cc = user.contributionsCollection;
  const repoNodes = user.repositories.nodes || [];
  const stars = repoNodes.reduce((sum, r) => sum + (r.stargazerCount || 0), 0);

  const langMap = new Map();
  for (const repo of repoNodes) {
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node.name;
      const prev = langMap.get(name) || { name, size: 0, color: edge.node.color || '#888888' };
      prev.size += edge.size;
      langMap.set(name, prev);
    }
  }

  const totalBytes = Array.from(langMap.values()).reduce((s, l) => s + l.size, 0) || 1;
  const languages = Array.from(langMap.values())
    .sort((a, b) => b.size - a.size)
    .map((l) => ({
      name: l.name,
      size: l.size,
      percent: Number(((l.size / totalBytes) * 100).toFixed(2)),
      color: l.color,
    }));

  const createdYear = new Date(user.createdAt).getUTCFullYear();
  const currentYear = new Date().getUTCFullYear();
  const years = {};

  for (let year = currentYear; year >= createdYear; year--) {
    const from = `${year}-01-01T00:00:00Z`;
    const to = `${year}-12-31T23:59:59Z`;
    const yearData = await runGraphQL(token, username, YEAR_QUERY, { login: username, from, to });
    const ycc = yearData?.user?.contributionsCollection;
    if (ycc) {
      years[String(year)] = {
        year,
        ...formatCalendar(ycc),
        stats: {
          commits: (ycc.totalCommitContributions || 0) + (ycc.restrictedContributionsCount || 0),
          prs: ycc.totalPullRequestContributions || 0,
          issues: ycc.totalIssueContributions || 0,
        },
      };
    }
  }

  const payload = {
    fetchedAt: new Date().toISOString(),
    username: user.login,
    createdYear,
    currentYear,
    followers: user.followers.totalCount,
    stats: {
      commits: (cc.totalCommitContributions || 0) + (cc.restrictedContributionsCount || 0),
      prs: cc.totalPullRequestContributions || 0,
      issues: cc.totalIssueContributions || 0,
      stars,
      repos: user.repositories.totalCount || repoNodes.length,
    },
    calendar: formatCalendar(cc),
    years,
    languages,
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(payload, null, 2), 'utf8');
  console.log(`Saved GitHub profile data (${Object.keys(years).join(', ')}) to ${path.relative(ROOT, OUT_PATH)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
