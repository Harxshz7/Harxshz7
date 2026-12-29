import fs from 'node:fs';
const token = process.env.GITHUB_TOKEN;
if (!token) { console.log('No GITHUB_TOKEN: skipping fetch.'); process.exit(0); }
const { user } = JSON.parse(fs.readFileSync(new URL('config.json', import.meta.url)));
const query = `query($u:String!){user(login:$u){
 followers{totalCount} pullRequests{totalCount} issues{totalCount}
 contributionsCollection{totalCommitContributions contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}
 repositories(first:100,ownerAffiliations:OWNER,isFork:false,privacy:PUBLIC){totalCount nodes{name stargazerCount primaryLanguage{name color}
  languages(first:20){edges{size node{name color}}}}}}}`;
const res = await fetch('https://api.github.com/graphql', { method: 'POST',
  headers: { Authorization: `bearer ${token}` }, body: JSON.stringify({ query, variables: { u: user } }) });
const json = await res.json();
if (!res.ok || json.errors) { console.error(json); process.exit(1); }
fs.mkdirSync(new URL('data/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('data/github.json', import.meta.url), JSON.stringify(json.data.user));
