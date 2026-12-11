local redis = require "resty.redis"

local function fallback(code)
  return ngx.exec("/_internal/resolve-link?code=" .. ngx.escape_uri(code))
end

local method = ngx.req.get_method()
if method ~= "GET" and method ~= "HEAD" then
  ngx.header.Allow = "GET, HEAD"
  return ngx.exit(405)
end

local code = ngx.var.short_code
local targets = ngx.shared.link_targets
local counters = ngx.shared.link_counters
local dirty_codes = ngx.shared.link_counter_dirty

local target_url = targets:get(code)

if not target_url then
  local client = redis:new()
  client:set_timeouts(10, 10, 10)

  local connected, connect_error = client:connect("redis", 6379)
  if not connected then
    ngx.log(ngx.WARN, "Redis connection failed: ", connect_error)
    return fallback(code)
  end

  -- Read both keys in one round trip. A lost reply can safely fall back to Bun.
  local result, resolve_error = client:mget("url:" .. code, "opens:" .. code)
  if resolve_error then
    client:close()
    ngx.log(ngx.WARN, "Redis cache lookup failed: ", resolve_error)
    return fallback(code)
  end

  client:set_keepalive(60000, 1024)
  if result[1] == ngx.null or result[2] == ngx.null then
    return fallback(code)
  end

  target_url = result[1]
  local ok, target_error = targets:set(code, target_url, 60)
  if not ok then
    ngx.log(ngx.WARN, "Unable to populate in-process target cache for code ", code, ": ", target_error)
  end
end

local _, counter_error = counters:incr(code, 1, 0)
if counter_error then
  ngx.log(ngx.WARN, "In-process counter increment failed for code ", code, ": ", counter_error)
else
  local ok, dirty_error = dirty_codes:set(code, true)
  if not ok then
    ngx.log(ngx.WARN, "Unable to mark counter dirty for code ", code, ": ", dirty_error)
  end
end

ngx.header["Cache-Control"] = "no-store"
return ngx.redirect(target_url, 302)
