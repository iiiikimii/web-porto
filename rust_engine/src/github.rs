use std::collections::HashMap;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use reqwest::header::{ACCEPT, HeaderMap, HeaderValue, USER_AGENT};
use serde::Deserialize;

use crate::cv_data::{CV_PROFILE, DEFAULT_USERNAME, FEATURED_APPS, find_featured_meta};
use crate::models::{
    ActivityEvent, CommitInfo, ContactRequest, ContactResponse, GitHubProfile, LanguageStat,
    PortfolioSnapshot, RepoDetail, RepoItem,
};

const GITHUB_API_BASE: &str = "https://api.github.com";

#[derive(Debug, Deserialize)]
struct RawGitHubUser {
    login: String,
    name: Option<String>,
    bio: Option<String>,
    avatar_url: String,
    html_url: String,
    location: Option<String>,
    blog: Option<String>,
    public_repos: u64,
    followers: Option<u64>,
    following: Option<u64>,
    updated_at: Option<String>,
}

#[derive(Debug, Deserialize)]
struct RawGitHubRepo {
    id: u64,
    name: String,
    full_name: String,
    description: Option<String>,
    language: Option<String>,
    #[serde(default)]
    topics: Vec<String>,
    #[serde(default)]
    stargazers_count: u64,
    #[serde(default)]
    forks_count: u64,
    #[serde(default)]
    watchers_count: u64,
    #[serde(default)]
    open_issues_count: u64,
    #[serde(default)]
    fork: bool,
    #[serde(default)]
    archived: bool,
    default_branch: Option<String>,
    html_url: String,
    homepage: Option<String>,
    created_at: Option<String>,
    updated_at: Option<String>,
    pushed_at: Option<String>,
}

#[derive(Debug, Deserialize)]
struct RawGitHubEvent {
    id: String,
    #[serde(rename = "type")]
    event_type: String,
    repo: Option<RawEventRepo>,
    payload: Option<serde_json::Value>,
    created_at: Option<String>,
}

#[derive(Debug, Deserialize)]
struct RawEventRepo {
    name: String,
}

#[derive(Debug, Deserialize)]
struct RawCommitEntry {
    sha: String,
    html_url: String,
    commit: RawCommitInner,
}

#[derive(Debug, Deserialize)]
struct RawCommitInner {
    message: String,
    author: Option<RawCommitAuthor>,
}

#[derive(Debug, Deserialize)]
struct RawCommitAuthor {
    name: Option<String>,
    date: Option<String>,
}

#[derive(Debug, Deserialize)]
struct RawReadme {
    content: Option<String>,
}

#[derive(Clone)]
pub struct GitHubClient {
    http: reqwest::Client,
    pub username: String,
}

impl GitHubClient {
    pub fn from_env() -> Self {
        let username = std::env::var("GITHUB_USERNAME")
            .ok()
            .filter(|s| !s.trim().is_empty())
            .unwrap_or_else(|| DEFAULT_USERNAME.to_string());
        Self::new(username)
    }

    pub fn new(username: impl Into<String>) -> Self {
        let mut headers = HeaderMap::new();
        headers.insert(ACCEPT, HeaderValue::from_static("application/vnd.github+json"));
        headers.insert(USER_AGENT, HeaderValue::from_static("kimi-portfolio-rust/1.0"));
        headers.insert(
            "X-GitHub-Api-Version",
            HeaderValue::from_static("2022-11-28"),
        );

        let http = reqwest::Client::builder()
            .default_headers(headers)
            .timeout(Duration::from_secs(10))
            .build()
            .unwrap_or_else(|_| reqwest::Client::new());

        Self {
            http,
            username: username.into(),
        }
    }

    pub fn fallback_profile(&self, repo_count: usize) -> GitHubProfile {
        GitHubProfile {
            login: self.username.clone(),
            name: Some(CV_PROFILE.short_name.to_string()),
            bio: Some(
                "7th-semester Informatics student building FinTech AI, Rust serverless crypto terminals, full-stack web apps, and ESP32 IoT systems."
                    .to_string(),
            ),
            avatar_url: format!("https://avatars.githubusercontent.com/{}?size=460", self.username),
            html_url: format!("https://github.com/{}", self.username),
            location: Some(CV_PROFILE.location.to_string()),
            blog: None,
            public_repos: repo_count as u64,
            followers: None,
            following: None,
            updated_at: None,
            fallback: Some(true),
        }
    }

