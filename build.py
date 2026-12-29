from pathlib import Path
p=Path('index.template.html').read_text()
for marker,f in [('/*STYLE*/','styles.css'),('/*MODEL*/','model.js'),('/*APP*/','app.js')]:
    p=p.replace(marker,Path(f).read_text()+('\n'+'\n'.join(Path(x).read_text() for x in ['market-data.js','cloud-client.js','demo.js']) if f=='model.js' else ''))
Path('index.html').write_text(p)
