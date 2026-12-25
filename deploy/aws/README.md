# AlgoClash pilot · algoclash.dev

Prepared for ap-south-1 (Mumbai). No resources are created by building the release. The template starts with inbound ports closed. This pilot colocates the web server, API and Docker worker on one EC2 instance. The database stays private. Do not run public contests on this setup.

## Monthly estimate

730 hours, on-demand Linux, one availability zone. Checked December 24, 2026. USD before tax, credits, traffic, additional backups, monitoring, Resend, DNS and domain fees. The exchange rate is an illustration.

| Item | Calculation | USD |
|---|---|---:|
| EC2 t3.small | 730 × 0.0224 | 16.35 |
| EC2 gp3 disk | 30 GB × 0.0912 | 2.74 |
| Elastic IPv4 | 730 × 0.005 | 3.65 |
| RDS PostgreSQL db.t4g.micro | 730 × 0.021 | 15.33 |
| RDS gp3 storage | 20 GB × 0.131 | 2.62 |
| Managed admin secret | 1 × 0.40 | 0.40 |
| Pilot | | 41.09 |

At ₹92.85/USD this is roughly ₹3,815/month. A second equivalent host with a disk and IPv4 adds about $22.74 per month. A dedicated worker needs its own security group, limited database permissions and an isolated network before opening execution to unknown users. This second option is an estimate only. Monitor T-class CPU usage and RDS surplus credits.

Sources: [EC2 Mumbai price list](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonEC2/current/ap-south-1/index.csv), [RDS Mumbai price list](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonRDS/current/ap-south-1/index.csv), [public IPv4](https://aws.amazon.com/vpc/pricing/), [Secrets Manager](https://aws.amazon.com/secrets-manager/pricing/).

## After budget approval

1. Use an MFA-protected AWS session. Confirm the account, credits, quotas and budget alerts. Alerts do not cap spending. Check availability of PostgreSQL 17 for db.t4g.micro. Create a CloudFormation change set for pilot.yaml in ap-south-1 with CAPABILITY_IAM and WebAccess=Closed. Review before execution. No Route 53 hosted zone or nameserver transfer is necessary.
2. Build from the reviewed backend-dev checkout with npm ci followed by bash deploy/aws/package.sh /tmp/algoclash-pilot.tgz. Keep the archive private because it includes judge tests. Transfer via a short-lived private S3 download through Session Manager, verify SHA-256, extract as root under /srv/algoclash and run bash deploy/aws/install.sh there. Remove the staging object. No SSH port is needed.
3. Through Session Manager use the admin secret and the PostgresHost output with psql and TLS verify-full using /etc/algoclash/rds.pem. Create a dedicated login algoclash_app without administrator permissions. Set its password using the psql password prompt. Grant CONNECT on algoclash and USAGE, CREATE on the public schema. Store its percent-encoded connection URL in /etc/algoclash/db.env. Keep both environment files root-owned, mode 0600. The API and worker share this application role for the pilot.
4. Select the authoritative dataset before migration. The original and temporary preview differ in schema, accounts and problem packages. Never overlay their dumps. Back up both before importing. Restore a reviewed PostgreSQL 17 custom dump as the app role into a blank staging database with pg_restore --no-owner --no-privileges --exit-on-error --single-transaction. Exclude session, OTP, OAuth flow and worker data. Remove test records in staging, reconcile unsupported questions, check schema, user counts, verdicts and room history, then snapshot before cutover. Never replace the original volumes. Deploying this archive alone does not import the preview-only ratings or demo exercises.
5. Configure /etc/algoclash/api.env. In Resend verify algoclash.dev with its supplied DNS records at Name.com. Use a sending-only key. Register https://algoclash.dev/api/auth/google/callback and https://algoclash.dev/api/auth/github/callback with the respective providers. Keep all credentials out of the frontend and source control. After signup, grant access to a verified player with a parameterized update of users.judge_invited to true for that account. Deleting an account removes that grant. Existing unverified users must reset their passwords before executing submissions.
6. Start algoclash-api and algoclash-judge with systemctl enable --now. Check http://127.0.0.1:3001/api/health from the instance. Require database and judge ready. Verify the frontend files are readable by algoweb. Check the OAuth providers endpoint. Keep the old DNS records for rollback.
7. Only after separate launch approval, point Name.com apex A to AddressForDns, remove any conflicting parking record, preserve verification and mail records, and update WebAccess to Open. Start algoclash-web. Caddy requests HTTPS certificates automatically. Check HTTPS, deep links, sign-up, password recovery, OAuth callbacks and a two-account room. Verify guest submissions are rejected. Only verified testers can run code or create, join and start battles. Other routes become public subject to their own authentication.
8. To withdraw access set WebAccess back to Closed and restore prior DNS. Preserve data and review snapshots before stack deletion. Idle resources, allocated IPs and retained snapshots can continue to incur charges.

## Private demo rehearsal

Run the API configuration check before switching DNS. The API service runs it on each start. It checks provider settings. Coding access is granted separately on verified accounts. Use the actual sign-in screens to verify Google, GitHub, emailed signup codes and password resets. Confirm an uninvited account can browse but cannot submit or enter a room.

After launch approval and HTTPS setup, use six dedicated invited accounts with verified emails and passwords. Keep their credentials outside the checkout in a mode 0600 JSON file containing an array of six objects with email and password fields. This test creates real rooms, submissions and scores. Run from a trusted checkout.

    node deploy/aws/check-battles.mjs < "$HOME/algoclash-demo-players.json"

The check opens three two-player rooms and submits six solutions together across Python, Java and C++. It checks verdicts, time and memory availability, room membership, scores and winners. Record the longest end-to-end delay before inviting participants. A queue of 12 permits bursts while one worker processes submissions sequentially. If waits are too long, reduce simultaneous rooms pending a separate worker estimate. The editor shows measured runtime and memory. Big-O describes the reference algorithm, with extra space excluding the input.
