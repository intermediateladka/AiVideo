"""Render the Reel, master to a phone-friendly level, verify and export once."""
import subprocess as sp
import sys,json,shutil
from pathlib import Path
from dhakkan_mix import file,folder,run
from fractions import Fraction
run(False)
from dhakkan import grid, C, frame,T
grid()
if 'mux' not in sys.argv:
    C.render(frame,T[-1],folder)
dst=file('.mp4')
staging=folder/'final.mp4'
if dst.exists() and ('revision' not in sys.argv or (folder/'first.mp4').exists()):
    raise FileExistsError(dst)
# Keep speech clear and leave headroom for social re-encoding.
cmd=['ffmpeg','-nostdin','-v','error','-y','-i',str(folder/'picture.mp4'),'-i',str(folder/'sound.wav'),
     '-map','0:v:0','-map','1:a:0','-c:v','copy','-af','loudnorm=I=-15:TP=-1.8:LRA=8,aresample=48000',
     '-ar','48000','-ac','2','-c:a','aac','-b:a','160k','-movflags','+faststart',
     '-metadata','title=Chintu ke Dus Dhakkan','-metadata','comment=Original animation with authorized AI-generated Hindi narration',str(staging)]
sp.run(cmd,check=True)
probe=json.loads(sp.check_output(['ffprobe','-v','error','-show_format','-show_streams','-of','json',str(staging)]))
v,a=probe['streams']
assert v['width']==1080 and v['height']==1920 and Fraction(v['avg_frame_rate'])==30 and v['codec_name']=='h264'
assert a['codec_name']=='aac' and abs(float(a['duration'])-float(v['duration']))<.15
assert 60<float(v['duration'])<180
sp.run(['ffmpeg','-xerror','-v','error','-i',str(staging),'-f','null','-'],check=True)
if dst.exists():
    shutil.copy2(dst,folder/'first.mp4')
staging.replace(dst)
print(dst,dst.stat().st_size,probe['format']['duration'],flush=True)
