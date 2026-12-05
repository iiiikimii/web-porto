use rust_engine::{validate_contact, ContactRequest, ErrorResponse};
use vercel_runtime::{run, service_fn, Body, Error, Request, Response, StatusCode};

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(service_fn(handler)).await
}

async fn handler(req: Request) -> Result<Response<Body>, Error> {
    let bytes = req.body().as_ref();
    let payload: ContactRequest = match serde_json::from_slice(bytes) {
        Ok(p) => p,
        Err(_) => {
            let err = serde_json::to_string(&ErrorResponse {
                error: "Invalid JSON request payload".to_string(),
            })?;
            return Ok(Response::builder()
                .status(StatusCode::BAD_REQUEST)
                .header("content-type", "application/json")
                .body(Body::Text(err))?);
        }
    };

    match validate_contact(&payload) {
        Ok(ok) => {
            let body = serde_json::to_string(&ok)?;
            Ok(Response::builder()
                .status(StatusCode::CREATED)
                .header("content-type", "application/json")
                .body(Body::Text(body))?)
        }
        Err(msg) => {
            let err = serde_json::to_string(&ErrorResponse { error: msg })?;
            Ok(Response::builder()
                .status(StatusCode::BAD_REQUEST)
                .header("content-type", "application/json")
                .body(Body::Text(err))?)
        }
    }
}
