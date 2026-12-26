import fs from 'fs';
const dir = process.argv[2];
const key = fs.readFileSync('/Users/stefanbira/AI WORK/LISTING CLC/deploy/ana/elevenlabs-key.txt','utf8').replace(/#.*$/gm,'').trim();
const voice = JSON.parse(fs.readFileSync('/Users/stefanbira/AI WORK/LISTING CLC/deploy/ana/ana-state.json','utf8')).voiceId;
const lines = JSON.parse(fs.readFileSync(dir + '/script.json','utf8'));
for (const l of lines) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, { method:'POST', headers:{'xi-api-key':key,'content-type':'application/json'},
    body: JSON.stringify({ text:l.text, model_id:'eleven_multilingual_v2', voice_settings:{ stability:0.5, similarity_boost:0.8, style:0.25, speed:1.05 } }) });
  if (!r.ok) { console.log(l.id, r.status, (await r.text()).slice(0,200)); continue; }
  fs.writeFileSync(`${dir}/voce/${l.id}.mp3`, Buffer.from(await r.arrayBuffer())); console.log('ok', l.id);
}
