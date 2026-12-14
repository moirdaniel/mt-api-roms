#!/bin/sh
set -eu
cd /home/dmoir/apiroms-server
umask 077
test ! -e .local/backups/app-before-discovery.tar
docker cp apiroms-server-api-1:/app/. - > .local/backups/app-before-discovery.tar
docker compose -f compose.server.yml exec -T mongo sh -c 'mongodump --quiet --username="$(cat /run/secrets/mongo_root_user)" --password="$(cat /run/secrets/mongo_root_password)" --authenticationDatabase=admin --db=apiroms_lab --archive --gzip' > .local/backups/mongo-before-discovery.archive.gz
date -u +%Y-%m-%dT%H:%M:%S.000Z > .local/backups/discovery-cutoff.txt
docker compose -f compose.server.yml exec -T -e PROTECTED_BEFORE_DATE="$(cat .local/backups/discovery-cutoff.txt)" api node --input-type=module < scripts/protected-inventory.mjs > .local/backups/before-discovery-inventory.json
echo 'Discovery backups and protected baseline saved on Acer'
