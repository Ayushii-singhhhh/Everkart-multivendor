# Safe Production Deployment Guide — Dynamic WhatsApp / Open Graph Previews (`clientvendor.starchainlabs.in`)

This guide adds dynamic Open Graph metadata for social crawlers (`WhatsApp`, `facebookexternalhit`, `Twitterbot`, `LinkedInBot`, `TelegramBot`) on `/customer/product/<id>` **only**, while keeping normal browser visitors served identically from static Nginx `dist/index.html`.

> **Important Auto-Deploy Pipeline Notice:**
> This repository contains **no** `.github/workflows`, CI/CD YAML, or webhook deploy scripts. From this repository alone, **we cannot see how your auto-deploy pipeline builds or swaps `dist/` on push** (for example, whether a webhook/runner runs `npm run build` into the same `dist/` path or rsyncs from a temp directory, and whether Nginx points to `<repo>/dist` or a separate webroot).
> Before running manual `dist` steps below:
> - Inspect your server's auto-deploy hook/script so manual build steps do not conflict with it.
> - If pushing to `main` already auto-deploys `dist/` cleanly to the Nginx webroot, let the auto-deploy build `dist/` and **only** ensure the auto-deploy hook runs `pm2 reload vendora-og` (or `pm2 restart vendora-og`) after updating `dist/`, so `og-server.mjs` always matches the latest build.

---

## Required Server Access
1. SSH access to the Ubuntu host serving `https://clientvendor.starchainlabs.in`.
2. `sudo` privileges for Nginx configuration changes (`nginx -t`, `systemctl reload nginx`).
3. Node.js 18+ and PM2 (`pm2 -v`, or install `pm2`).

---

## Step 0: Enable Strict Shell Guards & Inspect Server Paths
Always run commands inside a strict bash session (`set -euo pipefail`) so any empty variable or failed check aborts immediately:

```bash
set -euo pipefail

# Locate the Nginx vhost symlink/file for clientvendor.starchainlabs.in
grep -rn "clientvendor.starchainlabs.in" /etc/nginx/sites-enabled/ /etc/nginx/conf.d/

# Check Node.js, PM2, and ensure port 4173 is currently free
node -v
pm2 list
ss -tulpn | grep ':4173' && { echo "ERROR: port 4173 already in use"; exit 1; } || echo "Port 4173 is free"
```

Set and verify your exact server variables (replace placeholders with paths observed above):
```bash
set -euo pipefail

export TS="$(date +%Y%m%d-%H%M%S)"
export FRONTEND_ROOT="/path/to/multiVendor-Ecommerce-Frontend"
export VHOST_LINK="/etc/nginx/sites-enabled/YOUR_VENDORA_VHOST_FILE"

: "${TS:?TS is empty}"
: "${FRONTEND_ROOT:?FRONTEND_ROOT is empty}"
: "${VHOST_LINK:?VHOST_LINK is empty}"

# Resolve symlink to the real Nginx vhost file
export VHOST_FILE="$(readlink -f "$VHOST_LINK")"
: "${VHOST_FILE:?VHOST_FILE could not be resolved}"

[ -d "$FRONTEND_ROOT" ] || { echo "ERROR: FRONTEND_ROOT missing: $FRONTEND_ROOT" >&2; exit 1; }
[ -f "$VHOST_FILE" ] || { echo "ERROR: VHOST_FILE missing: $VHOST_FILE" >&2; exit 1; }

echo "Using TS=$TS"
echo "Resolved VHOST_FILE=$VHOST_FILE"
```

---

## Step 1: Back Up Only the Vendora Nginx Vhost File & Current `dist`
Back up only the resolved Vendora vhost file (no full `/etc/nginx` copy/delete) and verify every backup exists before continuing:

