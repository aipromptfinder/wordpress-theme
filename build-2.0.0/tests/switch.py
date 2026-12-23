"""Test the two packages against an isolated copy of the local SQLite preview."""
from pathlib import Path
import shutil, sqlite3, subprocess, tempfile, zipfile, sys

build = Path(__file__).resolve().parents[1]
wp = Path(tempfile.gettempdir()) / 'daymark-preview150/wordpress'
src = wp/'wp-content'
with tempfile.TemporaryDirectory(prefix='daymark-switch-') as tmp:
    content = Path(tmp)/'wp-content'
    (content/'database').mkdir(parents=True)
    db = Path('database/.ht.sqlite.php')
    origin = sqlite3.connect((src/db).as_uri()+'?mode=ro', uri=True)
    copy = sqlite3.connect(content/db)
    origin.backup(copy)
    origin.close()
    copy.close()
    shutil.copy(src/'db.php', content)
    for folder in ['plugins/sqlite-database-integration', 'themes/twentytwentyfive']:
        shutil.copytree(src/folder, content/folder)
    for name, target in [('daymark', 'themes'), ('daymark-core', 'plugins')]:
        with zipfile.ZipFile(build/(name+'-2.3.0.zip')) as package:
            package.extractall(content/target)
    for phase in ['theme', 'both', 'portable', 'restored']:
        subprocess.run(['php', str(build/'tests/wp/switch.php'), str(wp), phase], cwd=tmp, check=True)
        if phase == 'both' and '--browser' in sys.argv:
            subprocess.run(['node', str(build/'tests/browser.js'), tmp], cwd=tmp, check=True)