    pub fn fallback_repos(&self) -> Vec<RepoItem> {
        FEATURED_APPS
            .iter()
            .enumerate()
            .map(|(idx, meta)| RepoItem {
                id: 9000 + idx as u64,
                name: meta.repo_name.to_string(),
                full_name: format!("{}/{}", self.username, meta.repo_name),
                title: meta.title.to_string(),
                category: meta.category.to_string(),
                accent: meta.accent.to_string(),
                featured: true,
                is_profile_readme: false,
                description: meta.tagline.to_string(),
                summary: Some(meta.summary.to_string()),
                highlights: meta.highlights.iter().map(|s| (*s).to_string()).collect(),
                stack: meta.stack.iter().map(|s| (*s).to_string()).collect(),
                icon: meta.icon.to_string(),
                language: meta.default_language.map(str::to_string),
                topics: Vec::new(),
                stars: 0,
                forks: 0,
                watchers: 0,
                open_issues: 0,
                is_fork: false,
                archived: false,
                default_branch: "main".to_string(),
                html_url: format!("https://github.com/{}/{}", self.username, meta.repo_name),
                live_url: meta.live_url.map(str::to_string),
                alt_live_url: meta.alt_live_url.map(str::to_string),
                created_at: None,
                updated_at: None,
                pushed_at: None,
            })
            .collect()
    }

    pub async fn fetch_portfolio(&self) -> PortfolioSnapshot {
        let profile_url = format!("{GITHUB_API_BASE}/users/{}", self.username);
        let repos_url = format!(
            "{GITHUB_API_BASE}/users/{}/repos?sort=updated&per_page=100&type=owner",
            self.username
        );
        let events_url = format!(
            "{GITHUB_API_BASE}/users/{}/events/public?per_page=20",
            self.username
        );

        let (profile_res, repos_res, events_res) = tokio::join!(
            self.get_json::<RawGitHubUser>(&profile_url),
            self.get_json::<Vec<RawGitHubRepo>>(&repos_url),
            self.get_json::<Vec<RawGitHubEvent>>(&events_url),
        );

        let mut errors = Vec::new();

        let repos = match repos_res {
            Ok(raw) => {
                let mut enriched: Vec<RepoItem> = raw.into_iter().map(|r| self.enrich_repo(r)).collect();
                enriched.sort_by(|a, b| b.pushed_at.cmp(&a.pushed_at));
                enriched
            }
            Err(e) => {
                errors.push(e);
                Vec::new()
            }
        };

        let stale = repos.is_empty();
        let effective_repos = if repos.is_empty() {
            self.fallback_repos()
        } else {
            repos
        };

        let profile = match profile_res {
            Ok(u) => GitHubProfile {
                login: u.login,
                name: u.name,
                bio: u.bio,
                avatar_url: u.avatar_url,
                html_url: u.html_url,
                location: u.location,
                blog: u.blog,
                public_repos: u.public_repos,
                followers: u.followers,
                following: u.following,
                updated_at: u.updated_at,
                fallback: None,
            },
            Err(e) => {
                errors.push(e);
                self.fallback_profile(effective_repos.len())
            }
        };

        let activity = match events_res {
            Ok(evs) => self.summarize_events(evs),
            Err(e) => {
                errors.push(e);
                Vec::new()
            }
        };

        let languages = compute_languages(&effective_repos);

        PortfolioSnapshot {
            cv: CV_PROFILE,
            username: self.username.clone(),
            runtime: "rust",
            profile,
            repos: effective_repos,
            languages,
            activity,
            last_synced_at: iso_now(),
            stale,
            last_error: if stale && !errors.is_empty() {
                Some(errors.join("; "))
            } else {
                None
            },
        }
    }

