#!/bin/sh
set -eu
cd /home/dmoir/apiroms-server
umask 077
docker cp apiroms-server-api-1:/app/. - > .local/backups/app-before-grouped.tar
docker compose -f compose.server.yml exec -T mongo sh -c 'mongodump --quiet --username="$(cat /run/secrets/mongo_root_user)" --password="$(cat /run/secrets/mongo_root_password)" --authenticationDatabase=admin --db=apiroms_lab --archive --gzip' > .local/backups/mongo-before-grouped.archive.gz
test -s .local/backups/app-before-grouped.tar
test -s .local/backups/mongo-before-grouped.archive.gz
echo 'Acer application and database backups created'
