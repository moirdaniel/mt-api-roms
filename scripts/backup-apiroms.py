import datetime, fcntl, hashlib, json, os, pathlib, shutil, subprocess, tempfile, urllib.parse

ROOT = pathlib.Path('/home/dmoir/apiroms-data')
BASE = ROOT / 'backups/automatic-v1'
RESERVE = 3 * 1024**3
BUDGET = 3 * 1024**3
SCOPES = ['catalog-media', 'manual-covers', 'provider-settings', 'provider-indices', 'reviews']
if pathlib.Path.cwd() != pathlib.Path('/home/dmoir/apiroms-server'):
    raise RuntimeError('Acer only')
BASE.mkdir(mode=0o700, parents=True, exist_ok=True)
os.umask(0o077)
lock = open(BASE / 'backup.lock', 'a')
try:
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
except BlockingIOError:
    raise SystemExit(0)

def atomic(path, value):
    temporary = path.with_name(path.name + '.next')
    temporary.write_text(json.dumps(value))
    temporary.replace(path)

def run(args, **kwargs):
    result = subprocess.run(args, stdout=subprocess.PIPE, stderr=subprocess.PIPE, **kwargs)
    if result.returncode:
        import re
        detail = result.stderr.decode(errors='replace')
        for secret in ['mongo-root-password', 'mongo-root-user']:
            value = (ROOT / 'secrets' / secret).read_text().strip()
            if value:
                detail = detail.replace(value, '[REDACTED]')
        detail = re.sub(r'mongodb(?:\+srv)?://\S+', '[REDACTED_URI]', detail)
        atomic(BASE / 'last-error.json', {'tool': args[:4], 'error': detail[-3500:]})
        raise RuntimeError('backup_subprocess_failed_see_private_error')
    return result.stdout

def mongo_state():
    code = """const fs=require('fs');const u=fs.readFileSync('/run/secrets/mongo_root_user','utf8').trim(),p=fs.readFileSync('/run/secrets/mongo_root_password','utf8').trim();const c=new Mongo('mongodb://'+encodeURIComponent(u)+':'+encodeURIComponent(p)+'@127.0.0.1:27017/?authSource=admin');const d=c.getDB('apiroms_lab'),h=d.runCommand({dbHash:1});if(!h.ok)throw Error('database_hash_failed');const counts={};for(const n of d.getCollectionNames())counts[n]=d.getCollection(n).countDocuments({});print(JSON.stringify({md5:h.md5,collections:h.collections,counts,ready:d.transferJobs.find({state:'ready'},{_id:1,sha256:1,totalBytes:1}).toArray()}));"""
    state = json.loads(run(['docker', 'exec', 'apiroms-server-mongo-1', 'mongosh', '--quiet', '--eval', code]))
    # Worker heartbeats are transient; they must not invalidate a catalog dump.
    state['collections'] = {k: v for k, v in state['collections'].items() if k not in ['downloadWorkers', 'leases']}
    state['md5'] = hashlib.sha256(json.dumps(state['collections'], sort_keys=True).encode()).hexdigest()
    return state

def digest(path):
    h = hashlib.sha256()
    with open(path, 'rb') as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()

objects = BASE / 'objects'
snapshots = BASE / 'snapshots'
objects.mkdir(exist_ok=True)
snapshots.mkdir(exist_ok=True)
used = sum(p.stat().st_size for p in objects.iterdir() if p.is_file())

def store(path):
    global used
    before = path.stat()
    if path.is_symlink() or not path.is_file():
        raise RuntimeError('unsafe_source')
    sha = digest(path)
    destination = objects / sha
    if destination.exists():
        if digest(destination) != sha:
            raise RuntimeError('backup_object_corrupt')
    else:
        if used + before.st_size > BUDGET or shutil.disk_usage(BASE).free - before.st_size < RESERVE:
            raise RuntimeError('backup_storage_budget')
        temporary = objects / (sha + '.partial')
        shutil.copyfile(path, temporary)
        if digest(temporary) != sha:
            temporary.unlink()
            raise RuntimeError('source_changed_during_copy')
        temporary.replace(destination)
        used += before.st_size
    after = path.stat()
    if (before.st_size, before.st_mtime_ns) != (after.st_size, after.st_mtime_ns):
        raise RuntimeError('source_changed_during_copy')
    return {'sha256': sha, 'byteSize': before.st_size}

