#!/bin/sh
set -eu
cd /home/dmoir/apiroms-server
umask 077
dir=/home/dmoir/apiroms-data/reviews/new-consoles-2026-12-09
test ! -e "$dir/mongo-before.archive.gz"
docker compose -f compose.server.yml exec -T mongo sh -c 'mongodump --quiet --username="$(cat /run/secrets/mongo_root_user)" --password="$(cat /run/secrets/mongo_root_password)" --authenticationDatabase=admin --db=apiroms_lab --archive --gzip' > "$dir/mongo-before.archive.gz"
test -s "$dir/mongo-before.archive.gz"
docker image tag apiroms-server-api apiroms-server-api:before-reviewed-consoles-20261209
echo 'Mongo backup and previous API image retained on Acer'
