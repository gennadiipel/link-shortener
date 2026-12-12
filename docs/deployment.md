# Deploy the demo to AWS

Run the deploy commands in a terminal from the repository root. You need AWS
CLI v2, Bun, Docker with Buildx, and jq. Use a short-lived AWS CLI session.
The read-only identity check should show the account you intend to use.

```sh
aws sts get-caller-identity
```

## 1. Review the resources and costs

The default is an always-on `t4g.micro` in Stockholm (`eu-north-1`).
It runs OpenResty, Bun, Postgres, and Redis. The 12 GiB encrypted gp3 disk
holds the database, cached counters, and container images. Standard CPU
credits cap CPU bursts after credits run out and avoid surplus credit fees.

The estimated fixed list price is **$7.28/month** at 730 hours, before tax,
credits, and usage. S3 charges for stored data and requests, and CloudFront
usage follows pay-as-you-go pricing. The server reaches Systems Manager
through outbound IPv6 and S3 through a gateway endpoint. Neither gateway has
an hourly charge. CloudFront reaches OpenResty through its private VPC
connection. [Stockholm EC2 and EBS rates](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonEC2/current/eu-north-1/index.json) · [VPC pricing](https://aws.amazon.com/vpc/pricing/) · [CloudFront pricing](https://aws.amazon.com/cloudfront/pricing/)

To offer existing resources for reuse, set their IDs before the first deployment.

```sh
export AWS_REGION=eu-north-1
export AWS_SITE_BUCKET=your-private-frontend-bucket
export AWS_DISTRIBUTION_ID=YOUR_CLOUDFRONT_DISTRIBUTION_ID
bash deploy/aws.sh check
```

Leave either variable unset to create that resource. The check validates
ownership, bucket privacy, and CloudFront compatibility. It selects a new
pay-as-you-go distribution if your account blocks subscription lookup, or
if the candidate has an incompatible plan or routing configuration. Existing
distributions and subscriptions remain in place. The stack records the
chosen resources for future releases.

## 2. Run the first deployment

```sh
bash deploy/aws.sh deploy
```

CloudFormation creates the backend instance and its networking. The instance
has no public IPv4 address or SSH listener. Its only application ingress
comes from the CloudFront VPC-origin security group. The first run may take
several minutes while AWS provisions the private connection and CloudFront
propagates the configuration. The terminal prints the CloudFront URL when
both the frontend and API respond.

The script builds ARM64 images and the React app on your machine, then
uploads an image bundle to a private release bucket. Systems Manager starts
the backend on EC2. After migrations and health checks pass, the script
uploads the frontend assets and publishes the HTML shell last. If the
script updates an existing CloudFront distribution, it saves the previous
configuration first. The public app uses one HTTPS hostname for both the
frontend and short links.

## 3. Check or update the demo

```sh
bash deploy/aws.sh status
bash deploy/aws.sh deploy
```

Use the printed URL to create a link, follow its redirect, reload the
dashboard directly, and delete the test link. A normal redeploy keeps the
same URL and data. A failed backend rollout restores the previous
application containers if a healthy release was recorded. Keep migrations
compatible with the previous application revision for this rollback to work.

Find deployment progress in **CloudFormation → link-shortener-demo** and
the host in **EC2 → Instances**. The script prints the Systems Manager
command ID for **Systems Manager → Run Command**. Use **CloudFront →
Distributions** for the public hostname and **Billing → Cost Explorer** to
check usage and charges. If EC2 never comes online in Systems Manager, check
the instance system log for cloud-init and SSM Agent errors. The boot
configuration enables dual-stack Systems Manager endpoints. [Systems Manager IPv6 configuration](https://docs.aws.amazon.com/systems-manager/latest/userguide/patch-manager-server-patching-iPv6-tutorial.html)

## Recovery and costs after the demo

From a root Systems Manager session on EC2, inspect
`/opt/link-shortener/current/release.env` for the deployed images. For a
manual application rollback, use `/opt/link-shortener/previous` and the
runtime environment file. Do this after any active release finishes.

```sh
root=/opt/link-shortener
release=$(readlink "$root/previous")
docker compose -p link-shortener-demo --env-file "$root/runtime.env" \
  --env-file "$release/release.env" -f "$release/compose.yaml" up -d --wait api nginx
curl -fsS http://127.0.0.1/api/hello
ln -sfn "$release" "$root/current"
```

The artifacts bucket keeps logical Postgres backups for 30 days and release
archives and prior frontend shells for 14 days. A database restore requires
restoring the selected dump to a fresh database and checking it before
changing traffic. Restore the previous frontend shell from the artifacts
bucket with the same revalidation headers. Its hashed assets stay in the
frontend bucket.

Stopping the instance pauses compute charges and makes the API and short
links unavailable. The EBS disk and S3 objects keep accruing storage
charges. For permanent cleanup, detach the backend origin and function from
the CloudFront distribution before deleting the stack. The stack retains
its S3 buckets and EC2 root disk so you can recover data. Review and remove
those separately when you are ready to discard them.
