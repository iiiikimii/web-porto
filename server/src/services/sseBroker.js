/**
 * Server-Sent Events (SSE) broker for real-time portfolio updates.
 * Manages connected browser clients, heartbeats, and typed event broadcasts.
 */
export class SseBroker {
  constructor({ heartbeatMs = 25000 } = {}) {
    this.clients = new Set();
    this.heartbeatMs = heartbeatMs;
    this.heartbeatTimer = null;
  }

  start() {
    if (this.heartbeatTimer) return;
    this.heartbeatTimer = setInterval(() => {
      this.broadcast('heartbeat', { timestamp: new Date().toISOString(), clients: this.clients.size });
    }, this.heartbeatMs);
    this.heartbeatTimer.unref?.();
  }

  stop() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    for (const res of this.clients) {
      try {
        res.end();
      } catch {
        // Ignore already-closed streams
      }
    }
    this.clients.clear();
  }

  /**
   * Registers an Express response object as an SSE stream.
   */
  subscribe(req, res, initialPayload = {}) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    this.clients.add(res);
    this.sendEvent(res, 'connected', {
      ...initialPayload,
      connectedAt: new Date().toISOString(),
      clients: this.clients.size,
    });

    req.on('close', () => {
      this.clients.delete(res);
    });
  }

  sendEvent(res, event, data) {
    try {
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    } catch {
      this.clients.delete(res);
    }
  }

  broadcast(event, data) {
    for (const res of this.clients) {
      this.sendEvent(res, event, data);
    }
  }

  getClientCount() {
    return this.clients.size;
  }
}
