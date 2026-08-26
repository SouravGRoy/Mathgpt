import fetch from 'node-fetch';
import { FIXTURES } from './fixtures';

function normalize(s: string) {
    return s.replace(/\s+/g, '').replace(/\$|\\\[|\\\]|\\/g, '').toLowerCase();
}

async function run() {
    let pass = 0;
    for (const f of FIXTURES) {
        const start = Date.now();
        const resp = await fetch('http://localhost:3000/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages: [{ role: 'user', content: f.input }] })
        });
        const json = await resp.json();
        const got = json?.data?.text || '';
        const ok = normalize(got).includes(normalize(f.expectedAnswer)) || normalize(f.expectedAnswer).includes(normalize(got));
        if (ok) pass++;
        console.log(f.id, f.topic, 'expected:', f.expectedAnswer, 'got:', got.slice(0, 120), 'pass:', ok);
        console.log('latency:', Date.now() - start, 'ms');
    }
    console.log(`${pass}/${FIXTURES.length} passed`);
    if ((pass / FIXTURES.length) < 0.8) process.exit(1);
}

run().catch(e => { console.error(e); process.exit(2); });
