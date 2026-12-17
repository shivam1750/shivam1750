import { mkdir, writeFile } from 'node:fs/promises';
import config from './config.json' with { type: 'json' };

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN is not set; sample data will be shown.');
  process.exit(0);
}
const query = `query($login:String!){user(login:$login){followers{totalCount} repositories(ownerAffiliations:OWNER,first:100){totalCount nodes{name stargazerCount forkCount languages(first:20,orderBy:SIZE){edges{size}nodes{name}}}} contributionsCollection{totalCommitContributions totalPullRequestContributions totalIssueContributions contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
const response = await fetch('https://api.github.com/graphql', {
  method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
  body: JSON.stringify({ query, variables: { login: config.username } })
});
if (!response.ok) throw new Error(`GitHub returned ${response.status}: ${await response.text()}`);
const payload = await response.json();
if (payload.errors?.length) throw new Error(payload.errors.map(x => x.message).join('; '));
const user = payload.data.user, calendar = user.contributionsCollection.contributionCalendar;
const days = calendar.weeks.flatMap(w => w.contributionDays);
let run = 0, longest = 0, current = 0;
for (const day of days) { run = day.contributionCount ? run + 1 : 0; longest = Math.max(longest, run); }
for (const day of [...days].reverse()) { if (!day.contributionCount) break; current++; }
const languages = {};
for (const repo of user.repositories.nodes) repo.languages.edges.forEach((edge, i) => {
  const name = repo.languages.nodes[i]?.name;
  if (name) languages[name] = (languages[name] || 0) + edge.size;
});
const result = {
  sample: false,
  stats: { commits: user.contributionsCollection.totalCommitContributions, pullRequests: user.contributionsCollection.totalPullRequestContributions, issues: user.contributionsCollection.totalIssueContributions, stars: user.repositories.nodes.reduce((sum, r) => sum + r.stargazerCount, 0), repos: user.repositories.totalCount, followers: user.followers.totalCount },
  contributions: { total: calendar.totalContributions, currentStreak: current, longestStreak: longest, days },
  languages: Object.entries(languages).sort((a, b) => b[1] - a[1]).slice(0, 8),
  repositories: Object.fromEntries(user.repositories.nodes.map(repo => [repo.name, { stars: repo.stargazerCount, forks: repo.forkCount }]))
};
await mkdir(new URL('./data/', import.meta.url), { recursive: true });
await writeFile(new URL('./data/github.json', import.meta.url), JSON.stringify(result, null, 2) + '\n');
console.log('Fetched public GitHub profile data.');
