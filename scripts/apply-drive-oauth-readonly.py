import configparser
import json
import os
import pathlib
import sys
import tempfile

path = pathlib.Path('/home/dmoir/apiroms-data/rclone/rclone.conf')
try:
    payload = json.loads(sys.stdin.read(65537))
    if set(payload) != {'client_id', 'client_secret', 'scope', 'token'}:
        raise ValueError()
    if payload['scope'] != 'drive.readonly' or not payload['client_id'].endswith('.apps.googleusercontent.com'):
        raise ValueError()
    if not all(isinstance(payload[x], str) and 10 < len(payload[x]) < 512 for x in ['client_id', 'client_secret']):
        raise ValueError()
    token = payload['token']
    if not isinstance(token, dict) or not token.get('access_token') or not token.get('refresh_token'):
        raise ValueError()
    if str(path.resolve()) != str(path):
        raise ValueError()
    parser = configparser.RawConfigParser(interpolation=None)
    parser.read(path)
    if not parser.has_section('cloud') or parser.get('cloud', 'type') != 'drive':
        raise ValueError()
    parser.set('cloud', 'client_id', payload['client_id'])
    parser.set('cloud', 'client_secret', payload['client_secret'])
    parser.set('cloud', 'scope', 'drive.readonly')
    parser.set('cloud', 'token', json.dumps(token, separators=(',', ':')))
    descriptor, name = tempfile.mkstemp(prefix='.readonly-oauth-', dir=path.parent)
    try:
        with os.fdopen(descriptor, 'w') as stream:
            parser.write(stream)
            stream.flush()
            os.fsync(stream.fileno())
        os.chmod(name, 0o600)
        os.replace(name, path)
    finally:
        if os.path.exists(name):
            os.unlink(name)
    print(json.dumps({'updated': 'cloud', 'scope': 'drive.readonly', 'other_remotes_preserved': True}))
except Exception:
    print('OAuth configuration was not applied safely', file=sys.stderr)
    sys.exit(1)
