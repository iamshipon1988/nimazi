import { askLibrary } from './ask-library.js';

const get = id => document.getElementById(id);
const form = get('askForm');
const query = get('askQuery');
const topic = get('askTopic');
const thread = get('askThread');
const status = get('askStatus');
const submit = get('askSubmit');
let previous;
let pending;

function element(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
}

const reading = {
    prayer: ['How to Pray', '#prayer'],
    suffering: ['Yaqeen Institute · The problem of evil', 'https://yaqeeninstitute.org/read/paper/the-problem-of-evil-a-multifaceted-islamic-solution'],
    differences: ['SeekersGuidance · Differences of opinion', 'https://seekersguidance.org/answers/shafii-fiqh/how-to-approach-the-matters-in-which-there-is-a-difference-of-opinion/']
};

function answerCard(item, expanded) {
    const card = document.createElement('details');
    card.open = expanded;
    card.append(element('summary', item.question), element('p', item.answer));
    const links = element('div', '');
    links.className = 'ask-actions';
    const sources = item.refs.map(ref => {
        const hadith = ref.startsWith('b');
        const [label, url] = reading[ref] || (hadith
            ? ['Sahih al-Bukhari ' + ref.slice(1), 'https://sunnah.com/bukhari:' + ref.slice(1)]
            : ['Quran ' + ref, 'https://quran.com/' + ref.replace(':', '/')]);
        const link = element('a', label);
        link.href = url;
        if (!url.startsWith('#')) {
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
        }
        links.append(link);
        return label + ' ' + new URL(url, 'https://nimazi.com/guide').href;
    });
    const share = element('button', navigator.share ? 'Share answer' : 'Copy answer');
    const feedback = element('span', '');
    feedback.setAttribute('role', 'status');
    share.onclick = async () => {
        const text = [item.question, item.answer, ...sources, 'Nimazi study note · Pending scholarly review'].join('\n\n');
        try {
            if (navigator.share) await navigator.share({text});
            else {
                await navigator.clipboard.writeText(text);
                feedback.textContent = 'Copied';
            }
        } catch (error) {
            if (error.name !== 'AbortError') feedback.textContent = 'Please select and copy the answer manually.';
        }
    };
    card.append(links, share, feedback);
    return card;
}

for (const name of new Set(askLibrary.map(item => item.topic))) topic.add(new Option(name, name));

function search() {
    const words = query.value.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
    const keywords = [...new Set(words.filter(w => !/^(a|an|the|to|for|in|and|what|does|how|why|do|is|it|are|i|can|my|about|of)$/.test(w)))];
    const matches = [];
    for (const item of askLibrary) {
        if (topic.value && topic.value !== item.topic) continue;
        const score = keywords.reduce((total, word) => total +
            (item.question.toLowerCase().includes(word) ? 3 : item.answer.toLowerCase().includes(word) ? 1 : 0), 0);
        if (score || !keywords.length) matches.push({item, score});
    }
    matches.sort((a,b) => b.score - a.score);
    get('askCount').textContent = matches.length ? matches.length + (matches.length === 1 ? ' question' : ' questions')
        : 'No local matches. Try another word or choose All topics.';
    get('askResults').replaceChildren(...matches.map(({item}) => answerCard(item, false)));
}

query.oninput = search;
topic.onchange = search;
search();

function setBusy(busy) {
    submit.disabled = query.readOnly = busy;
    submit.textContent = busy ? 'Finding an answer…' : 'Find with AI';
}

form.onreset = () => {
    pending?.abort();
    previous = pending = undefined;
    thread.replaceChildren();
    status.textContent = '';
    topic.value = '';
    query.placeholder = 'Why does Allah allow suffering?';
    setBusy(false);
    queueMicrotask(search);
};

form.onsubmit = async event => {
    event.preventDefault();
    const question = query.value.trim();
    if (!question || pending) return;
    const controller = new AbortController();
    pending = controller;
    const timer = setTimeout(() => controller.abort(), 20000);
    setBusy(true);
    status.textContent = '';
    try {
        const response = await fetch('https://nimazi-ask.sazzad-account.workers.dev/ask', {
            method: 'POST', headers: {'Content-Type':'application/json'},
            body: JSON.stringify({question, previous}), signal: controller.signal, referrerPolicy: 'no-referrer'
        });
        if (pending !== controller) return;
        if (response.status === 429) {
            status.textContent = 'Please wait a minute before asking AI again. Local search still works.';
            return;
        }
        if (!response.ok) throw Error();
        const {matches} = await response.json();
        if (pending !== controller) return;
        const item = askLibrary.find(row => row.question === matches[0]);
        if (!item) {
            status.textContent = 'AI found no reliable match. Try different wording or ask a qualified scholar.';
            return;
        }
        previous = item.question;
        const turn = element('section', '');
        turn.tabIndex = -1;
        const asked = element('p', question);
        asked.dir = 'auto';
        turn.append(asked, element('small', 'AI-selected library answer · Check the sources'), answerCard(item, true));
        thread.append(turn);
        query.value = '';
        query.placeholder = 'Ask a follow-up or start a new topic';
        search();
        turn.focus();
        turn.scrollIntoView({block:'start'});
    } catch {
        if (pending === controller) status.textContent = 'AI is unavailable or its daily limit was reached. Search the library below.';
    } finally {
        clearTimeout(timer);
        if (pending === controller) {
            pending = undefined;
            setBusy(false);
        }
    }
};

window.addEventListener('hashchange', () => {
    if (location.hash !== '#ask') form.reset();
});
window.addEventListener('pagehide', () => form.reset());
