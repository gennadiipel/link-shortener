def behavior($origin; $policy; $methods): {
  TargetOriginId: $origin,
  ViewerProtocolPolicy: "redirect-to-https",
  AllowedMethods: {
    Items: $methods,
    Quantity: ($methods | length),
    CachedMethods: {Items: ["GET", "HEAD"], Quantity: 2}
  },
  Compress: true,
  CachePolicyId: $policy,
  ResponseHeadersPolicyId: "67f7725c-6f97-4210-82d7-5512b31e9d03"
};

def uncached: "4135ea2d-6df8-44a3-9df3-4b5a84be39ad";

def backend($path; $methods):
  behavior("link-shortener-api"; uncached; $methods) +
  {PathPattern: $path, OriginRequestPolicyId: "b689b0a8-53d0-40ab-baf2-68738e2966ac"};

def existing_origin($config; $id):
  ([$config.Origins.Items[]? | select(.Id == $id)][0] // {});

def merge_behavior($old; $wanted):
  ($old + $wanted)
  | if (($old.AllowedMethods.Items // []) | sort) == ($wanted.AllowedMethods.Items | sort)
      and (($old.AllowedMethods.CachedMethods.Items // []) | sort) == ($wanted.AllowedMethods.CachedMethods.Items | sort)
    then .AllowedMethods = $old.AllowedMethods
    else .
    end;

def existing_behavior($config; $wanted):
  ([($config.CacheBehaviors.Items // [])[] |
    select(.PathPattern == $wanted.PathPattern and .TargetOriginId == $wanted.TargetOriginId)][0] // {}) as $old
  | merge_behavior($old; $wanted);

["GET", "HEAD"] as $read
| ["GET", "HEAD", "OPTIONS", "PUT", "PATCH", "POST", "DELETE"] as $api_methods
| . as $current
| .Enabled = true
| .DefaultRootObject = ""
| .Origins = (([.Origins.Items[]? |
    select(.Id != "link-shortener-api" and .Id != "link-shortener-site")] + [
    (existing_origin($current; "link-shortener-site") +
    {Id: "link-shortener-site", DomainName: $s3_domain, OriginPath: "/site",
     S3OriginConfig: (existing_origin($current; "link-shortener-site").S3OriginConfig + {OriginAccessIdentity: ""}),
     OriginAccessControlId: $oac}),
    (existing_origin($current; "link-shortener-api") +
    {Id: "link-shortener-api", DomainName: $private_dns,
     VpcOriginConfig: (existing_origin($current; "link-shortener-api").VpcOriginConfig +
       {VpcOriginId: $vpc_origin, OriginKeepaliveTimeout: 10, OriginReadTimeout: 15})})
  ]) | {Items: ., Quantity: length})
| .DefaultCacheBehavior = (
    (if $current.DefaultCacheBehavior.TargetOriginId == "link-shortener-site" then $current.DefaultCacheBehavior else {} end) as $old
    | merge_behavior($old; behavior("link-shortener-site"; uncached; $read)) +
    {FunctionAssociations: {Quantity: 1, Items: [{EventType: "viewer-request", FunctionARN: $shell}]}}
  )
| .CacheBehaviors = (
    ([
      backend("api"; $api_methods),
      backend("api/*"; $api_methods),
      (behavior("link-shortener-site"; "658327ea-f89d-4fab-a63d-7e88639e58f6"; $read) + {PathPattern: "assets/*"}),
      backend("???????"; $read)
    ] | map(existing_behavior($current; .)))
    + [(.CacheBehaviors.Items // [])[] |
      (.PathPattern | sub("^/"; "")) as $p | select(["api", "api/*", "assets/*", "???????"] | index($p) | not)]
    | {Items: ., Quantity: length})
| [403, 404, 500, 502, 503, 504] as $errors
| .CustomErrorResponses = (
    ([$errors[] as $code |
      ([($current.CustomErrorResponses.Items // [])[] |
        select(.ErrorCode == $code and (.ResponsePagePath // "") == "" and (.ResponseCode // "") == "")][0] //
        {ErrorCode: $code}) + {ErrorCachingMinTTL: 0}] +
      [(.CustomErrorResponses.Items // [])[] |
        .ErrorCode as $code | select($errors | index($code) | not)])
    | {Items: ., Quantity: length})
