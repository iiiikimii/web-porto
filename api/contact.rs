use axum::http::{Method, StatusCode};
use http_body_util::BodyExt;
use rust_engine::{validate_contact, ContactRequest, ErrorResponse};
use vercel_runtime::{run, service_fn, Error, Request, Response, ResponseBody};

const MAX_BODY_BYTES: usize = 16 * 1024;

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(service_fn(handler)).await
}

async fn handler(req: Request) -> Result<Response<ResponseBody>, Error> {
    if req.method() != Method::POST {
        return json_error(StatusCode::METHOD_NOT_ALLOWED, "Method not allowed");
    }

    if let Some(len) = req
        .headers()
        .get("content-length")
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.parse::<usize>().ok())
    {
        if len > MAX_BODY_BYTES {
            return json_error(StatusCode::PAYLOAD_TOO_LARGE, "Request body too large");
        }
    }

    let bytes = req.into_body().collect().await?.to_bytes();
    if bytes.len() > MAX_BODY_BYTES {
        return json_error(StatusCode::PAYLOAD_TOO_LARGE, "Request body too large");
    }

    let payload: ContactRequest = match serde_json::from_slice(&bytes) {
        Ok(p) => p,
        Err(_) => return json_error(StatusCode::BAD_REQUEST, "Invalid JSON request payload"),
    };

    match validate_contact(&payload) {
        Ok(ok) => {
            let body = serde_json::to_string(&ok)?;
            Ok(Response::builder()
                .status(StatusCode::CREATED)
                .header("content-type", "application/json")
                .header("cache-control", "no-store")
                .body(ResponseBody::from(body))?)
        }
        Err(msg) => json_error(StatusCode::BAD_REQUEST, &msg),
    }
}

fn json_error(status: StatusCode, msg: &str) -> Result<Response<ResponseBody>, Error> {
    let body = serde_json::to_string(&ErrorResponse {
        error: msg.to_string(),
    })?;
    Ok(Response::builder()
        .status(status)
        .header("content-type", "application/json")
        .header("cache-control", "no-store")
        .body(ResponseBody::from(body))?)
}