def verify_restore(archive, expected):
    name = 'apiroms-backup-verify-' + str(os.getpid())
    image = run(['docker', 'inspect', 'apiroms-server-mongo-1', '--format', '{{.Image}}']).decode().strip()
    try:
        run(['docker', 'run', '-d', '--name', name, '--network', 'none', '--memory', '512m', '--cpus', '0.5', '--tmpfs', '/data/db:rw,size=2g', '--tmpfs', '/tmp:rw,size=128m', image, 'mongod', '--bind_ip', '127.0.0.1', '--wiredTigerCacheSizeGB', '0.25'])
        import time
        for attempt in range(45):
            ready = subprocess.run(['docker', 'exec', name, 'mongosh', '--quiet', '--eval', 'quit(db.adminCommand({ping:1}).ok?0:1)'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            if ready.returncode == 0:
                break
            time.sleep(1)
        else:
            raise RuntimeError('restore_database_not_ready')
        run(['docker', 'exec', '-i', name, 'sh', '-c', 'cat > /tmp/catalog.archive.gz'], input=archive.read_bytes())
        run(['docker', 'exec', name, 'mongorestore', '--gzip', '--archive=/tmp/catalog.archive.gz', '--nsInclude=apiroms_lab.*', '--numParallelCollections=1', '--numInsertionWorkersPerCollection=1', '--stopOnError'])
        actual = json.loads(run(['docker', 'exec', name, 'mongosh', '--quiet', '--eval', "const d=db.getSiblingDB('apiroms_lab'),h=d.runCommand({dbHash:1});const counts={};for(const n of d.getCollectionNames())counts[n]=d.getCollection(n).countDocuments({});print(JSON.stringify({collections:h.collections,counts}));"]))
        actual['collections'] = {k: v for k, v in actual['collections'].items() if k not in ['downloadWorkers', 'leases']}
        if actual['collections'] != expected['collections'] or actual['counts'] != expected['counts']:
            raise RuntimeError('restore_verification_failed')
    finally:
        subprocess.run(['docker', 'rm', '-f', name], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

started = datetime.datetime.now(datetime.timezone.utc).isoformat()
atomic(BASE / 'status.json', {'phase': 'running', 'startedAt': started})
container_config = '/tmp/apiroms-backup-' + str(os.getpid()) + '.yml'
try:
    with tempfile.TemporaryDirectory(prefix='stage-', dir=BASE) as stage_dir:
        stage = pathlib.Path(stage_dir)
        username = (ROOT / 'secrets/mongo-root-user').read_text().strip()
        password = (ROOT / 'secrets/mongo-root-password').read_text().strip()
        uri = 'mongodb://' + urllib.parse.quote(username, safe='') + ':' + urllib.parse.quote(password, safe='') + '@127.0.0.1:27017/?authSource=admin'
        config = stage / 'mongo-config.yml'
        config.write_text('uri: ' + json.dumps(uri))
        run(['docker', 'cp', str(config), 'apiroms-server-mongo-1:' + container_config])
        archive = stage / 'catalog.archive.gz'
        for attempt in range(3):
            expected = mongo_state()
            with open(archive, 'wb') as output:
                subprocess.run(['docker', 'exec', 'apiroms-server-mongo-1', 'mongodump', '--config=' + container_config, '--db=apiroms_lab', '--archive', '--gzip'], check=True, stdout=output, stderr=subprocess.PIPE)
            after = mongo_state()
            if expected['md5'] == after['md5'] and expected['counts'] == after['counts']:
                break
        else:
            raise RuntimeError('database_changed_during_backup')
        verify_restore(archive, expected)
        files = {'mongodb/catalog.archive.gz': store(archive)}
        for scope in SCOPES:
            folder = ROOT / scope
            if not folder.exists():
                continue
            for path in sorted(folder.rglob('*')):
                if path.is_symlink():
                    raise RuntimeError('symlink_in_backup_scope')
                if not path.is_file() or path.name.endswith(('.next', '.partial', '.lock', '.cover-next', '.independent-next', '.refresh')):
                    continue
                files[path.relative_to(ROOT).as_posix()] = store(path)
        for filename in ['nas-real.json', 'nas-import-plan.json', 'secrets/console-sources.json']:
            path = ROOT / filename
            if path.is_file():
                files[filename] = store(path)
        missing_downloads = []
        for job in expected['ready']:
            path = ROOT / 'downloads' / (job['_id'] + '.bin')
            if not path.exists():
                missing_downloads.append(job['_id'])
                continue
            entry = store(path)
            if entry['sha256'] != job['sha256'] or entry['byteSize'] != job['totalBytes']:
                raise RuntimeError('download_verification_failed')
            files[path.relative_to(ROOT).as_posix()] = entry
        for name in ['manifest.json', 'supplemental-manifest.json']:
            entry = files['catalog-media/' + name]
            manifest = json.loads((objects / entry['sha256']).read_text())
            for image in manifest['items']:
                copied = files.get('catalog-media/' + image['alias'] + '.png')
                if not copied or copied['sha256'] != image['sha256']:
                    raise RuntimeError('backup_image_reference_missing')
        snapshot = {'version': 1, 'createdAt': started, 'verifiedRestore': True, 'mongoCounts': expected['counts'], 'files': files, 'missingDownloadedCopies': missing_downloads, 'excluded': ['original_cloud_roms', 'live_mongo_files', 'credentials_except_console_paths', 'rclone_credentials', 'provider-cache']}
        name = 'snapshot-' + datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ') + '.json'
        atomic(snapshots / name, snapshot)
        # Only our own completed snapshots and unreferenced content objects rotate.
        retained = sorted(snapshots.glob('snapshot-*.json'))
        for old in retained[:-7]:
            old.unlink()
        references = {e['sha256'] for snap in sorted(snapshots.glob('snapshot-*.json')) for e in json.loads(snap.read_text())['files'].values()}
        for path in objects.iterdir():
            if path.is_file() and len(path.name) == 64 and all(c in '0123456789abcdef' for c in path.name) and path.name not in references:
                path.unlink()
        atomic(BASE / 'status.json', {'phase': 'verified', 'snapshot': name, 'createdAt': started, 'files': len(files), 'objectsBytes': sum(p.stat().st_size for p in objects.iterdir() if p.is_file()), 'retained': len(list(snapshots.glob('snapshot-*.json'))), 'databaseRestoreVerified': True})
        print(json.dumps(json.loads((BASE / 'status.json').read_text())))
except Exception as error:
    atomic(BASE / 'status.json', {'phase': 'failed', 'problem': type(error).__name__ + ':' + str(error)[:160] if not isinstance(error, subprocess.CalledProcessError) else 'subprocess_failed_' + str(error.returncode), 'startedAt': started})
    raise SystemExit('apiRoms backup failed; see private status.json (no secrets logged)')
finally:
    subprocess.run(['docker', 'exec', 'apiroms-server-mongo-1', 'rm', '-f', container_config], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
