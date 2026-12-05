use axum::http::StatusCode;
use rust_engine::GitHubClient;
use vercel_runtime::{run, service_fn, Error, Request, Response, ResponseBody};

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(service_fn(handler)).await
}

async fn handler(_req: Request) -> Result<Response<ResponseBody>, Error> {
    let client = GitHubClient::from_env();
    let snapshot = client.fetch_portfolio().await;
    let body = serde_json::to_string(&snapshot)?;

    Ok(Response::builder()
        .status(StatusCode::OK)
        .header("content-type", "application/json")
        .header("cache-control", "s-maxage=30, stale-while-revalidate=60")
        .body(ResponseBody::from(body))?)
}