    pub async fn fetch_repo_detail(&self, repo_name: &str) -> Option<RepoDetail> {
        if !is_valid_repo_name(repo_name) {
            return None;
        }
        let repo_url = format!("{GITHUB_API_BASE}/repos/{}/{}", self.username, repo_name);
        let commits_url = format!(
            "{GITHUB_API_BASE}/repos/{}/{}/commits?per_page=6",
            self.username, repo_name
        );
        let readme_url = format!(
            "{GITHUB_API_BASE}/repos/{}/{}/readme",
            self.username, repo_name
        );

        let (repo_res, commits_res, readme_res) = tokio::join!(
            self.get_json::<RawGitHubRepo>(&repo_url),
            self.get_json::<Vec<RawCommitEntry>>(&commits_url),
            self.get_json::<RawReadme>(&readme_url),
        );

        let base_repo = match repo_res {
            Ok(r) => self.enrich_repo(r),
            Err(_) => self
                .fallback_repos()
                .into_iter()
                .find(|r| r.name.eq_ignore_ascii_case(repo_name))?,
        };

        let commits = commits_res
            .unwrap_or_default()
            .into_iter()
            .map(|c| CommitInfo {
                sha: c.sha.chars().take(7).collect(),
                message: c
                    .commit
                    .message
                    .lines()
                    .next()
                    .unwrap_or("Commit")
                    .to_string(),
                author: c
                    .commit
                    .author
                    .as_ref()
                    .and_then(|a| a.name.clone())
                    .unwrap_or_else(|| self.username.clone()),
                date: c.commit.author.and_then(|a| a.date),
                url: c.html_url,
            })
            .collect();

        let readme_excerpt = readme_res
            .ok()
            .and_then(|r| r.content)
            .and_then(|b64| decode_base64_utf8(&b64))
            .map(|text| text.chars().take(2200).collect());

        Some(RepoDetail {
            repo: base_repo,
            commits,
            readme_excerpt,
        })
    }

    async fn get_json<T: for<'de> Deserialize<'de>>(&self, url: &str) -> Result<T, String> {
        let res = self
            .http
            .get(url)
            .send()
            .await
            .map_err(|e| format!("Network error: {e}"))?;

        if !res.status().is_success() {
            return Err(format!("GitHub API HTTP {}", res.status().as_u16()));
        }
        res.json::<T>()
            .await
            .map_err(|e| format!("Invalid GitHub JSON: {e}"))
    }

    fn enrich_repo(&self, repo: RawGitHubRepo) -> RepoItem {
        let meta = find_featured_meta(&repo.name);
        let is_profile_readme = repo.name.eq_ignore_ascii_case(&self.username);

        let title = meta
            .map(|m| m.title.to_string())
            .unwrap_or_else(|| repo.name.replace(['_', '-'], " "));

        let category = meta
            .map(|m| m.category.to_string())
            .unwrap_or_else(|| match &repo.language {
                Some(lang) => format!("{lang} Project"),
                None => "Repository".to_string(),
            });

        let description = meta
            .map(|m| m.tagline.to_string())
            .or_else(|| repo.description.clone())
            .unwrap_or_else(|| "Open-source repository on GitHub.".to_string());

        let summary = meta
            .map(|m| m.summary.to_string())
            .or(repo.description);

        let stack = meta
            .map(|m| m.stack.iter().map(|s| (*s).to_string()).collect())
            .unwrap_or_else(|| repo.language.iter().cloned().collect());

        let disable_homepage = repo.name.eq_ignore_ascii_case("GameHub");
        let live_url = meta
            .and_then(|m| m.live_url.map(str::to_string))
            .or_else(|| {
                if disable_homepage {
                    None
                } else {
                    normalize_url(repo.homepage.as_deref())
                }
            });

        RepoItem {
            id: repo.id,
            name: repo.name,
            full_name: repo.full_name,
            title,
            category,
            accent: meta.map(|m| m.accent).unwrap_or("#818cf8").to_string(),
            featured: meta.is_some() || (!is_profile_readme && live_url.is_some() && !repo.fork),
            is_profile_readme,
            description,
            summary,
            highlights: meta
                .map(|m| m.highlights.iter().map(|s| (*s).to_string()).collect())
                .unwrap_or_default(),
            stack,
            icon: meta.map(|m| m.icon).unwrap_or("folder-git-2").to_string(),
            language: repo.language,
            topics: repo.topics,
            stars: repo.stargazers_count,
            forks: repo.forks_count,
            watchers: repo.watchers_count,
            open_issues: repo.open_issues_count,
            is_fork: repo.fork,
            archived: repo.archived,
            default_branch: repo.default_branch.unwrap_or_else(|| "main".to_string()),
            html_url: repo.html_url,
            live_url,
            alt_live_url: meta.and_then(|m| m.alt_live_url.map(str::to_string)),
            created_at: repo.created_at,
            updated_at: repo.updated_at,
            pushed_at: repo.pushed_at,
        }
    }

