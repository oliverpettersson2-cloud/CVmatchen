import json,subprocess,sys,os
ut=sys.argv[1]; d=json.load(open(ut+'/data.json')); r=d['rutor']; t0=r[0]['t']
with open(ut+'/lista.txt','w') as f:
    f.write('ffconcat version 1.0\n')
    for i,x in enumerate(r):
        nxt=r[i+1]['t'] if i+1<len(r) else d['slut']
        f.write(f"file {x['fn']}\nduration {max(0.001,nxt-x['t']):.4f}\n")
    f.write(f"file {r[-1]['fn']}\n")
import wave,array
R=22050; buf=array.array('h',[0])*int((d['slut']-t0+0.5)*R)
for k in d['marken']:
    w=wave.open(f"ljud/{k['id']}.wav"); a=array.array('h'); a.frombytes(w.readframes(w.getnframes())); st=int((d['T0']+k['t']-t0+0.25)*R); buf[st:st+len(a)]=a
o=wave.open(ut+'/tal.wav','w'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(R); o.writeframes(buf.tobytes()); o.close()
ut_fil=sys.argv[2]
cmd=['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',ut+'/lista.txt','-i',ut+'/tal.wav','-vf','fps=30,format=yuv420p','-af','loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100','-c:v','libx264','-preset','slow','-crf',sys.argv[3] if len(sys.argv)>3 else '24','-profile:v','high','-c:a','aac','-b:a','96k','-ac','1','-movflags','+faststart',ut_fil]
subprocess.run(cmd,check=True)
print(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration,size,bit_rate','-of','default=nw=1',ut_fil]).decode())
