"""Builds the demo film: real app screenshots and title cards, timed to the narration. Writes ../Foldnote_Demo.mp4."""
import json, glob, os, subprocess
from PIL import Image, ImageDraw, ImageFont
FF = r"C:\Users\shaha_aqyzcmu\AppData\Local\Programs\ChimeraX 1.12\bin\ffmpeg.exe"
DESK, INK, PENCIL = (243, 237, 225), (29, 43, 79), (95, 90, 82)
os.makedirs('work/f', exist_ok=True)
tl = json.load(open('work/timeline.json')); run = json.load(open('work/run.json'))
font = ImageFont.truetype(r"C:\Windows\Fonts\georgia.ttf", 54); small = ImageFont.truetype(r"C:\Windows\Fonts\georgia.ttf", 36)
def frame(src, name, caption=None, sub=None, h=1000):
    im = Image.open(src).convert('RGB'); c = Image.new('RGB', (1920, 1080), DESK)
    s = min(h / im.height, (1100 if caption else 1840) / im.width); im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
    x = (1920 - im.width) // 2 if not caption else 260; c.paste(im, (x, (1080 - im.height) // 2))
    if caption:
        d = ImageDraw.Draw(c); tx = x + im.width + 90; y = 420
        for line in caption.split('\n'): d.text((tx, y), line, font=font, fill=INK); y += 72
        if sub: d.text((tx, y + 20), sub, font=small, fill=PENCIL)
    out = f'work/f/{name}.png'; c.save(out); return out
S = '../screenshots/'
V = {
 'hook': [('work/cards/hook.png', None)], 'title': [('work/cards/title.png', None)],
 'write': [(f, 0.1) for f in sorted(glob.glob('work/type/*.png'))] + [(S + '01-write.png', None)],
 'fold': [(frame('work/fold.png', 'fold', f"{run['len']} characters\n{run['sms']} text messages", 'the whole lesson and quiz', 980), None)],
 'paper': [(frame(S + '03-paper-copy.png', 'paper', 'The paper copy', 'lesson, questions and a QR code', 1000), None)],
 'offline': [(frame(S + '04-offline-phone.png', 'offline', 'Network off.\nThe lesson still opens.', 'saved on the phone at the first visit'), None)],
 'quiz': [(frame(S + '05-quiz-phone.png', 'quiz', 'She checks herself', 'big buttons for a small shared screen'), None)],
 'code': [(frame(S + '06-return-code-phone.png', 'code', f"{run['ret']}", 'lesson · register number · answers · check'), None)],
 'tally': [(frame('work/results.png', 'tally', '9 replies counted\n1 typo caught', 'and the hardest question', 900), None)],
 'how': [('work/cards/how.png', None)], 'measure': [('work/cards/measure.png', None)], 'close': [('work/cards/close.png', None)],
}
lines = []
for sc in tl['scenes']:
    dur = sc['end'] - sc['start']; items = V[sc['scene']]; fixed = sum(d for _, d in items if d)
    for f, d in items:
        if not f.startswith('work/f/') and not f.startswith('work/type') and Image.open(f).size != (1920, 1080): f = frame(f, os.path.basename(f)[:-4])
        if f.startswith('work/type'): f = frame(f, 't' + os.path.basename(f)[:-4], h=1080)
        lines += [f"file '{os.path.abspath(f)}'", f"duration {d if d else dur - fixed:.3f}"]
lines.append(lines[-2])
open('work/concat.txt', 'w').write('\n'.join(lines).replace('\\', '/'))
subprocess.run([FF, '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', 'work/concat.txt', '-i', 'work/voice.wav',
  '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-c:a', 'aac', '-b:a', '160k', '-shortest', '../Foldnote_Demo.mp4'], check=True)
print('ok', os.path.getsize('../Foldnote_Demo.mp4') // 1024, 'KB')
