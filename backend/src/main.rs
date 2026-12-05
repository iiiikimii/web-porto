use std::convert::Infallible;
use std::net::SocketAddr;
use std::path::PathBuf;
use std::sync::Arc;
use std::time::Duration;

use axum::extract::{Path, State};
use axum::http::{HeaderValue, Method, StatusCode};
use axum::response::sse::{Event, KeepAlive, Sse};
use axum::response::{IntoResponse, Json};
use axum::routing::{get, post};
use axum::Router;
use futures_util::stream::Stream;
use rust_engine::{
    validate_contact, ContactRequest, ErrorResponse, GitHubClient, HealthResponse,
    PortfolioSnapshot,
};
use tokio::sync::{broadcast, RwLock};
use tokio_stream::wrappers::BroadcastStream;
use tokio_stream::StreamExt;
use tower_http::cors::{Any, CorsLayer};
use tower_http::services::{ServeDir, ServeFile};

#[derive(Clone)]
struct AppState {
    github: GitHubClient,
    cache: Arc<RwLock<Option<PortfolioSnapshot>>>,
    tx: broadcast::Sender<String>,
    messages_file: PathBuf,
}

#[tokio::main]
async fn main() {
    load_dotenv();

    let port: u16 = std::env::var("PORT")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(5000);

    let github = GitHubClient::from_env();
    let sync_ms: u64 = std::env::var("SYNC_INTERVAL_MS")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or_else(|| if github.has_token() { 30_000 } else { 120_000 });

    let (tx, _) = broadcast::channel::<String>(32);
    let state = AppState {
        github,
        cache: Arc::new(RwLock::new(None)),
        tx,
        messages_file: PathBuf::from("backend/data/messages.json"),
    };

    // Background polling loop for real-time SSE updates
    let bg_state = state.clone();
    tokio::spawn(async move {
        loop {
            let snap = bg_state.github.fetch_portfolio().await;
            let changed = {
                let mut guard = bg_state.cache.write().await;
                let prev_sig = guard.as_ref().map(snapshot_signature);
                let next_sig = snapshot_signature(&snap);
                let is_changed = prev_sig.is_some() && prev_sig.as_deref() != Some(&next_sig);
                *guard = Some(snap.clone());
                is_changed
            };
            if changed {
                if let Ok(json) = serde_json::to_string(&snap) {
                    let _ = bg_state.tx.send(json);
                }
            }
            tokio::time::sleep(Duration::from_millis(sync_ms)).await;
        }
    });

    let app = build_router(state.clone());
    let addr = SocketAddr::from(([0, 0, 0, 0], port));

    match tokio::net::TcpListener::bind(addr).await {
        Ok(listener) => {
            println!(
                "Rust portfolio backend running on http://localhost:{port} (GitHub: @{})",
                state.github.username
            );
            if let Err(err) = axum::serve(listener, app).await {
                eprintln!("[backend] Server error: {err}");
                std::process::exit(1);
            }
        }
        Err(err) => {
            eprintln!(
                "[backend] Unable to bind port {port}: {err}. Stop the existing process or set PORT in .env."
            );
            std::process::exit(1);
        }
    }
}

fn build_router(state: AppState) -> Router {
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods([Method::GET, Method::POST, Method::OPTIONS])
        .allow_headers([
            axum::http::header::CONTENT_TYPE,
            HeaderValue::from_static("x-requested-with").into(),
        ]);

    let api = Router::new()
        .route("/health", get(health_handler))
        .route("/portfolio", get(portfolio_handler))
        .route("/github/repos/{name}", get(repo_detail_handler))
        .route("/github/sync", post(sync_handler))
        .route("/stream", get(sse_handler))
        .route("/contact", post(contact_handler))
        .fallback(api_not_found);

    let mut router = Router::new().nest("/api", api).with_state(state).layer(cors);

    let dist_dir = PathBuf::from("frontend/dist");
    let index_file = dist_dir.join("index.html");
    if index_file.exists() {
        let serve = ServeDir::new(&dist_dir).not_found_service(ServeFile::new(index_file));
        router = router.fallback_service(serve);
    }

    router
}

async fn health_handler(State(state): State<AppState>) -> Json<HealthResponse> {
    let guard = state.cache.read().await;
    Json(HealthResponse {
        status: "ok",
        runtime: "rust-axum",
        username: state.github.username.clone(),
        sse_clients: state.tx.receiver_count(),
        last_synced_at: guard.as_ref().map(|s| s.last_synced_at.clone()),
        repo_count: guard.as_ref().map(|s| s.repos.len()).unwrap_or(0),
        stale: guard.as_ref().map(|s| s.stale).unwrap_or(false),
    })
}

