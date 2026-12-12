#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
region=${AWS_REGION:-eu-north-1}
stack=${AWS_STACK_NAME:-link-shortener-demo}
export AWS_PAGER= AWS_DEFAULT_OUTPUT=json

usage() {
  cat <<'HELP'
Usage: bash deploy/aws.sh check|deploy|status

Optional: AWS_PROFILE, AWS_REGION (eu-north-1), AWS_STACK_NAME (link-shortener-demo).
Set AWS_SITE_BUCKET and AWS_DISTRIBUTION_ID to request reuse on the first deploy.

check   show what will be reused or created
deploy  provision or update AWS, publish the app, and verify the HTTPS URL
status  show EC2, the selected distribution, and app health
HELP
}

case ${1:-} in
  -h|--help) usage; exit 0 ;;
  check|deploy|status) action=$1 ;;
  *) usage >&2; exit 2 ;;
esac
for tool in aws jq curl; do command -v "$tool" >/dev/null; done
if [[ ! $region =~ ^[a-z]{2}-[a-z]+-[0-9]+$ || ! $stack =~ ^[a-zA-Z][a-zA-Z0-9-]{0,40}$ ]]; then
  echo 'Invalid AWS_REGION or AWS_STACK_NAME.' >&2
  exit 2
fi

work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
aws_region() { aws --region "$region" "$@"; }
account=$(aws_region sts get-caller-identity --query Account --output text)
if ! stack_info=$(aws_region cloudformation describe-stacks --stack-name "$stack" 2>"$work/stack-error"); then
  if ! grep -Fq 'does not exist' "$work/stack-error"; then
    cat "$work/stack-error" >&2
    exit 1
  fi
  stack_info='{"Stacks":[]}'
fi
output() { jq -r --arg key "$1" '.Stacks[0].Outputs[]? | select(.OutputKey == $key) | .OutputValue' <<< "$stack_info"; }
parameter() { jq -r --arg key "$1" '.Stacks[0].Parameters[]? | select(.ParameterKey == $key) | .ParameterValue' <<< "$stack_info"; }

instance=$(output BackendInstanceId)
distribution=$(output SiteDistributionId)
if [[ $action == status ]]; then
  if [[ -z $instance || -z $distribution ]]; then
    echo "$stack has no completed deployment yet." >&2
    exit 1
  fi
  aws_region ec2 describe-instances --instance-ids "$instance" \
    --query 'Reservations[0].Instances[0].{Instance:InstanceId,Type:InstanceType,Status:State.Name,PublicIPv4:PublicIpAddress}' --output table
  domain=$(aws_region cloudfront get-distribution --id "$distribution" --query Distribution.DomainName --output text)
  printf 'CloudFront: https://%s\n' "$domain"
  curl -fsS --max-time 10 "https://$domain/api/hello"
  exit
fi
if [[ $(jq -r '.Stacks[0].StackStatus // ""' <<< "$stack_info") == ROLLBACK_COMPLETE ]]; then
  echo "$stack rolled back during creation. Review the failed stack before retrying." >&2
  exit 1
fi

# Once the stack records a resource, environment overrides cannot silently replace it.
existing_site=$(parameter ExistingSiteBucket)
site=$(output SiteBucket)
if [[ -z $site ]]; then
  existing_site=${AWS_SITE_BUCKET:-}
  if [[ -n $existing_site ]]; then
    if [[ ! $existing_site =~ ^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$ ]]; then
      echo 'Invalid AWS_SITE_BUCKET.' >&2
      exit 2
    fi
    if ! location=$(aws_region s3api get-bucket-location --bucket "$existing_site" \
        --expected-bucket-owner "$account" --query LocationConstraint --output text); then
      location=unknown
    fi
    [[ $location != None ]] || location=us-east-1
    if [[ $location != "$region" ]] ||
       ! aws_region s3api get-public-access-block --bucket "$existing_site" --expected-bucket-owner "$account" |
          jq -e '.PublicAccessBlockConfiguration | length == 4 and all(.[]; . == true)' >/dev/null; then
      printf 'The requested bucket is unavailable as a private bucket in %s. A new bucket will be used.\n' "$region"
      existing_site=
    fi
  fi
  site=$existing_site
fi