```bash
set -euo pipefail
: "${TS:?TS is empty}"
: "${FRONTEND_ROOT:?FRONTEND_ROOT is empty}"
: "${VHOST_FILE:?VHOST_FILE is empty}"

export VHOST_BACKUP="${VHOST_FILE}.backup-${TS}"
export DIST_LIVE="${FRONTEND_ROOT}/dist"
export DIST_BACKUP="${FRONTEND_ROOT}/dist.backup-${TS}"

[ -f "$VHOST_FILE" ] || { echo "ERROR: Missing vhost file $VHOST_FILE" >&2; exit 1; }
sudo cp -a "$VHOST_FILE" "$VHOST_BACKUP"
[ -f "$VHOST_BACKUP" ] || { echo "ERROR: Vhost backup not created: $VHOST_BACKUP" >&2; exit 1; }

# Only needed if deploying dist manually instead of auto-deploy:
[ -d "$DIST_LIVE" ] || { echo "ERROR: Missing live dist directory: $DIST_LIVE" >&2; exit 1; }
```

---

## Step 2: Build Into a Separate Directory, Verify, Then Swap With `mv`
Skip the build/swap if your push auto-deploy already updated `dist` cleanly (in that case simply pull/verify `server/og-server.mjs` + `src/utils/productMetadata.js` match the pushed commit). Otherwise, build into a staging folder first and swap atomically with `mv` (keeping `dist.backup-$TS`):

```bash
set -euo pipefail
: "${TS:?TS is empty}"
: "${FRONTEND_ROOT:?FRONTEND_ROOT is empty}"
: "${DIST_LIVE:?DIST_LIVE is empty}"
: "${DIST_BACKUP:?DIST_BACKUP is empty}"

export BUILD_NEXT="${FRONTEND_ROOT}/dist.next-${TS}"

cd "$FRONTEND_ROOT"
npm ci
npx vite build --outDir "$BUILD_NEXT"

# Verify staged build before touching live dist/
[ -f "${BUILD_NEXT}/index.html" ] || { echo "ERROR: Missing ${BUILD_NEXT}/index.html" >&2; exit 1; }
[ -d "${BUILD_NEXT}/assets" ] || { echo "ERROR: Missing ${BUILD_NEXT}/assets" >&2; exit 1; }
[ ! -e "$DIST_BACKUP" ] || { echo "ERROR: Backup path already exists: $DIST_BACKUP" >&2; exit 1; }

# Swap live dist safely using mv (never rm -rf)
mv "$DIST_LIVE" "$DIST_BACKUP"
mv "$BUILD_NEXT" "$DIST_LIVE"

[ -d "$DIST_BACKUP" ] || { echo "ERROR: DIST_BACKUP missing after swap!" >&2; exit 1; }
[ -f "${DIST_LIVE}/index.html" ] || { echo "ERROR: Swapped live dist missing index.html!" >&2; exit 1; }
```

---

## Step 3: Start PM2 OG Server (`127.0.0.1:4173` Only)
```bash
set -euo pipefail
: "${FRONTEND_ROOT:?FRONTEND_ROOT is empty}"
: "${DIST_LIVE:?DIST_LIVE is empty}"
[ -f "${DIST_LIVE}/index.html" ] || { echo "ERROR: dist/index.html missing" >&2; exit 1; }

cd "$FRONTEND_ROOT"
HOST=127.0.0.1 PORT=4173 pm2 start server/og-server.mjs --name vendora-og --cwd "$FRONTEND_ROOT"
pm2 save

sleep 2
curl -fsS "http://127.0.0.1:4173/__og_health"
curl -fsS -A "WhatsApp/2.23.20.0" "http://127.0.0.1:4173/customer/product/6b0a8b9894e94a98a08d2df6" | grep -E "<title>|og:|twitter:|canonical"
ss -tlpn | grep '127.0.0.1:4173'
```

---

## Step 4: Configure Nginx Crawler-Only Reverse Proxy & Test Before Reload
1. Add the crawler User-Agent map file:
```bash
set -euo pipefail

export CRAWLER_MAP_FILE="/etc/nginx/conf.d/vendora-crawler-map.conf"
: "${CRAWLER_MAP_FILE:?CRAWLER_MAP_FILE is empty}"

sudo tee "$CRAWLER_MAP_FILE" > /dev/null <<'EOF'
map $http_user_agent $vendora_social_crawler {
    default 0;
    ~*(WhatsApp|facebookexternalhit|Twitterbot|LinkedInBot|TelegramBot) 1;
}
EOF
```

