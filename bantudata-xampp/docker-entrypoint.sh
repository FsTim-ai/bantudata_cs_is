#!/bin/sh
set -e
PORT="${PORT:-80}"
sed -i "s/Listen 80/Listen ${PORT}/" /etc/apache2/ports.conf
sed -i "s/<VirtualHost \*:80>/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/000-default.conf
cd /var/www/html
i=0
until php install.php >/tmp/install.log 2>&1; do
  i=$((i+1))
  if [ "$i" -ge 20 ]; then cat /tmp/install.log; echo "Database belum siap, server tetap dijalankan."; break; fi
  sleep 3
done
exec "$@"
