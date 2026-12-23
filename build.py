from pathlib import Path
s=Path('index.html').read_text()
for f in ['data.js','app.js']:
 s=s.replace('<script src="'+f+'"></script>','<script>'+Path(f).read_text()+'</script>')
Path('Strata.html').write_text(s)