    fn summarize_events(&self, events: Vec<RawGitHubEvent>) -> Vec<ActivityEvent> {
        let prefix = format!("{}/", self.username);
        events
            .into_iter()
            .take(15)
            .map(|ev| {
                let full_repo = ev
                    .repo
                    .as_ref()
                    .map(|r| r.name.clone())
                    .unwrap_or_else(|| "repository".to_string());
                let repo_short = full_repo
                    .strip_prefix(&prefix)
                    .unwrap_or(&full_repo)
                    .to_string();

                let summary = match ev.event_type.as_str() {
                    "PushEvent" => {
                        let msg = ev
                            .payload
                            .as_ref()
                            .and_then(|p| p.get("commits"))
                            .and_then(|c| c.as_array())
                            .and_then(|arr| arr.last())
                            .and_then(|c| c.get("message"))
                            .and_then(|m| m.as_str())
                            .and_then(|m| m.lines().next());
                        if let Some(m) = msg {
                            format!("Pushed: {m}")
                        } else {
                            let size = ev
                                .payload
                                .as_ref()
                                .and_then(|p| p.get("size"))
                                .and_then(|s| s.as_u64())
                                .unwrap_or(1);
                            format!("Pushed {size} commit(s)")
                        }
                    }
                    "CreateEvent" => {
                        let ref_type = ev
                            .payload
                            .as_ref()
                            .and_then(|p| p.get("ref_type"))
                            .and_then(|v| v.as_str())
                            .unwrap_or("item");
                        let ref_name = ev
                            .payload
                            .as_ref()
                            .and_then(|p| p.get("ref"))
                            .and_then(|v| v.as_str());
                        match ref_name {
                            Some(r) => format!("Created {ref_type} ({r})"),
                            None => format!("Created {ref_type}"),
                        }
                    }
                    "WatchEvent" => "Starred repository".to_string(),
                    "ForkEvent" => "Forked repository".to_string(),
                    other => other.strip_suffix("Event").unwrap_or(other).to_string(),
                };

                ActivityEvent {
                    id: ev.id,
                    event_type: ev.event_type,
                    repo: repo_short,
                    full_repo,
                    summary,
                    created_at: ev.created_at,
                }
            })
            .collect()
    }
}

pub fn compute_languages(repos: &[RepoItem]) -> Vec<LanguageStat> {
    let mut counts: HashMap<String, usize> = HashMap::new();
    for repo in repos {
        if repo.is_profile_readme {
            continue;
        }
        if let Some(lang) = &repo.language {
            *counts.entry(lang.clone()).or_insert(0) += 1;
        }
    }
    let total = counts.values().sum::<usize>().max(1);
    let mut stats: Vec<LanguageStat> = counts
        .into_iter()
        .map(|(name, count)| LanguageStat {
            name,
            count,
            percentage: ((count as f64 / total as f64) * 100.0).round() as u64,
        })
        .collect();
    stats.sort_by(|a, b| b.count.cmp(&a.count).then_with(|| a.name.cmp(&b.name)));
    stats
}

pub fn validate_contact(req: &ContactRequest) -> Result<ContactResponse, String> {
    let name = req.name.as_deref().unwrap_or("").trim();
    let email = req.email.as_deref().unwrap_or("").trim();
    let subject = req.subject.as_deref().unwrap_or("").trim();
    let message = req.message.as_deref().unwrap_or("").trim();

    let name_len = name.chars().count();
    let email_len = email.chars().count();
    let subject_len = subject.chars().count();
    let msg_len = message.chars().count();

    if name_len < 2 || name_len > 100 {
        return Err("Please provide your name (2 to 100 characters).".to_string());
    }
    if email_len > 160 || !is_valid_email(email) {
        return Err("Please provide a valid email address.".to_string());
    }
    if subject_len > 180 {
        return Err("Subject must be 180 characters or fewer.".to_string());
    }
    if msg_len < 10 || msg_len > 4000 {
        return Err("Please write a message between 10 and 4,000 characters.".to_string());
    }

    let now_ms = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis();

    Ok(ContactResponse {
        ok: true,
        id: format!("msg_{now_ms}"),
        received_at: iso_now(),
        message: "Thank you! Your message has been received by the Rust backend.".to_string(),
    })
}

fn is_valid_email(email: &str) -> bool {
    let Some((local, domain)) = email.split_once('@') else {
        return false;
    };
    !local.is_empty()
        && !local.contains(char::is_whitespace)
        && domain.contains('.')
        && !domain.starts_with('.')
        && !domain.ends_with('.')
        && !domain.contains(char::is_whitespace)
}

