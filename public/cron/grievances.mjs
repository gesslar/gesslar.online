// Counts pull requests and issues written by AUTHOR in public repositories
// outside their own, and writes the totals to ../data/grievances.json for the
// /grievances page to read.
//
// It runs from cron on the web server, because GitHub refuses this search to
// anonymous visitors while the author's profile is private. It needs a GitHub
// token for the author's account, read from the GITHUB_TOKEN environment
// variable or from TOKEN_FILE. Read access to public repositories is enough.
//
// data/grievances.json is not part of the built site, so the deploy workflow
// excludes it (rsync_exclude) and a deploy leaves it in place. The crontab line:
//
//   */10 * * * * test -s "$HOME/.config/gesslar.online/github-token" && test -f "$HOME/gesslar.online/cron/grievances.mjs" && /usr/bin/node --no-warnings "$HOME/gesslar.online/cron/grievances.mjs" >> "$HOME/.config/gesslar.online/grievances.log" 2>&1

import {mkdir, readFile, rename, writeFile} from "node:fs/promises"
import {homedir} from "node:os"
import {dirname, resolve} from "node:path"
import {fileURLToPath} from "node:url"

const AUTHOR = "gesslar"
const OWN_OWNERS = ["gesslar", "gesslar-dev"]
const EXCLUDED_OWNERS = ["frogdice", "frogdiceinc"]
const EXCLUDED_REPOSITORY = /thresholdrpg/i
const OWN_QUALIFIERS = "-user:gesslar -org:gesslar-dev"
const PER_PAGE = 100
const SEARCH_LIMIT = 1000
const TOKEN_FILE = process.env.GRIEVANCES_TOKEN_FILE
  ?? resolve(homedir(), ".config/gesslar.online/github-token")

const scriptDirectory = dirname(fileURLToPath(import.meta.url))
const outputFile = resolve(scriptDirectory, "../data/grievances.json")

async function readToken() {
  if(process.env.GITHUB_TOKEN)
    return process.env.GITHUB_TOKEN.trim()

  let text

  try {
    text = await readFile(TOKEN_FILE, "utf8")
  } catch {
    throw new Error(`no token: set GITHUB_TOKEN or put one in ${TOKEN_FILE}`)
  }

  // The file holds the token alone, or a shell assignment such as
  // NAME=token, so that it can also be sourced.
  const line = text.split("\n").map(l => l.trim()).find(l => l && !l.startsWith("#")) ?? ""
  const token = line.replace(/^(export\s+)?[A-Za-z_][A-Za-z0-9_]*=/, "").replace(/^(["'])(.*)\1$/, "$2")

  if(!token)
    throw new Error(`no token in ${TOKEN_FILE}`)

  return token
}

async function searchPage(token, query, page) {
  const url = new URL("https://api.github.com/search/issues")

  url.searchParams.set("q", query)
  url.searchParams.set("per_page", String(PER_PAGE))
  url.searchParams.set("page", String(page))

  const response = await fetch(url, {
    headers: {
      "Accept": "application/vnd.github+json",
      "Authorization": `Bearer ${token}`,
      "User-Agent": "grievances-cron",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  })

  const body = await response.json().catch(() => ({}))

  if(!response.ok)
    throw new Error(`GitHub answered ${response.status} for "${query}": ${body.message ?? response.statusText}`)

  return body
}

// Returns the "owner/name" of every result, one entry per pull request or
// issue. GitHub serves at most SEARCH_LIMIT results for one query, so a query
// that matches more is an error here and never a short count.
async function searchRepositories(token, qualifiers) {
  const query = `author:${AUTHOR} is:public ${OWN_QUALIFIERS} ${qualifiers}`
  const repositories = []

  for(let page = 1; ; page++) {
    const {total_count: total, incomplete_results: incomplete, items} = await searchPage(token, query, page)

    // GitHub answers 200 with part of the matches when a search times out.
    if(incomplete)
      throw new Error(`GitHub returned incomplete results for "${query}"`)

    if(total > SEARCH_LIMIT)
      throw new Error(`"${query}" matches ${total} results and GitHub serves only ${SEARCH_LIMIT}; split the query`)

    for(const item of items)
      repositories.push(item.repository_url.replace("https://api.github.com/repos/", ""))

    if(items.length < PER_PAGE || repositories.length >= total)
      return repositories
  }
}

function isOutside(repository) {
  const owner = repository.split("/")[0].toLowerCase()

  if(OWN_OWNERS.includes(owner) || EXCLUDED_OWNERS.includes(owner))
    return false

  return !EXCLUDED_REPOSITORY.test(repository)
}

function tally(projects, repositories, field) {
  for(const repository of repositories.filter(isOutside)) {
    const project = projects.get(repository)
      ?? {repo: repository, merged: 0, pending: 0, issues: 0}

    project[field]++
    projects.set(repository, project)
  }
}

try {
  const token = await readToken()
  const projects = new Map()

  tally(projects, await searchRepositories(token, "is:pr is:merged"), "merged")
  tally(projects, await searchRepositories(token, "is:pr is:open"), "pending")
  tally(projects, await searchRepositories(token, "is:issue"), "issues")

  const weight = project => project.merged + project.pending + project.issues
  const sorted = [...projects.values()]
    .sort((a, b) => weight(b) - weight(a) || a.repo.localeCompare(b.repo))
  const sum = field => sorted.reduce((total, project) => total + project[field], 0)

  const grievances = {
    generatedAt: new Date().toISOString(),
    author: AUTHOR,
    totals: {merged: sum("merged"), pending: sum("pending"), issues: sum("issues")},
    projects: sorted,
  }

  // Written beside the target and renamed into place, so the page never reads
  // half a file.
  await mkdir(dirname(outputFile), {recursive: true})
  await writeFile(`${outputFile}.tmp`, `${JSON.stringify(grievances, null, 2)}\n`, "utf8")
  await rename(`${outputFile}.tmp`, outputFile)
} catch(error) {
  console.error(`${new Date().toISOString()} grievances: ${error.message}`)
  process.exitCode = 1
}
