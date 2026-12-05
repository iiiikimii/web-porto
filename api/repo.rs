use axum::http::{Method, StatusCode};
use rust_engine::{is_valid_repo_name, ErrorResponse, GitHubClient};
use vercel_runtime::{run, service_fn, Error, Request, Response, ResponseBody};

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(service_fn(handler)).await
}

async fn handler(req: Request) -> Result<Response<ResponseBody>, Error> {
    if req.method() != Method::GET {
        return json_error(StatusCode::METHOD_NOT_ALLOWED, "Method not allowed");
    }

    let Some(repo_name) = extract_repo_name(&req) else {
        return json_error(StatusCode::BAD_REQUEST, "Missing repository name");
    };

    if !is_valid_repo_name(&repo_name) {
        return json_error(StatusCode::BAD_REQUEST, "Invalid repository name");
    }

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
        None => json_error(StatusCode::NOT_FOUND, "Repository not found"),
    }
}

fn json_error(status: StatusCode, msg: &str) -> Result<Response<ResponseBody>, Error> {
    let body = serde_json::to_string(&ErrorResponse {
        error: msg.to_string(),
    })?;
    Ok(Response::builder()
        .status(status)
        .header("content-type", "application/json")
        .body(ResponseBody::from(body))?)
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
