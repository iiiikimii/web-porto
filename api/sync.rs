use axum::http::{Method, StatusCode};
use rust_engine::{ErrorResponse, GitHubClient};
use vercel_runtime::{run, service_fn, Error, Request, Response, ResponseBody};

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(service_fn(handler)).await
}

async fn handler(req: Request) -> Result<Response<ResponseBody>, Error> {
    if req.method() != Method::POST {
        let err = serde_json::to_string(&ErrorResponse {
            error: "Method not allowed".to_string(),
        })?;
        return Ok(Response::builder()
            .status(StatusCode::METHOD_NOT_ALLOWED)
            .header("content-type", "application/json")
            .body(ResponseBody::from(err))?);
    }

    let client = GitHubClient::from_env();
    let snapshot = client.fetch_portfolio().await;
    let body = serde_json::to_string(&snapshot)?;

    Ok(Response::builder()
        .status(StatusCode::OK)
        .header("content-type", "application/json")
        .header("cache-control", "no-store")
        .body(ResponseBody::from(body))?)
}
