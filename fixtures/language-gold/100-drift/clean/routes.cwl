# RFC-0051 — declared surface the code is checked against
module drift_demo;
use urlencoded;

@route POST "/transfer"
handler transfer {
  effects: auth.require cookie sid, csrf.verify cookie csrf, rate.limit rpm 30;
  body to;
  return { ok: true, to: to };
}

@route GET "/me"
handler me {
  effects: auth.require cookie sid;
  return { ok: true };
}
