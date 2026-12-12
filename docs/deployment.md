# AWS deployment

Run from the repository root with AWS CLI v2, Bun, Docker Buildx, and jq.
Sign in with the AWS CLI and check the account with `aws sts get-caller-identity`.

## Deploy and update

```sh
bash deploy/aws.sh check
bash deploy/aws.sh deploy
bash deploy/aws.sh status
```

The first deployment provisions a private EC2 instance and CloudFront VPC
origin. The defaults are `t4g.micro` in Stockholm (`eu-north-1`) and a 12 GiB
encrypted gp3 disk. The script deploys the containers through Systems Manager,
then publishes the React assets and HTML shell to S3 after the backend passes
its health checks.

To request reuse on the first deploy, set `AWS_SITE_BUCKET` to an existing
private bucket and `AWS_DISTRIBUTION_ID` to an existing distribution. Run
`check` to review the selected resources. The script also accepts
`AWS_PROFILE`, `AWS_REGION`, and `AWS_STACK_NAME`.

Use `deploy` again to release an update. Use the printed CloudFront URL to
create a link, follow its redirect, reload the dashboard, and delete the test
link. If deployment stalls, check the CloudFormation stack events and the
Systems Manager command output.

## Rollback and recovery

A failed backend health check restores the previous healthy containers when
available. Keep migrations compatible with the previous app release.

To roll back manually, wait for the active release to finish and run these
commands in a root Systems Manager session on EC2.

```sh
root=/opt/link-shortener
release=$(readlink "$root/previous")
docker compose -p link-shortener-demo --env-file "$root/runtime.env" \
  --env-file "$release/release.env" -f "$release/compose.yaml" up -d --wait api nginx
curl -fsS http://127.0.0.1/api/hello
ln -sfn "$release" "$root/current"
```

The private artifacts bucket keeps database backups for 30 days and release
archives and prior frontend shells for 14 days. Restore a database dump into a
fresh database and verify it before switching traffic. To roll back the
frontend, restore the previous HTML shell with the same cache headers. Its
hashed assets remain in the frontend bucket.

Stopping the instance pauses compute charges and takes the API and short links
offline. Storage charges continue. For permanent cleanup, detach the backend
origin and function from CloudFront before deleting the stack. The stack
retains its S3 buckets and EC2 root disk for recovery.
