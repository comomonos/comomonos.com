"""Draws all the pictures and the level of the treehouse again: python3 export.py. Needs numpy and Pillow. Playing needs none of it."""
import json, os, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image
HERE=Path(__file__).resolve().parent; ART=HERE.parents[3]/'games/comomonos/treehouse/art'
def main():
    ART.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory() as folder:
        jobs=[[name,folder] for name in ('world.py','sprites.py','panels.py')]
        running=[(job,subprocess.Popen([sys.executable,'-B',str(HERE/job[0]),*job[1:]],env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})) for job in jobs]
        failed=[' '.join(job[:-1]) for job,process in running if process.wait()]
        if failed: raise SystemExit('Failed: '+', '.join(failed))
        level=json.loads((Path(folder)/'level.json').read_text()); level['frames']=json.loads((Path(folder)/'sprites.json').read_text())
        (ART/'level.json').write_text(json.dumps(level,separators=(',',':'))+'\n')
        for old in ART.glob('*.png'): old.unlink()
        for path in sorted(Path(folder).glob('*.png')):
            image=Image.open(path); colours=image.convert('RGBA').getcolors(256)
            # up to 256 colours fit in a palette, which halves the file and keeps every pixel
            if colours: image=image.convert('RGBA').quantize(256,method=Image.Quantize.FASTOCTREE,dither=0) if image.convert('RGBA').quantize(256,method=Image.Quantize.FASTOCTREE,dither=0).convert('RGBA').tobytes()==image.convert('RGBA').tobytes() else image
            image.save(ART/path.name,optimize=True)
    for path in sorted(ART.iterdir()): print(f'{path.stat().st_size:>8} {path.name}')
if __name__=='__main__': main()
