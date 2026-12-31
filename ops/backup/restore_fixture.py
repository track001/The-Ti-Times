"""Disposable PostgreSQL exercise. Never connects to a configured database."""
from backup import encrypt_archive, run, digest
from pathlib import Path
from tempfile import TemporaryDirectory
import os, hashlib

with TemporaryDirectory() as tmp:
    root = Path(tmp)
    env = dict(PATH=os.environ['PATH'], HOME=tmp, PGHOST=tmp, PGDATABASE='postgres')
    def pg(*args):
        return run(list(args), env=env)
    cluster = str(root/'cluster')
    pg('initdb','-D',cluster,'-A','trust','--no-locale','-E','UTF8')
    pg('pg_ctl','-D',cluster,'-l',str(root/'log'),'-o',f"-k {tmp} -c listen_addresses=''","-w","start")
    try:
        pg('createdb','fixture')
        pg('psql','-X','-v','ON_ERROR_STOP=1','-d','fixture','-c',
           "create table notes(id int primary key, body text); insert into notes values(1,'fictional'); alter table notes enable row level security; create policy private_notes on notes using(false)")
        src, cipher, restored = root/'source.dump', root/'cipher.cms', root/'restored.dump'
        pg('pg_dump','-Fc','-f',str(src),'fixture')
        cert,key=str(root/'cert'),str(root/'key')
        pg('openssl','req','-x509','-newkey','rsa:3072','-nodes','-subj','/CN=Fixture','-keyout',key,'-out',cert,'-days','1')
        fingerprint=hashlib.sha256(pg('openssl','x509','-in',cert,'-outform','DER')).hexdigest()
        encrypt_archive(src,cipher,Path(cert).read_text(),fingerprint)
        expected=digest(src)
        src.unlink()
        pg('openssl','cms','-decrypt','-binary','-inform','DER','-in',str(cipher),'-recip',cert,'-inkey',key,'-out',str(restored))
        if digest(restored)!=expected:
            raise RuntimeError('Snapshot mismatch')
        pg('createdb','recovered')
        pg('pg_restore','--exit-on-error','-d','recovered',str(restored))
        result=pg('psql','-XAt','-d','recovered','-c',"select body,relrowsecurity,polname from notes,pg_class c join pg_policy p on p.polrelid=c.oid where c.oid='public.notes'::regclass")
        if result.strip()!=b'fictional|t|private_notes':
            raise RuntimeError('Restored data or policy mismatch')
        print('Restored fixture, row security flag, and policy verified')
    finally:
        pg('pg_ctl','-D',cluster,'-m','fast','-w','stop')
