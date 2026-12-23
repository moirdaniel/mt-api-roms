import datetime, hashlib, io, json, os, re, time, urllib.request, urllib.error, zipfile
from email.utils import parsedate_to_datetime
import xml.etree.ElementTree as ET

ROOT = '/home/dmoir/apiroms-data'
URL = 'https://www.gametdb.com/wiitdb.zip?LANG=ES&WIIWARE=1&GAMECUBE=1'
if os.getcwd() != '/home/dmoir/apiroms-server':
    raise RuntimeError('Acer only')
cache = ROOT + '/provider-indices/wiitdb-es-gamecube.zip'
cooldown = cache + '.cooldown.json'
if os.path.exists(cooldown):
    pause = json.load(open(cooldown))
    if pause.get('nextAttemptAt', 0) > time.time():
        print(json.dumps({'phase': 'provider_cooldown', 'nextAttemptAt': pause['nextAttemptAt']}))
        raise SystemExit(0)
if os.path.exists(cache) and time.time() - os.path.getmtime(cache) < 86400:
    data = open(cache, 'rb').read(8 * 1024 * 1024 + 1)
else:
    request = urllib.request.Request(URL, headers={'User-Agent': 'apiRoms/1.0 private catalog metadata'})
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            if response.url != URL:
                raise RuntimeError('Unexpected metadata redirect')
            data = response.read(8 * 1024 * 1024 + 1)
    except urllib.error.HTTPError as error:
        if error.code in [403, 429, 503]:
            value = error.headers.get('Retry-After', '')
            retry = time.time() + 86400
            try:
                retry = max(retry, time.time() + int(value) if value.isdigit() else parsedate_to_datetime(value).timestamp())
            except (ValueError, TypeError, OverflowError):
                pass
            with open(cooldown + '.next', 'w') as output:
                json.dump({'nextAttemptAt': retry, 'status': error.code}, output)
            os.chmod(cooldown + '.next', 0o600)
            os.replace(cooldown + '.next', cooldown)
        raise
    if len(data) > 8 * 1024 * 1024:
        raise RuntimeError('Metadata download limit')
    with open(cache + '.next', 'wb') as output:
        output.write(data)
    os.chmod(cache + '.next', 0o600)
    os.replace(cache + '.next', cache)
with zipfile.ZipFile(io.BytesIO(data)) as archive:
    entries = [x for x in archive.infolist() if x.filename == 'wiitdb.xml']
    if len(entries) != 1 or entries[0].file_size > 64 * 1024 * 1024:
        raise RuntimeError('Invalid bounded XML archive')
    xml = archive.read(entries[0])
if b'<!DOCTYPE' in xml.upper() or b'<!ENTITY' in xml.upper():
    raise RuntimeError('XML entities forbidden')
tree = ET.fromstring(xml)
games = {}
ambiguous = set()
for game in tree.findall('game'):
    game_id = game.findtext('id', '').strip()
    if not re.fullmatch('[A-Z0-9]{6}', game_id):
        continue
    locales = {}
    for locale in game.findall('locale'):
        lang = locale.get('lang', '').upper()
        if lang in ['ES', 'EN']:
            locales[lang] = {'title': locale.findtext('title', '').strip(), 'description': locale.findtext('synopsis', '').strip()}
    if game_id in games:
        ambiguous.add(game_id)
    games[game_id] = {'id': game_id, 'type': game.findtext('type', '').strip(), 'name': game.get('name', ''), 'locales': locales}
for game_id in ambiguous:
    games.pop(game_id, None)
result = {'version': 1, 'source': {'url': URL, 'sha256': hashlib.sha256(data).hexdigest()}, 'games': games}
path = ROOT + '/provider-indices/gametdb-descriptions.json'
with open(path + '.next', 'w', encoding='utf8') as output:
    json.dump(result, output)
os.chmod(path + '.next', 0o600)
os.replace(path + '.next', path)
print(json.dumps({'games': len(games), 'ambiguousExcluded': len(ambiguous), 'bytes': len(data)}))
