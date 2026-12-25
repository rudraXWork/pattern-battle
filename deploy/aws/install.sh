#!/usr/bin/env bash
# Run on the pilot host after extracting the release into /srv/algoclash.
set -euo pipefail
cd /srv/algoclash
test "$EUID" = 0
dnf install -y nodejs22 nodejs22-npm docker postgresql17
/usr/bin/node -e 'if (+process.versions.node.split(".")[0] < 22) process.exit(1)'
for user in algoclash algojudge algoweb; do
  id "$user" >/dev/null 2>&1 || useradd --system --no-create-home --shell /sbin/nologin "$user"
done
install -d -m 755 /etc/algoclash
curl --fail --silent --show-error https://truststore.pki.rds.amazonaws.com/ap-south-1/ap-south-1-bundle.pem -o /etc/algoclash/rds.pem
chmod 644 /etc/algoclash/rds.pem
for name in api db; do
  if [ ! -f "/etc/algoclash/$name.env" ]; then
    install -m 600 "deploy/aws/$name.env.example" "/etc/algoclash/$name.env"
  fi
done
npm ci --omit=dev --workspace backend --workspace judge --ignore-scripts --no-audit --no-fund
systemctl enable --now docker
docker build -t pattern-battle-runner:local judge/sandbox
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
curl -fsSL https://github.com/caddyserver/caddy/releases/download/v2.11.9/caddy_2.11.9_linux_amd64.tar.gz -o "$tmp/caddy.tgz"
echo "5b8cb7faf8726a2028ad96a66e54e6e81e8f361bc6175e5d22bbd997cc5177fb  $tmp/caddy.tgz" | sha256sum -c -
tar -xzf "$tmp/caddy.tgz" -C "$tmp" caddy
install -m 755 "$tmp/caddy" /usr/local/bin/caddy
/usr/local/bin/caddy validate --config deploy/aws/Caddyfile --adapter caddyfile
install -m 644 deploy/aws/algoclash-*.service /etc/systemd/system/
systemctl daemon-reload
echo 'Configure the RDS application role and /etc/algoclash/*.env before starting services.'