if [[ -z $distribution && -n ${AWS_DISTRIBUTION_ID:-} && -n $site ]]; then
  candidate=$AWS_DISTRIBUTION_ID
  if [[ ! $candidate =~ ^[A-Z0-9]+$ ]]; then
    echo 'Invalid AWS_DISTRIBUTION_ID.' >&2
    exit 2
  fi
  # When pricing eligibility cannot be verified, leave this distribution alone.
  if aws --region us-east-1 pricing-plan-manager list-subscriptions > "$work/plans.json" 2>"$work/plans-error" &&
     jq -e --arg arn "arn:aws:cloudfront::$account:distribution/$candidate" '
       (.nextToken // "") == "" and
       all(.subscriptionSummaries[]? | select((.resourceArns // []) | index($arn));
         .planTier == "BUSINESS" or .planTier == "PREMIUM")' "$work/plans.json" >/dev/null &&
     aws_region cloudfront get-distribution-config --id "$candidate" > "$work/candidate.json" &&
     jq -e --arg site "$site" --arg stack "$stack" '
       .DistributionConfig as $c
       | any($c.Origins.Items[]; .Id == $c.DefaultCacheBehavior.TargetOriginId and
             (.DomainName | startswith($site + ".s3.")))
         and (($c.DefaultCacheBehavior.LambdaFunctionAssociations.Quantity // 0) == 0)
         and all(($c.DefaultCacheBehavior.FunctionAssociations.Items // [])[];
             .FunctionARN | endswith("/" + $stack + "-shell"))
         and all(($c.CacheBehaviors.Items // [])[];
             (.PathPattern | sub("^/"; "")) as $p |
             if ["api","api/*","???????"] | index($p) then .TargetOriginId == "link-shortener-api"
             elif $p == "assets/*" then .TargetOriginId == $c.DefaultCacheBehavior.TargetOriginId
             else true end)' "$work/candidate.json" >/dev/null; then
    distribution=$candidate
  else
    printf 'Leaving CloudFront distribution %s in place. A new pay-as-you-go distribution will be used.\n' "$candidate"
  fi
fi

printf 'AWS account %s • %s • t4g.micro\n' "$account" "$region"
printf 'EC2: %s\nFrontend bucket: %s\nCloudFront: %s\n' \
  "${instance:-create}" "${site:-create}" "${distribution:-create}"
for tool in bun docker git openssl shasum; do command -v "$tool" >/dev/null; done
docker info --format '{{.ServerVersion}}' >/dev/null
docker buildx version >/dev/null
[[ $action == deploy ]] || exit 0

ami=$(parameter AmiId)
az=$(parameter AvailabilityZone)
if [[ -z $ami ]]; then
  ami=$(aws_region ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-arm64 \
    --query Parameter.Value --output text)
  az=$(aws_region ec2 describe-instance-type-offerings --location-type availability-zone \
    --filters Name=instance-type,Values=t4g.micro --query 'sort(InstanceTypeOfferings[].Location)[0]' --output text)
fi
apply_stack() {
  aws_region cloudformation deploy --stack-name "$stack" --template-file deploy/stack.yaml \
    --capabilities CAPABILITY_IAM --no-fail-on-empty-changeset --parameter-overrides \
    "AmiId=$ami" "AvailabilityZone=$az" "ExistingSiteBucket=$existing_site" "$@"
  stack_info=$(aws_region cloudformation describe-stacks --stack-name "$stack")
}

aws_region cloudformation validate-template --template-body file://deploy/stack.yaml >/dev/null
apply_stack "DistributionId=$distribution"
instance=$(output BackendInstanceId)
site=$(output SiteBucket)
artifacts=$(output ArtifactsBucket)
vpc=$(output VpcId)
private_dns=$(output BackendPrivateDns)
if [[ ! $instance =~ ^i-[0-9a-f]+$ || ! $artifacts =~ ^[a-z0-9][a-z0-9.-]+$ || ! $private_dns =~ ^[a-z0-9.-]+$ ]]; then
  echo 'The stack did not return valid release resources.' >&2
  exit 1
fi

cf_group=$(aws_region ec2 describe-security-groups --filters \
  "Name=vpc-id,Values=$vpc" 'Name=group-name,Values=CloudFront-VPCOrigins-Service-SG' \
  --query 'SecurityGroups[0].GroupId' --output text)
if [[ ! $cf_group =~ ^sg-[0-9a-f]+$ ]]; then
  echo 'CloudFront has not created its managed security group. Rerun after the VPC origin is deployed.' >&2
  exit 1
fi

render_distribution() {
  jq -S --arg vpc_origin "$(output VpcOriginId)" --arg shell "$(output ShellFunctionArn)" \
    --arg oac "$(output SiteAccessId)" --arg s3_domain "$site.s3.$region.amazonaws.com" \
    --arg private_dns "$private_dns" -f deploy/distribution.jq
}
if [[ -z $distribution ]]; then
  # A stable caller reference lets a retry discover a partially completed creation.
  caller="$stack-$region-$account"
  distribution=$(aws_region cloudfront list-distributions --output json |
    jq -r --arg marker "$caller" '.DistributionList.Items[]? | select(.Comment == $marker) | .Id')
  if [[ -z $distribution ]]; then
    jq -n --arg caller "$caller" '{
      CallerReference: $caller,
      Comment: $caller,
      IsIPV6Enabled: true,
      PriceClass: "PriceClass_100",
      ViewerCertificate: {CloudFrontDefaultCertificate: true}
    }' |
      render_distribution > "$work/new-distribution.json"
    distribution=$(aws_region cloudfront create-distribution --distribution-config "file://$work/new-distribution.json" \
      --query Distribution.Id --output text)
  fi
fi
apply_stack "DistributionId=$distribution" "CloudFrontSecurityGroup=$cf_group"
domain=$(aws_region cloudfront get-distribution --id "$distribution" --query Distribution.DomainName --output text)
if [[ ! $domain =~ ^[a-z0-9]+\.cloudfront\.net$ ]]; then
  echo 'The distribution does not have a usable CloudFront hostname.' >&2
  exit 1
fi
url="https://$domain"

policy="$work/site-policy.json"
if aws_region s3api get-bucket-policy --bucket "$site" --expected-bucket-owner "$account" --query Policy \
    --output text > "$policy" 2>"$work/policy-error"; then
  jq -e '.Statement' "$policy" >/dev/null
elif grep -Fq NoSuchBucketPolicy "$work/policy-error"; then
  jq -n '{Version:"2012-10-17",Statement:[]}' > "$policy"
else
  cat "$work/policy-error" >&2
  exit 1
fi
jq --arg resource "arn:aws:s3:::$site/site/*" --arg source "arn:aws:cloudfront::$account:distribution/$distribution" '
  .Statement |= ([if type == "array" then .[] else . end | select(.Sid != "LinkShortenerSiteRead")] + [{
    Sid: "LinkShortenerSiteRead",
    Effect: "Allow",
    Principal: {Service: "cloudfront.amazonaws.com"},
    Action: "s3:GetObject",
    Resource: $resource,
    Condition: {StringEquals: {"AWS:SourceArn": $source}}
  }])' "$policy" > "$work/site-policy-next.json"
aws_region s3api put-bucket-policy --bucket "$site" --expected-bucket-owner "$account" \
  --policy "file://$work/site-policy-next.json"

sha=$(git rev-parse --short=12 HEAD)
if [[ -n $(git status --porcelain) ]]; then
  sha="$sha-local"
fi
release_id="$sha-$(date -u +%Y%m%dT%H%M%SZ)-$(openssl rand -hex 4)"
api_image="link-shortener-api:$release_id"
nginx_image="link-shortener-nginx:$release_id"
platform=linux/arm64
printf 'Building revision %s for %s.\n' "$release_id" "$url"
bun install --frozen-lockfile
VITE_API_URL="$url/api" bun run --cwd apps/client build
dist=apps/client/dist/client
test -s "$dist/_shell.html"
docker buildx build --platform "$platform" --target production --load -t "$api_image" .
docker buildx build --platform "$platform" --load -t "$nginx_image" ./nginx
docker pull --platform "$platform" postgres:16-alpine
docker pull --platform "$platform" redis:7-alpine

mkdir "$work/files"
cp deploy/{compose.yaml,ec2-release.sh} "$work/files/"
cat > "$work/files/release.env" <<MANIFEST
API_IMAGE=$api_image
NGINX_IMAGE=$nginx_image
PUBLIC_URL=$url
MANIFEST
curl -fsSL --retry 3 https://github.com/docker/compose/releases/download/v2.40.3/docker-compose-linux-aarch64 \
  -o "$work/files/docker-compose"
printf 'd26373b19e89160546d15407516cc59f453030d9bc5b43ba7faf16f7b4980137  %s\n' "$work/files/docker-compose" |
  shasum -a 256 -c -
docker image save --platform "$platform" "$api_image" "$nginx_image" postgres:16-alpine redis:7-alpine |
  gzip -1 > "$work/files/images.tar.gz"
tar -cf "$work/release.tar" -C "$work/files" .
checksum=$(shasum -a 256 "$work/release.tar" | cut -d ' ' -f1)
bundle="s3://$artifacts/releases/$release_id.tar"
aws_region s3 cp --only-show-errors "$work/release.tar" "$bundle"

# Only validated IDs, names, and a checksum are interpolated into the remote shell.
params=$(jq -n --arg url "$bundle" --arg region "$region" --arg bucket "$artifacts" \
  --arg release "$release_id" --arg checksum "$checksum" '{
    executionTimeout: ["900"],
    commands: [
      "set -eu",
      "umask 077",
      "stage=$(mktemp -d /opt/link-shortener-stage.XXXXXX)",
      "trap '\''rm -rf -- \"$stage\"'\'' EXIT",
      "cd \"$stage\"",
      "aws --region \($region) s3 cp --only-show-errors \($url) release.tar",
      "printf \"%s  release.tar\\n\" \($checksum) | sha256sum -c -",
      "tar -xf release.tar",
      "rm release.tar",
      "bash ec2-release.sh \($region) \($bucket) \($release)"
    ]
  }')
printf 'Waiting for EC2 Systems Manager over IPv6.\n'
for _ in {1..30}; do
  online=$(aws_region ssm describe-instance-information --filters "Key=InstanceIds,Values=$instance" \
    --query 'InstanceInformationList[0].PingStatus' --output text)
  [[ $online != Online ]] || break
  sleep 10
done
if [[ $online != Online ]]; then
  printf 'EC2 instance %s did not come online in Systems Manager. Check its boot output.\n' "$instance" >&2
  exit 1
fi
command_id=$(aws_region ssm send-command --instance-ids "$instance" --document-name AWS-RunShellScript \
  --comment "Deploy $release_id" --parameters "$params" --query Command.CommandId --output text)
printf 'Deploying through Systems Manager command %s.\n' "$command_id"
deadline=$((SECONDS + 950))
status=
while (( SECONDS < deadline )); do
  if ! result=$(aws_region ssm get-command-invocation --command-id "$command_id" \
    --instance-id "$instance" 2>"$work/ssm-error"); then
    if grep -Fq InvocationDoesNotExist "$work/ssm-error"; then
      sleep 5
      continue
    fi
    cat "$work/ssm-error" >&2
    exit 1
  fi
  status=$(jq -er .Status <<< "$result")
  case $status in Pending|InProgress|Delayed) sleep 5; continue ;; esac
  jq -r '.StandardOutputContent, .StandardErrorContent' <<< "$result"
  break
done
if [[ $status != Success ]]; then
  printf 'Release failed or timed out (%s). Check SSM command %s.\n' "$status" "$command_id" >&2
  exit 1
fi

aws_region s3 sync --only-show-errors --exclude _shell.html --exclude 'assets/*' \
  --cache-control 'no-cache' "$dist/" "s3://$site/site/"
aws_region s3 sync --only-show-errors --cache-control 'public,max-age=31536000,immutable' \
  "$dist/assets/" "s3://$site/site/assets/"
if aws_region s3api head-object --bucket "$site" --key site/_shell.html > /dev/null 2>"$work/head-error"; then
  aws_region s3 cp --only-show-errors "s3://$site/site/_shell.html" "s3://$artifacts/releases/$release_id-previous-shell.html"
elif ! grep -Eq '404|Not Found' "$work/head-error"; then
  cat "$work/head-error" >&2
  exit 1
fi
aws_region s3 cp --only-show-errors --content-type 'text/html; charset=utf-8' \
  --cache-control 'no-cache,no-store,must-revalidate' "$dist/_shell.html" "s3://$site/site/_shell.html"

aws_region cloudfront get-distribution-config --id "$distribution" > "$work/current-distribution.json"
jq -S .DistributionConfig "$work/current-distribution.json" > "$work/previous.json"
render_distribution < "$work/previous.json" > "$work/distribution.json"
if ! cmp -s "$work/previous.json" "$work/distribution.json"; then
  aws_region s3 cp --only-show-errors "$work/previous.json" "s3://$artifacts/releases/$release_id-previous-cloudfront.json"
  aws_region cloudfront update-distribution --id "$distribution" \
    --if-match "$(jq -er .ETag "$work/current-distribution.json")" \
    --distribution-config "file://$work/distribution.json" --query Distribution.Status --output text
fi
aws_region cloudfront wait distribution-deployed --id "$distribution"
curl -fsS --retry 5 --retry-connrefused --max-time 15 "$url/api/hello" >/dev/null
curl -fsS --retry 5 --retry-connrefused --max-time 15 "$url/" >/dev/null
printf 'Released %s at %s\n' "$release_id" "$url"
