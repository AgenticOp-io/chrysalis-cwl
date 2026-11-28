# CWL ai-effect gold (RFC-0047)
module ai_effect;

@route POST "/chat"
handler chat {
  effects: none;
  body message: string(max=2000) required;
  ai model "support-bot" untrusted(message) tools(lookup_order, refund max=1) noleak(card_number, api_key);
  return { ok: true };
}
