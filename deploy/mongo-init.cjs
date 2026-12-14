const fs=require('fs');
const password=fs.readFileSync('/run/secrets/mongo_app_password','utf8').trim();
db.getSiblingDB('apiroms_lab').createUser({user:'apiroms_app',pwd:password,roles:[{role:'readWrite',db:'apiroms_lab'},{role:'readWrite',db:'apiroms_test'}]});
