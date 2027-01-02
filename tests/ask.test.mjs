import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import worker, {selectAnswers} from '../ask-server/worker.js';
import {askLibrary} from '../js/ask-library.js';

test('study notes have unique titles and resolvable references', () => {
    const surahs = runInNewContext(readFileSync(new URL('../js/quran-data.js', import.meta.url), 'utf8') + '\nSURAHS');
    assert.equal(new Set(askLibrary.map(a => a.question)).size, askLibrary.length);
    for (const item of askLibrary) {
        assert.ok(item.answer && item.topic && item.refs.length);
        for (const ref of item.refs) {
            if (['prayer','differences','suffering'].includes(ref) || /^b[1-9]\d*$/.test(ref)) continue;
            assert.match(ref, /^\d+:\d+$/);
            const [s,v] = ref.split(':').map(Number);
            assert.ok(v > 0 && v <= surahs[s-1][3], ref);
        }
    }
});

test('only a single known catalog number can become a response', () => {
    for (const value of [1, '1', ' 1\n']) assert.deepEqual(selectAnswers(value), [askLibrary[0].question]);
    for (const value of [null, true, [], {}, -1, 0, 999, '1,2', '1 https://example.com', '1.5'])
        assert.deepEqual(selectAnswers(value), []);
});

function ask(question, options = {}) {
    const body = JSON.stringify({question,previous:options.previous});
    const request = new Request('https://example.com/ask', {method:'POST', body,
        headers: {Origin: options.origin || 'https://nimazi.com', 'Content-Type':'application/json', 'Content-Length':String(Buffer.byteLength(body))}});
    return worker.fetch(request, {
        ASK_LIMIT:{limit:async()=>({success:!options.limited})},
        AI:{run:options.run || (async()=>{throw Error('offline');})}
    });
}

test('untrusted origins, oversized requests, personal rulings and rate limits skip AI', async () => {
    let calls = 0;
    const run = async () => { calls++; };
    assert.equal((await ask('test',{origin:'https://example.com',run})).status,403);
    assert.equal((await ask('a'.repeat(501),{run})).status,400);
    assert.equal((await ask('test',{limited:true,run})).status,429);
    assert.deepEqual(await (await ask('Is my divorce valid?',{run})).json(),{matches:[]});
    assert.equal(calls,0);
    assert.equal((await ask('test')).status,503);
});

test('follow-ups only pass recognized previous topics to Cloudflare', async () => {
    const title = askLibrary[0].question;
    for (const previous of [title,'untrusted title']) {
        let sent;
        const result = await ask('why?',{previous,run:async (_,input)=>{
            sent = JSON.parse(input.messages.at(-1).content);
            return {response:1};
        }});
        assert.equal(sent.previous, previous === title ? title : undefined);
        assert.deepEqual(await result.json(),{matches:[title]});
        assert.equal(result.headers.get('cache-control'),'no-store');
    }
});
