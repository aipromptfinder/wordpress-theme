from pathlib import Path
import subprocess,gzip,zipfile,hashlib,os
os.chdir(Path(__file__).parent)
p=Path('daymark')
files=sorted(f for f in p.rglob('*') if f.is_file())
for ext,cmd in [('.php',['php','-l']),('.js',['node','--check'])]:
 group=[f for f in files if f.suffix==ext]
 for f in group:subprocess.run(cmd+[str(f)],stdout=subprocess.DEVNULL,check=True)
 print(ext,len(group))
for f in files:
 assert f.suffix in ['.php','.js','.css','.md','.png','.txt'],f
 assert not any(x in f.read_bytes() for x in [b'daymark.test',b'fixture-key',b'legacy@example',b'127.0.0.1',b'localhost',b'BEGIN PRIVATE KEY']),f
budgets=[
 ('story',['reading'],[],55000,12000,25000),
 ('home',['home'],['home'],55000,12000,25000),
 ('recipe',['reading','recipe','studios'],['studios-core','recipe-studio'],80000,16000,25000),
 ('room',['reading','studios','room-studio'],['studios-core','room-studio'],72500,16000,25000),
 ('prompt',['reading','studios','prompt-studio'],['studios-core','prompt-studio'],70000,16000,25000),
 ('coloring',['reading','studios','paint-studio'],['studios-core','paint-studio'],70000,16000,25000),
]
for page,styles,scripts,max_css_js,max_gz_js,max_gz_total in budgets:
 css=[p/'style.css']+[p/'assets/css'/(s+'.css') for s in ['main']+styles]
 js=[p/'assets/js'/(s+'.js') for s in ['main.min']+scripts]
 size=sum(f.stat().st_size for f in css+js)
 gz=sum(len(gzip.compress(f.read_bytes())) for f in js)
 gz_tot=sum(len(gzip.compress(f.read_bytes())) for f in css+js)
 print(f'{page}: {size} B total, {gz} B gz JS, {gz_tot} B gz total (limit {max_css_js}/{max_gz_js}/{max_gz_total})')
 assert size<max_css_js and gz<max_gz_js and gz_tot<max_gz_total,(page,size,gz,gz_tot)
for test in sorted(Path('tests').glob('*.php')):
 if test.name != 'customizer.php':
  subprocess.run(['php',str(test)],check=True)
subprocess.run(['node','tests/customizer.js'],check=True)
version='2.4.3'
assert 'Version: '+version in (p/'style.css').read_text(encoding='utf8')
z=Path('daymark-'+version+'.zip')
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as a:
 for f in files:a.write(f,f.as_posix())
with zipfile.ZipFile(z) as a:
 assert not a.testzip() and {'daymark/index.php','daymark/style.css','daymark/inc/studios.php','daymark/inc/html-importer.php'}<=set(a.namelist())
 assert all(a.read(f.as_posix())==f.read_bytes() for f in files)
print(len(files),z.stat().st_size,hashlib.sha256(z.read_bytes()).hexdigest())

# Share the exact theme modules in the portable package, without a second source tree.
plugin=Path('daymark-core/daymark-core.php')
subprocess.run(['php','-l',str(plugin)],check=True)
bundle={'daymark-core.php':plugin.read_bytes()}
for directory,ext,names in [
 ('inc','php','content-runtime studios recipe field-guide guide-editor mail-token email-queue privacy-data seo-editor affiliate'),
 ('assets/js','js','studios-editor recipe-editor guide-editor guide studios-core recipe-studio room-studio prompt-studio paint-studio'),
 ('assets/css','css','guide recipe studios room-studio prompt-studio paint-studio'),
]:
 for name in names.split():
  path=f'{directory}/{name}.{ext}'
  bundle[path]=(p/path).read_bytes()
tokens=(p/'style.css').read_text(encoding='utf8').split(':root',1)[1].strip()
bundle['assets/css/content.css']=('.dm-recipe,.dm-studio,.dm-field-note,.dm-modal,.dm-toast,.dm-live-dock,.spread'+tokens).encode()
core=Path('daymark-core-'+version+'.zip')
with zipfile.ZipFile(core,'w',zipfile.ZIP_DEFLATED) as a:
 for key,value in bundle.items():
  a.writestr('daymark-core/'+key,value)
with zipfile.ZipFile(core) as a:
 assert not a.testzip() and all(a.read('daymark-core/'+key)==value for key,value in bundle.items())
print(core,len(bundle),core.stat().st_size,hashlib.sha256(core.read_bytes()).hexdigest())