2. Edit `"$VHOST_FILE"` inside the `https` (`listen 443 ssl`) `server { ... }` block for `clientvendor.starchainlabs.in`, placing these blocks **before** `location /`:
```nginx
    location ~ ^/customer/product/[^/]+/?$ {
        error_page 418 = @vendora_og_proxy;
        if ($vendora_social_crawler = 1) {
            return 418;
        }
        try_files $uri /index.html;
    }

    location @vendora_og_proxy {
        proxy_pass http://127.0.0.1:4173;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_connect_timeout 2s;
        proxy_read_timeout 5s;
        proxy_intercept_errors on;
        error_page 500 502 503 504 =200 /index.html;
    }
```

3. Validate syntax (`nginx -t`) before reloading (`systemctl reload nginx`):
```bash
set -euo pipefail
sudo nginx -t
sudo systemctl reload nginx
```
*(If `nginx -t` fails, do NOT reload — run the Nginx rollback steps below immediately.)*

---

## Step 5: Live Verification
```bash
# Classic product with WhatsApp crawler UA
curl -i -s -A "WhatsApp/2.23.20.0" "https://clientvendor.starchainlabs.in/customer/product/6b0a8b9894e94a98a08d2df6" | head -n 40

# Luxury product with WhatsApp crawler UA
curl -i -s -A "WhatsApp/2.23.20.0" "https://clientvendor.starchainlabs.in/customer/product/6b0a8c4e94e94a98a08d2df8?luxury=true" | head -n 40

# Normal browser on product route (must still serve Nginx static index.html)
curl -i -s -A "Mozilla/5.0" "https://clientvendor.starchainlabs.in/customer/product/6b0a8b9894e94a98a08d2df6" | head -n 25

# Verify Cloudinary og:image URL returns 200
curl -I -s "https://res.cloudinary.com/lwqwefpy/image/upload/f_jpg,q_auto,w_600,h_600,c_pad,b_white/v1795853208/products/fbx1tzqjdc6bzlgi5hsk.jpg"
```

---

## Safe Rollback Commands (Never Uses `rm -rf`)
Every command validates that all variables and backups exist before modifying anything:

```bash
set -euo pipefail

: "${TS:?TS is required (use exact timestamp from Step 0)}"
: "${FRONTEND_ROOT:?FRONTEND_ROOT is required}"
: "${VHOST_FILE:?VHOST_FILE is required}"
: "${VHOST_BACKUP:=${VHOST_FILE}.backup-${TS}}"
: "${DIST_LIVE:=${FRONTEND_ROOT}/dist}"
: "${DIST_BACKUP:=${FRONTEND_ROOT}/dist.backup-${TS}}"
: "${CRAWLER_MAP_FILE:=/etc/nginx/conf.d/vendora-crawler-map.conf}"

# 1. Stop PM2 OG server
pm2 delete vendora-og || true
pm2 save

# 2. Restore ONLY the Vendora vhost file & remove ONLY vendora-crawler-map.conf
[ -f "$VHOST_BACKUP" ] || { echo "ERROR: Missing vhost backup: $VHOST_BACKUP" >&2; exit 1; }
[ -f "$VHOST_FILE" ] || { echo "ERROR: Missing target vhost file: $VHOST_FILE" >&2; exit 1; }

sudo cp -a "$VHOST_BACKUP" "$VHOST_FILE"
sudo rm -f "$CRAWLER_MAP_FILE"
sudo nginx -t
sudo systemctl reload nginx

# 3. Restore previous dist/ using mv (only if manual dist swap was performed)
if [ -d "$DIST_BACKUP" ]; then
  [ -d "$DIST_LIVE" ] && mv "$DIST_LIVE" "${FRONTEND_ROOT}/dist.rolledback-${TS}"
  mv "$DIST_BACKUP" "$DIST_LIVE"
else
  echo "Notice: No DIST_BACKUP at $DIST_BACKUP (skipping dist swap)"
fi
```
