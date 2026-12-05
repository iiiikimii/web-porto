use axum::http::StatusCode;
use http_body_util::BodyExt;
use rust_engine::{validate_contact, ContactRequest, ErrorResponse};
use vercel_runtime::{run, service_fn, Error, Request, Response, ResponseBody};

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(service_fn(handler)).await
}

async fn handler(req: Request) -> Result<Response<ResponseBody>, Error> {
    let bytes = req.into_body().collect().await?.to_bytes();
    let payload: ContactRequest = match serde_json::from_slice(&bytes) {
        Ok(p) => p,
        Err(_) => {
            let err = serde_json::to_string(&ErrorResponse {
                error: "Invalid JSON request payload".to_string(),
            })?;
            return Ok(Response::builder()
                .status(StatusCode::BAD_REQUEST)
                .header("content-type", "application/json")
                .body(ResponseBody::from(err))?);
        }
    };

    match validate_contact(&payload) {
        Ok(ok) => {
            let body = serde_json::to_string(&ok)?;
            Ok(Response::builder()
                .status(StatusCode::CREATED)
                .header("content-type", "application/json")
                .body(ResponseBody::from(body))?)
        }
        Err(msg) => {
            let err = serde_json::to_string(&ErrorResponse { error: msg })?;
            Ok(Response::builder()
                .status(StatusCode::BAD_REQUEST)
                .header("content-type", "application/json")
                .body(ResponseBody::from(err))?)
        }
    }
}