async fn portfolio_handler(State(state): State<AppState>) -> Json<PortfolioSnapshot> {
    if let Some(cached) = state.cache.read().await.clone() {
        return Json(cached);
    }
    let snap = state.github.fetch_portfolio().await;
    *state.cache.write().await = Some(snap.clone());
    Json(snap)
}

async fn repo_detail_handler(
    State(state): State<AppState>,
    Path(name): Path<String>,
) -> impl IntoResponse {
    match state.github.fetch_repo_detail(&name).await {
        Some(detail) => (StatusCode::OK, Json(serde_json::to_value(detail).unwrap())).into_response(),
        None => (
            StatusCode::NOT_FOUND,
            Json(ErrorResponse {
                error: "Repository not found".to_string(),
            }),
        )
            .into_response(),
    }
}

async fn sync_handler(State(state): State<AppState>) -> Json<PortfolioSnapshot> {
    let snap = state.github.fetch_portfolio().await;
    *state.cache.write().await = Some(snap.clone());
    if let Ok(json) = serde_json::to_string(&snap) {
        let _ = state.tx.send(json);
    }
    Json(snap)
}

async fn sse_handler(
    State(state): State<AppState>,
) -> Sse<impl Stream<Item = Result<Event, Infallible>>> {
    let rx = state.tx.subscribe();
    let initial = serde_json::json!({
        "username": state.github.username,
        "runtime": "rust-axum"
    })
    .to_string();

    let hello = tokio_stream::once(Ok(Event::default().event("connected").data(initial)));
    let updates = BroadcastStream::new(rx).filter_map(|msg| match msg {
        Ok(data) => Some(Ok(Event::default().event("github:update").data(data))),
        Err(_) => None,
    });

    Sse::new(hello.chain(updates)).keep_alive(KeepAlive::new().interval(Duration::from_secs(25)))
}

async fn contact_handler(
    State(state): State<AppState>,
    Json(payload): Json<ContactRequest>,
) -> impl IntoResponse {
    match validate_contact(&payload) {
        Ok(resp) => {
            if let Some(parent) = state.messages_file.parent() {
                let _ = tokio::fs::create_dir_all(parent).await;
            }
            let entry = serde_json::json!({
                "id": resp.id,
                "name": payload.name,
                "email": payload.email,
                "subject": payload.subject,
                "message": payload.message,
                "receivedAt": resp.received_at,
            });
            let mut list: Vec<serde_json::Value> = tokio::fs::read_to_string(&state.messages_file)
                .await
                .ok()
                .and_then(|s| serde_json::from_str(&s).ok())
                .unwrap_or_default();
            list.insert(0, entry);
            list.truncate(100);
            if let Ok(serialized) = serde_json::to_string_pretty(&list) {
                let _ = tokio::fs::write(&state.messages_file, serialized).await;
            }
            (StatusCode::CREATED, Json(serde_json::to_value(resp).unwrap())).into_response()
        }
        Err(msg) => (
            StatusCode::BAD_REQUEST,
            Json(ErrorResponse { error: msg }),
        )
            .into_response(),
    }
}

async fn api_not_found() -> (StatusCode, Json<ErrorResponse>) {
    (
        StatusCode::NOT_FOUND,
        Json(ErrorResponse {
            error: "API endpoint not found".to_string(),
        }),
    )
}

fn snapshot_signature(s: &PortfolioSnapshot) -> String {
    let first_repo = s
        .repos
        .first()
        .map(|r| format!("{}:{:?}:{}", r.name, r.pushed_at, r.stars))
        .unwrap_or_default();
    let first_ev = s.activity.first().map(|a| a.id.as_str()).unwrap_or("");
    format!("{}|{}|{}", s.repos.len(), first_repo, first_ev)
}

fn load_dotenv() {
    let Ok(content) = std::fs::read_to_string(".env") else {
        return;
    };
    for line in content.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') {
            continue;
        }
        if let Some((k, v)) = trimmed.split_once('=') {
            let key = k.trim();
            let val = v.trim().trim_matches('"').trim_matches('\'');
            if std::env::var_os(key).is_none() {
                // SAFETY: called once at startup before spawning any worker threads
                unsafe { std::env::set_var(key, val) };
            }
        }
    }
}
