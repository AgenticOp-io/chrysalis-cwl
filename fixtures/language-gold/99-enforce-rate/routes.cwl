# RFC-0050 — declared rate.limit key, window, burst
module enforce_rate;

@route GET "/search"
handler search {
  effects: rate.limit rpm 60;
  return { ok: true };
}

@route POST "/login"
handler login {
  effects: rate.limit rpm 10 burst 3 key session;
  return { ok: true };
}

@route POST "/hook"
handler hook {
  effects: rate.limit rpm 120 key header x-api-key;
  return { ok: true };
}
