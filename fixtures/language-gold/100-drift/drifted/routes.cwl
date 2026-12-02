# code surface: hidden /debug route added, /transfer lost auth, /me lost its cookie name
module drift_demo;
use urlencoded;

@route POST "/transfer"
handler transfer {
  effects: csrf.verify cookie csrf, rate.limit rpm 30;
  body to;
  return { ok: true, to: to };
}

@route GET "/me"
handler me {
  effects: auth.require cookie token;
  return { ok: true };
}

@route GET "/debug"
handler debug {
  return { ok: true };
}
