# CWL ai-effect edge cases (RFC-0047)
module ai_effect_edges;

@route POST "/empty"
handler empty {
  effects: none;
  body message: string(max=2000) required;
  ai model "m1" untrusted() tools() noleak();
  return { ok: true };
}

@route POST "/plain"
handler plain {
  effects: none;
  body message: string(max=2000) required;
  query ref: string(max=20);
  ai model "m2" untrusted(message, ref) noleak(message);
  return { ok: true };
}
