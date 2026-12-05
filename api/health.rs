use axum::http::StatusCode;
use rust_engine::cv_data::DEFAULT_USERNAME;
use rust_engine::github::iso_now;
use rust_engine::HealthResponse;
use vercel_runtime::{run, service_fn, Error, Request, Response, ResponseBody};

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(service_fn(handler)).await
}

async fn handler(_req: Request) -> Result<Response<ResponseBody>, Error> {
    let username = std::env::var("GITHUB_USERNAME")
        .ok()
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| DEFAULT_USERNAME.to_string());

    let body = serde_json::to_string(&HealthResponse {
        status: "ok",
        runtime: "rust-vercel-serverless",
        username,
        sse_clients: 0,
        last_synced_at: Some(iso_now()),
        repo_count: 0,
        stale: false,
    })?;

    Ok(Response::builder()
        .status(StatusCode::OK)
        .header("content-type", "application/json")
        .body(ResponseBody::from(body))?)
}
