# CWL value-shape gold (RFC-0046)
module value_shapes;

@route GET "/search"
handler search {
  effects: none;
  query q: string(max=80, pattern="^[\w ]+$");
  query page: int(min=1, max=500) = 1;
  query sort: enum("asc", "desc");
  return { q: q, page: page, sort: sort };
}

@route POST "/signup"
handler signup {
  effects: none;
  body email: string(max=254) required;
  query ref: string(max=20);
  return { ok: true };
}
