use axum::http::StatusCode;
use rust_engine::{ErrorResponse, GitHubClient};
use vercel_runtime::{run, service_fn, Error, Request, Response, ResponseBody};

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(service_fn(handler)).await
}

async fn handler(req: Request) -> Result<Response<ResponseBody>, Error> {
    let name = extract_repo_name(&req);
    let Some(repo_name) = name else {
        let err = serde_json::to_string(&ErrorResponse {
            error: "Missing repository name".to_string(),
        })?;
        return Ok(Response::builder()
            .status(StatusCode::BAD_REQUEST)
            .header("content-type", "application/json")
            .body(ResponseBody::from(err))?);
    };

    let client = GitHubClient::from_env();
    match client.fetch_repo_detail(&repo_name).await {
        Some(detail) => {
            let body = serde_json::to_string(&detail)?;
            Ok(Response::builder()
                .status(StatusCode::OK)
                .header("content-type", "application/json")
                .header("cache-control", "s-maxage=60, stale-while-revalidate=120")
                .body(ResponseBody::from(body))?)
        }
        None => {
            let err = serde_json::to_string(&ErrorResponse {
                error: "Repository not found".to_string(),
            })?;
            Ok(Response::builder()
                .status(StatusCode::NOT_FOUND)
                .header("content-type", "application/json")
                .body(ResponseBody::from(err))?)
        }
    }
}

fn extract_repo_name(req: &Request) -> Option<String> {
    if let Some(query) = req.uri().query() {
        for pair in query.split('&') {
            if let Some((k, v)) = pair.split_once('=') {
                if k == "name" && !v.trim().is_empty() {
                    return Some(v.trim().to_string());
                }
            }
        }
    }
    let path = req.uri().path().trim_end_matches('/');
    let last = path.rsplit('/').next()?;
    if last.is_empty() || last == "repo" || last == "repos" {
        None
    } else {
        Some(last.to_string())
    }
}
