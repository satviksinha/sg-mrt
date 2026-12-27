#!/usr/bin/env python3
"""Makes the Chinese, Malay and Tamil messages in audio/ with Gemini's speech model. The rest is made by tools/voices.py.
  <kokoro venv>/bin/python tools/voices_gemini.py --env <file with GOOGLE_API_KEY> --raw <folder for the raw sound> --cap 0.01 [clip ...]
The key is only sent to Google in a header: it is never printed or written. Before each call the worst case is added up, and the run stops before the cap (US dollars).
A clip whose raw sound is already in the folder is not asked for again, so levels can be changed at no cost. The spending so far is kept in <raw>/spent.json."""
import sys, os, json, re, base64, io, subprocess, tempfile, urllib.request, urllib.error
import numpy as np, soundfile as sf
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = ROOT+'/audio'; sys.path.insert(0, ROOT+'/tools')
import voices
MODEL, VOICE, PIN, POUT, SR = 'gemini-3.8-flash-lite-tts', 'Kore', .5e-6, 6e-6, 24000 # prices of December 2026; both double in January 2027
STYLE = {'zh': 'recorded train station announcement in Singapore Mandarin, calm and clear, polite, brisk natural pace', 'ms': 'recorded train station announcement by a native Malay speaker, standard Malay, calm and clear, polite, brisk natural pace', 'ta': 'recorded train station announcement by a native Tamil speaker, calm and clear, polite, brisk natural pace'}
ORDER = [f'{k}-{l}' for k in ('gap', 'yellow', 'sec', 'hold') for l in ('zh', 'ms', 'ta')]+['gap2-zh', 'gap2-ms']
def key(path):
  for l in open(path):
    m = re.match(r'\s*(?:export\s+)?GOOGLE_API_KEY\s*=\s*(.*?)\s*$', l)
    if m and m[1].strip('\'"'): return m[1].split(' #')[0].strip().strip('\'"')
  raise SystemExit('no GOOGLE_API_KEY in that file')
def ask(text, style, k, most):
  body = {'model': MODEL, 'input': [{'type': 'user_input', 'content': [{'type': 'text', 'text': text, 'annotations': [{'type': 'speech_metadata', 'style': style}]}]}], 'response_format': {'type': 'audio'}, 'generation_config': {'speech_config': [{'voice': VOICE}], 'max_output_tokens': most}}
  r = urllib.request.Request('https://generativelanguage.googleapis.com/v1beta/interactions', json.dumps(body).encode(), {'Content-Type': 'application/json', 'x-goog-api-key': k})
  try: return json.load(urllib.request.urlopen(r, timeout=60))
  except urllib.error.HTTPError as e: raise SystemExit(f'Google said {e.code}: '+e.read().decode('utf8', 'replace').replace(k, '[key]')[:500])
def finish(x, name): # same trimming, level and format as tools/voices.py
  e = np.convolve(np.abs(x), np.ones(240)/240, 'same'); on = np.where(e > max(.004, e.max()*.012))[0]; x = x[max(0, on[0]-900):on[-1]+2000].copy(); x[:120] *= np.linspace(0, 1, 120); x[-480:] *= np.linspace(1, 0, 480)
  r = np.sqrt(np.convolve(x*x, np.ones(480)/480, 'same')); act = r > r.max()*.1; x *= 10**(-19/20)/np.sqrt((x[act]**2).mean()); pk = .92; big = np.abs(x) > pk*.7; x[big] = np.sign(x[big])*(pk*.7+pk*.3*np.tanh((np.abs(x[big])-pk*.7)/(pk*.3)))
  t = tempfile.mktemp('.wav'); sf.write(t, x, SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', t, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '40k', '-map_metadata', '-1', '-write_xing', '0', '-id3v2_version', '0', f'{OUT}/{name}.mp3'], check=True); os.remove(t); return round(len(x)/SR, 2)
if __name__ == '__main__':
  a = sys.argv[1:]; opt = lambda n, d=None: a.pop(a.index('--'+n)+1) if '--'+n in a else d
  env, raw, cap = opt('env'), opt('raw'), float(opt('cap', '0.01')); names = [v for v in a if not v.startswith('--')] or ORDER; os.makedirs(raw, exist_ok=True)
  book = raw+'/spent.json'; spent = json.load(open(book)) if os.path.exists(book) else {}; meta = json.load(open(OUT+'/clips.json')); k = None
  for n in names:
    f = f'{raw}/{n}.wav'; text, old = voices.FIX[n][0], meta[n][0]
    if not os.path.exists(f):
      total = sum(spent.values()); most = int(old*25*1.6)+15; worst = most*POUT+300*PIN
      if total+worst > cap: print(f'{n}: left out, it could pass the cap (spent {total*100:.3f} cents)'); continue
      k = k or key(env); d = ask(text, STYLE[n[-2:]], k, most)
      p = [c for s in d.get('steps', []) if s.get('type') == 'model_output' for c in s.get('content', []) if c.get('type') == 'audio']; u = d.get('usage') or {}
      wav = base64.b64decode(p[-1]['data']) if p else b''; x, sr = sf.read(io.BytesIO(wav)) if wav else (np.zeros(1), SR)
      out = max(u.get('total_output_tokens') or 0, int(len(x)/sr*25)+1)+(u.get('total_thought_tokens') or 0); cost = out*POUT+(u.get('total_input_tokens') or 300)*PIN; spent[n] = spent.get(n, 0)+cost; json.dump(spent, open(book, 'w'))
      print(n, f'{len(x)/sr:.2f} s (was {old})', 'usage', json.dumps({q: v for q, v in u.items() if isinstance(v, int)}), f'{cost*100:.4f} cents, {sum(spent.values())*100:.3f} in all', d.get('status'))
      if not p: raise SystemExit('no sound came back')
      open(f, 'wb').write(wav)
  for n in names:
    if os.path.exists(f'{raw}/{n}.wav'): x, _ = sf.read(f'{raw}/{n}.wav'); meta[n] = [finish(np.asarray(x, dtype=np.float64), n)]
  json.dump(meta, open(OUT+'/clips.json', 'w'), separators=(',', ':'))
