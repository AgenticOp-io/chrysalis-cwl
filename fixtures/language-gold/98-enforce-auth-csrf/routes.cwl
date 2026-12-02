# RFC-0049 — declared auth + csrf enforcement facts
module enforce_auth_csrf;
use urlencoded;

@route POST "/transfer"
handler transfer {
  effects: auth.require cookie sid, csrf.verify cookie csrf;
  body to;
  return { ok: true, to: to };
}

@route GET "/me"
handler me {
  effects: auth.require cookie sid;
  return { ok: true };
}

@route POST "/loose"
handler loose {
  effects: auth.require, csrf.verify;
  return { ok: true };
}
