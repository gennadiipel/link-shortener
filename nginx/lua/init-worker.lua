local redis = require "resty.redis"
local counters = ngx.shared.link_counters
local dirty = ngx.shared.link_counter_dirty
local pipeline_size = 128
-- A deletion or purge may run after the redirect and before this flush.
local add_pending = [[
  if redis.call("EXISTS", KEYS[1]) == 0 then return 0 end
  return redis.call("INCRBY", KEYS[1], ARGV[1])
]]

local function clear_if_empty(code)
  if (counters:get(code) or 0) > 0 then return end
  dirty:delete(code)
  -- A redirect can land between the check and removing the dirty marker.
  if (counters:get(code) or 0) > 0 then dirty:set(code, true) end
end

local function flush()
  local codes = dirty:get_keys(2048)
  if #codes == 0 then return end
  local client = redis:new()
  client:set_timeouts(10, 10, 10)
  local connected, err = client:connect("redis", 6379)
  if not connected then
    ngx.log(ngx.WARN, "Redis counter connection failed: ", err)
    return
  end

  for first = 1, #codes, pipeline_size do
    local pending = {}
    for index = first, math.min(first + pipeline_size - 1, #codes) do
      local code = codes[index]
      local count = counters:get(code) or 0
      if count > 0 then
        if #pending == 0 then client:init_pipeline(pipeline_size) end
        pending[#pending + 1] = {code = code, count = count}
        client:eval(add_pending, 1, "opens:" .. code, count)
      else
        clear_if_empty(code)
      end
    end

    local replies, commit_error
    if #pending > 0 then replies, commit_error = client:commit_pipeline() end
    for index, snapshot in ipairs(pending) do
      if replies and type(replies[index]) == "table" then
        ngx.log(ngx.WARN, "Redis rejected counter for ", snapshot.code, ": ", replies[index][2])
      else
        -- A lost reply can follow an applied INCRBY. Retire this snapshot
        -- even then; opens received while awaiting Redis remain pending.
        counters:incr(snapshot.code, -snapshot.count)
        clear_if_empty(snapshot.code)
      end
    end
    if #pending > 0 and not replies then
      ngx.log(ngx.WARN, "Unknown Redis counter batch outcome: ", commit_error)
      client:close()
      return
    end
  end
  client:set_keepalive(60000, 1024)
end

local function tick(premature)
  if premature then return end
  flush()
  local ok, err = ngx.timer.at(1, tick)
  if not ok and not ngx.worker.exiting() then ngx.log(ngx.ERR, err) end
end

if ngx.worker.id() == 0 then
  local ok, err = ngx.timer.at(1, tick)
  if not ok then ngx.log(ngx.ERR, err) end
end
