# CWL MCP dialect gold (RFC-0048)
module mcp_dialect;

mcp server "orders" {
  tool lookup_order(order_id: string(max=20) required) -> json;
  tool refund(order_id: string(max=20) required, amount: int(max=500)) -> json;
}

mcp server "billing" at "/mcp/billing" {
  tool invoice(id: string(max=20) required) -> json;
}

@route POST "/chat"
handler chat {
  effects: none;
  body message: string(max=2000) required;
  ai model "support-bot" untrusted(message) tools(lookup_order, refund max=1) noleak(card_number);
  return { ok: true };
}
