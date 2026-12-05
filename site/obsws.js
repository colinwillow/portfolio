// obs-websocket v5, just enough of it, shared by the overlay (/obs) and its remote (/obs/control).
// Hello -> Identify (challenge/salt auth) -> Identified, then Events, and Requests for the remote.
// The password only ever arrives from the URL typed into OBS / the browser; nothing here stores it.
export const SUB = { General: 1, All: 4095, InputVolumeMeters: 1 << 16 };
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const sha = async str => b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)));

export class OBS {
  constructor() { this.h = {}; this.ws = null; this.n = 0; this.wait = new Map(); }
  on(ev, fn) { (this.h[ev] ||= []).push(fn); }
  emit(ev, d) { (this.h[ev] || []).forEach(f => f(d)); }
  connect(url, password, subs = SUB.All) {
    return new Promise((res, rej) => {
      const ws = this.ws = new WebSocket(url, 'obswebsocket.json'); let ok = false;
      ws.onerror = () => { if (!ok) rej(new Error('could not open ' + url + ' -- is OBS running, with Tools > WebSocket Server Settings > Enable?')); };
      ws.onclose = e => {
        if (!ok) rej(Object.assign(new Error(e.code === 4009 ? 'authentication failed -- check the password' : (e.reason || 'closed during handshake (' + e.code + ')')), { code: e.code }));
        else this.emit('ConnectionClosed', { code: e.code, message: e.reason });
        for (const [, w] of this.wait) w.rej(new Error('closed')); this.wait.clear();
      };
      ws.onmessage = async m => {
        const { op, d } = JSON.parse(m.data);
        if (op === 0) {                                            // Hello
          const id = { rpcVersion: 1, eventSubscriptions: subs };
          if (d.authentication) {
            if (!password) { rej(new Error('OBS wants a password: add &obspw= to the URL')); ws.close(); return; }
            id.authentication = await sha(await sha(password + d.authentication.salt) + d.authentication.challenge);
          }
          ws.send(JSON.stringify({ op: 1, d: id }));
        } else if (op === 2) { ok = true; res(d); }                 // Identified
        else if (op === 5) this.emit(d.eventType, d.eventData || {});   // Event
        else if (op === 7) {                                       // RequestResponse
          const w = this.wait.get(d.requestId); if (!w) return; this.wait.delete(d.requestId);
          d.requestStatus?.result ? w.res(d.responseData || {}) : w.rej(new Error(d.requestStatus?.comment || 'request failed'));
        }
      };
    });
  }
  call(requestType, requestData) {
    const requestId = 'r' + (++this.n);
    return new Promise((res, rej) => {
      if (this.ws?.readyState !== 1) return rej(new Error('not connected'));
      this.wait.set(requestId, { res, rej });
      this.ws.send(JSON.stringify({ op: 6, d: { requestType, requestId, requestData } }));
    });
  }
  // fire-and-forget broadcast to every client (the overlay listens for CustomEvent)
  send(eventData) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ op: 6, d: { requestType: 'BroadcastCustomEvent', requestId: 'b' + (++this.n), requestData: { eventData } } })); }
}