pub fn is_valid_repo_name(name: &str) -> bool {
    let len = name.len();
    if len == 0 || len > 100 || name == "." || name == ".." {
        return false;
    }
    name.bytes()
        .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'.'))
}

fn normalize_url(raw: Option<&str>) -> Option<String> {
    let trimmed = raw?.trim();
    if trimmed.is_empty() {
        return None;
    }
    let lower = trimmed.to_ascii_lowercase();
    if lower.starts_with("javascript:") || lower.starts_with("data:") || lower.starts_with("vbscript:") {
        return None;
    }
    if lower.starts_with("http://") || lower.starts_with("https://") {
        Some(trimmed.to_string())
    } else {
        Some(format!("https://{trimmed}"))
    }
}

pub fn iso_now() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    format_unix_iso(secs)
}

fn format_unix_iso(secs: u64) -> String {
    let days = (secs / 86_400) as i64;
    let rem = secs % 86_400;
    let hour = rem / 3600;
    let min = (rem % 3600) / 60;
    let sec = rem % 60;

    // Howard Hinnant's civil-from-days algorithm
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = mp + if mp < 10 { 3 } else { -9 };
    let year = y + if m <= 2 { 1 } else { 0 };

    format!("{year:04}-{m:02}-{d:02}T{hour:02}:{min:02}:{sec:02}Z")
}

fn decode_base64_utf8(input: &str) -> Option<String> {
    let mut bytes = Vec::new();
    let mut buf: u32 = 0;
    let mut bits: u8 = 0;

    for b in input.bytes() {
        if b.is_ascii_whitespace() || b == b'=' {
            continue;
        }
        let val = match b {
            b'A'..=b'Z' => b - b'A',
            b'a'..=b'z' => b - b'a' + 26,
            b'0'..=b'9' => b - b'0' + 52,
            b'+' => 62,
            b'/' => 63,
            _ => return None,
        };
        buf = (buf << 6) | u32::from(val);
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            bytes.push(((buf >> bits) & 0xFF) as u8);
        }
    }
    String::from_utf8(bytes).ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fallback_repos_include_flagship_projects() {
        let client = GitHubClient::new("iiiikimii");
        let repos = client.fallback_repos();
        assert!(repos.iter().any(|r| r.name == "CryptoWeb" && r.live_url.is_some()));
        assert!(repos.iter().any(|r| r.name == "Prediksi_Saham"));
        assert!(repos.iter().any(|r| r.name == "RFIDxIoT"));
    }

    #[test]
    fn compute_languages_aggregates_and_ignores_profile_readme() {
        let client = GitHubClient::new("iiiikimii");
        let mut repos = client.fallback_repos();
        if let Some(first) = repos.first_mut() {
            first.is_profile_readme = true;
        }
        let stats = compute_languages(&repos);
        assert!(!stats.is_empty());
        assert_eq!(stats[0].name, "JavaScript");
    }

    #[test]
    fn validate_contact_checks_fields() {
        let bad = ContactRequest {
            name: Some("A".into()),
            email: Some("invalid".into()),
            subject: None,
            message: Some("hi".into()),
        };
        assert!(validate_contact(&bad).is_err());

        let good = ContactRequest {
            name: Some("Recruiter".into()),
            email: Some("recruiter@example.com".into()),
            subject: Some("Rust Role".into()),
            message: Some("Hello Kimi, great Rust portfolio!".into()),
        };
        let res = validate_contact(&good).unwrap();
        assert!(res.ok);
    }

    #[test]
    fn base64_decodes_readme() {
        let decoded = decode_base64_utf8("IyBL\naW1p\n").unwrap();
        assert_eq!(decoded, "# Kimi");
    }

    #[test]
    fn security_validators_reject_traversal_and_unsafe_urls() {
        assert!(is_valid_repo_name("Prediksi_Saham"));
        assert!(is_valid_repo_name("web-porto"));
        assert!(!is_valid_repo_name("../secret"));
        assert!(!is_valid_repo_name("repo?admin=1"));
        assert!(!is_valid_repo_name(".."));

        assert_eq!(normalize_url(Some("javascript:alert(1)")), None);
        assert_eq!(normalize_url(Some("data:text/html,hi")), None);
        assert_eq!(
            normalize_url(Some("prediksi-saham.vercel.app")),
            Some("https://prediksi-saham.vercel.app".to_string())
        );
    }
}
