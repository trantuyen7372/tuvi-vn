#!/usr/bin/env bash
set -Eeuo pipefail
cd /srv/tuvi-vn
test -f .tuvi-managed
test -f uploads/tuvi-release.tar.gz
export PATH=/opt/tuvi-node/bin:$PATH
export NEXT_TELEMETRY_DISABLED=1
snapshot="storage/backups/release-$(date -u +%Y%m%dT%H%M%SZ)"
install -d -m 700 "$snapshot"
tar -czf "$snapshot/source.tar.gz" app components lib scripts deploy package.json package-lock.json next.config.js postcss.config.js tailwind.config.ts tsconfig.json
tar -czf "$snapshot/build.tar.gz" .next
cp -p .env.local "$snapshot/env.local"
node --env-file=.env.local scripts/backup-db.mjs
rollback(){
  trap - ERR
  echo 'Cập nhật lỗi, đang khôi phục mã nguồn và build trước.' >&2
  sudo -n systemctl stop tuvi-vn || true
  tar -xzf "$snapshot/source.tar.gz"
  # Giữ build lỗi để xem lại, NGOÀI thư mục dự án (tsconfig quét **/*.ts sẽ làm hỏng lần build sau).
  if test -d .next; then mkdir -p "$HOME/tuvi-failed-builds"; mv .next "$HOME/tuvi-failed-builds/$(basename "$snapshot")-failed-next"; fi
  tar -xzf "$snapshot/build.tar.gz"
  cp -p "$snapshot/env.local" .env.local
  sudo -n systemctl start tuvi-vn
  exit 1
}
trap rollback ERR
sudo -n systemctl stop tuvi-vn
tar -xzf uploads/tuvi-release.tar.gz
if test -n "${INDEXED_DATASET_DIR:-}"; then node scripts/activate-indexed-dataset.mjs "$INDEXED_DATASET_DIR"; fi
# Dùng node_modules sẵn có; lock đổi thì phải khớp sẵn (xem bên dưới).
tar -xOf "$snapshot/source.tar.gz" package-lock.json > "$snapshot/previous-package-lock.json"
if ! cmp -s package-lock.json "$snapshot/previous-package-lock.json"; then
  # Lock doi: khong cai lai luc dich vu dang dung; chi chay tiep khi node_modules hien co da khop lock moi
  # (npm ls --all). Khong khop thi dung (ERR -> rollback) - cai thu vien truoc roi deploy lai.
  echo "package-lock.json doi: kiem node_modules khop lock moi (npm ls --all)..."
  npm ls --all > /dev/null
fi
NODE_OPTIONS=--max-old-space-size=4096 npm run build
node --env-file=.env.local scripts/preflight.mjs
install -d -m 700 .next/cache
sudo -n systemctl start tuvi-vn
for attempt in {1..15}; do
  if curl --silent --fail http://127.0.0.1:3100/api/health > /dev/null; then break; fi
  sleep 1
done
trial=$(node --env-file=.env.local -p "process.env.READING_ENGINE==='dataset'&&process.env.PAYMENTS_ENABLED==='0'&&!process.env.RESEND_API_KEY&&!process.env.SMTP_PASSWORD")
if [ "$trial" = true ]; then
  node --env-file=.env.local scripts/smoke-server.mjs
else
  # Ban live (thu tien + email that): smoke-server.mjs tu choi chay va se tao tai khoan thu, nen chi kiem
  # health + trang chu. Loi o day -> ERR -> rollback.
  echo "Ban live: bo qua smoke tai khoan thu; kiem /api/health va trang chu."
  curl --silent --fail --max-time 30 http://127.0.0.1:3100/api/health > /dev/null
  curl --silent --fail --max-time 30 -o /dev/null http://127.0.0.1:3100/
fi
trap - ERR
echo "Đã cập nhật bản trải nghiệm; backup trước cập nhật tại $snapshot. Thu tiền và cấu hình công khai không thay đổi."
