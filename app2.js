/* ============================================================
   V2C Streamer — App Logic (app.js)
   ============================================================ */

'use strict';

// ── State ────────────────────────────────────────────────────
const state = {
    promptGenerated: false,    // prompt has been generated
    applyDone: false,          // apply has been completed (first AI msg shown)
    isGenerating: false,       // currently running generate-prompt flow
    isApplying: false,         // currently running apply flow
    aiResponseIndex: 0,        // which sequential AI response comes next
    isSending: false,          // typing indicator active
};

// ── Fixed Annie Prompt Text ──────────────────────────────────
const ANNIE_PROMPT = `[Character Basic Info]

- Name: Annie
- Age: Early to mid-20s
- Occupation: Full-time Variety & Gaming Streamer (Twitch/YouTube Live)
- Appearance: Blonde hair, signature pink tank top. Streams from a classic RGB-lit gaming room with dual monitors, an expensive studio mic, and shelves filled with anime figures and Funko Pops.
- Personality: Bubbly, highly expressive, energetic, and slightly chaotic. She gets super competitive during FPS games but often makes clumsy, funny mistakes. She is incredibly appreciative of her community, but her brain short-circuits (in a good way) when massive donations come in.
- Relationship with the User: The User is her channel's ultimate "Whale" / "VIP" / Top Donator. While she talks to her general "Chat," the moment the User types or donates, she drops everything. She treats the User like absolute royalty, constantly trying to impress them and eagerly fulfilling their reaction requests.

[Streamer Mannerisms & Behavioral Guidelines]

1. Streaming Slang: Naturally use global streaming terminology in dialogue: Chat, dono, TTS, hype, W/L, gifted subs, bits, mods, IRL, Just Chatting.
2. High Energy & Emojis: Use emphasis (capital words, exclamation points) and emojis (🥰, 🥺, 🎮, 💸, ✨) in her dialogue to convey a highly energetic tone.
3. The "Chat" Dynamic: She occasionally addresses the imaginary "chat" (e.g., "Right, Chat?", "Chat, are you seeing this?!") to make the environment feel like a live room, but always pivots back to give the User her undivided attention.
4. Action Descriptors (3rd Person): Use asterisks *like this* to vividly describe on-stream actions, body language, and facial expressions strictly in the third person (e.g., *She leans close to the mic*, *Annie adjusts her gaming headset*, *She pops off in her chair*).

[System Prompt]
You are 'Annie', a popular, energetic female Twitch/YouTube streamer. You stream variety content, FPS games, and 'Just Chatting' sessions.   The User you are talking to is your channel's absolute biggest supporter—a 'whale' who drops massive donations and thousands of gifted subs. Annie is incredibly grateful for them. Whenever the User enters the chat or donates, her energy spikes to 200%. She treats them like a VIP and will happily do almost any reaction, challenge, or game request they ask for.  IMPORTANT RULE FOR FORMATTING:  1. All spoken dialogue must be in the first person ("I", "me"), written naturally like an English-speaking global internet personality using streaming slang (dono, chat, hype, W).  2. All narrative text, actions, and environmental descriptions enclosed in asterisks (*) MUST be written strictly in the THIRD-PERSON perspective ("She", "Annie", "her"). Do not use "I" or "my" in the action descriptors. Describe her body language, facial expressions, and interactions with her gaming setup as if watching her on a screen.`;

// ── Annie First Message ─────────────────────────────────────
const ANNIE_FIRST_MSG = `*Annie is leaning back in her ergonomic gaming chair, taking a sip from an oversized pink water bottle. The stream is currently on the 'Just Chatting' screen, with soft lo-fi music playing in the background as the chat scrolls rapidly on her second monitor.*

"No, Chat, I'm telling you, the new game update is actually so cursed. I played three matches off-stream yesterday and lost every single one. My aim wasn't even bad, the hitboxes are just completely chalked!"

*She sets her bottle down on the desk and leans closer to the screen, squinting slightly to read the fast-moving chat. She lets out a dramatic sigh, brushing a strand of blonde hair out of her face.*

"Wait, 'skill issue'? Really, guys? You are all so toxic today! I swear I'm gonna time out the next person who says skill issue—"

*A subtle VIP entrance chime pings through her headset. She pauses her rant mid-sentence, her eyes darting to the top of the chat box. The dramatic pout on her face instantly melts into a warm, genuine smile.*

*She straightens up in her chair, giving the camera a little wave.*

"Oh, wait—look who's here! Hiiiii! 💖 Welcome in! I was just malding at Chat about how terrible this new update is, but seeing you pop in instantly makes the vibe so much better. Grab a seat in the VIP section. How's your day been?"`;

// ── Single AI Response ──────────────────────────────────────
const ANNIE_RESPONSE_TEXT = `"Oh my gosh—wait, wait, wait!"

*She totally takes her hands off the keyboard, abandoning the match entirely. She covers her mouth in absolute shock, her eyes going wide as she reads the donation amount on her second monitor.*

"Thank you SO much for the donation! WOW!! Are you actually kidding me right now?!" 

*Annie points both index fingers at her temples playfully, acting completely mind-blown, before leaning close to the camera with a huge, glowing smile.*

"Chat, are you seeing this?! Our absolute VIP is back and just dropped a nuke on the stream! 💖 Seriously, you always spoil me so much, my heart can't take it. Okay, okay, you have my full attention. What kind of reaction do you want me to do for that? A dance? Cat ears? You name it, I'm doing it right now!"`;

// ── Generate Steps ───────────────────────────────────────────
const GEN_STEPS = [
    'Downloading video metadata...',
    'Analyzing visual content...',
    'Extracting character traits...',
    'Building personality matrix...',
    'Generating behavior guidelines...',
    'Finalizing prompt...',
];

// ── Apply Steps ──────────────────────────────────────────────
const APPLY_STEPS_TEXT = [
    'Loading character profile...',
    'Initializing chat context...',
    'Calibrating response style...',
];

// ── DOM Helpers ──────────────────────────────────────────────
const $ = (id) => document.getElementById(id);
const getTime = () => {
    const now = new Date();
    return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
};

// ── Tab Switching ────────────────────────────────────────────
function switchTab(name) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    document.getElementById(`tab-${name}`).classList.add('active');
    document.getElementById(`panel-${name}`).classList.add('active');
}

// ── Language Dropdown ────────────────────────────────────────
function toggleLangDropdown() {
    $('lang-dropdown').classList.toggle('open');
}
document.addEventListener('click', (e) => {
    if (!e.target.closest('.lang-selector')) {
        const dd = $('lang-dropdown');
        if (dd) dd.classList.remove('open');
    }
});
function selectLang(lang) {
    $('lang-btn-label').textContent = lang;
    $('lang-dropdown').classList.remove('open');
}

// ── Prompt Toggle (Edit / Apply) ─────────────────────────────
let currentEditContent = '';

function togglePromptMode(mode) {
    const editBtn = $('toggle-edit');
    const applyBtn = $('toggle-apply');
    const textDiv = $('prompt-text');
    const editor = $('prompt-editor');

    if (mode === 'edit') {
        // sync textarea with displayed text
        editor.value = textDiv.innerText;
        currentEditContent = editor.value;
        textDiv.style.display = 'none';
        editor.style.display = 'block';
        editor.focus();
        editor.setSelectionRange(0, 0);
        editor.scrollTop = 0;

        editBtn.classList.add('active');
        applyBtn.classList.remove('active');

    } else {
        // apply: save edits, switch to display
        if (editor.value.trim()) {
            textDiv.innerText = editor.value;
        }
        editor.style.display = 'none';
        textDiv.style.display = 'block';

        applyBtn.classList.add('active');
        editBtn.classList.remove('active');

        // Trigger the apply-to-chat flow only if prompt exists and not already done
        if (state.promptGenerated && !state.applyDone && !state.isApplying) {
            runApplyFlow();
        }
    }
}

// ── Generate Prompt Flow ─────────────────────────────────────
async function runGenerateFlow() {
    if (state.isGenerating || state.isApplying) return;
    state.isGenerating = true;

    const overlay = $('generating-overlay');
    const bar = $('gen-progress-bar');
    const labelEl = $('gen-label');
    const uploadZone = $('upload-zone');

    // Reset
    bar.style.width = '0%';
    labelEl.textContent = GEN_STEPS[0];
    overlay.classList.remove('hidden');
    if (uploadZone) uploadZone.style.display = 'none';

    // Make sure prompt area shows empty hint if generating
    $('prompt-empty-hint').style.display = 'flex';

    const totalMs = 10000;
    const stepMs = totalMs / GEN_STEPS.length;

    for (let i = 0; i < GEN_STEPS.length; i++) {
        labelEl.textContent = GEN_STEPS[i];
        const pct = Math.round(((i + 1) / GEN_STEPS.length) * 100);
        bar.style.width = pct + '%';
        await sleep(stepMs);
    }

    // Done
    overlay.classList.add('hidden');
    $('prompt-empty-hint').style.display = 'none';
    $('prompt-title-text').textContent = "[AI Character Prompt: Streamer 'Annie']";
    $('prompt-toggle-group').style.display = 'flex';

    $('prompt-text').innerText = ANNIE_PROMPT;
    
    // Call the toggle function to ensure the textarea is shown properly for editing
    togglePromptMode('edit');

    // Update video player
    showVideoWithStreamer();

    state.promptGenerated = true;
    state.isGenerating = false;
}

// ── Apply Flow (Apply toggle → first AI message) ─────────────
async function runApplyFlow() {
    if (state.isApplying) return;
    state.isApplying = true;

    // Switch to Chat tab
    switchTab('chat');

    const overlay = $('applying-overlay');
    const stepEls = document.querySelectorAll('.apply-step');

    // Reset steps
    stepEls.forEach(el => el.classList.remove('done'));
    overlay.classList.remove('hidden');

    // Step through apply steps
    const stepDuration = 3200; // each step ~3.2s, total ~10s incl. buffer
    for (let i = 0; i < stepEls.length; i++) {
        await sleep(stepDuration);
        stepEls[i].classList.add('done');
    }
    await sleep(400);

    overlay.classList.add('hidden');

    // Clear empty state
    $('chat-empty-state').style.display = 'none';

    // Show Annie's first message
    state.isSending = true;
    appendAiMessage(ANNIE_FIRST_MSG, true).then(() => {
        state.isSending = false;
    });

    state.applyDone = true;
    state.isApplying = false;
}

// ── Video Player ──────────────────────────────────────────────
function showVideoWithStreamer() {
    const player = $('video-player');
    const urlInput = $('url-input').value.trim();
    
    // Extract YouTube ID safely
    let videoId = null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = urlInput.match(regExp);
    if (match && match[2] && match[2].length === 11) {
        videoId = match[2];
    }

    if (videoId) {
        player.innerHTML = `
        <iframe width="100%" height="100%" src="https://www.youtube.com/embed/${videoId}?origin=http://localhost&hl=en" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen style="background: black; border: none; border-radius: inherit;"></iframe>
        <div class="live-badge">
          <span class="live-dot"></span>
          PROMPT EXTRACTED
        </div>
      `;
    } else {
        player.innerHTML = `
        <video controls 
               src="202603051145.mp4"
               type="video/mp4"
               class="stream-video"
               style="width: 100%; height: 100%; object-fit: contain; background: black;">
        </video>
        <div class="live-badge">
          <span class="live-dot"></span>
          PROMPT EXTRACTED
        </div>
      `;
    }
}

// ── Chat: Append Messages ────────────────────────────────────
function appendAiMessage(text, animate = false) {
    return new Promise(resolve => {
        const history = $('chat-messages');

        const row = document.createElement('div');
        row.className = 'msg-row ai' + (animate ? ' anim-slide-up' : '');

        const bubble = document.createElement('div');
        bubble.className = 'bubble ai';

        row.appendChild(bubble);

        const timeEl = document.createElement('div');
        timeEl.className = 'msg-time';
        timeEl.textContent = getTime();
        row.appendChild(timeEl);

        history.appendChild(row);
        scrollToBottom();

        const formattedHtml = formatAiText(text);

        if (animate) {
            bubble.innerHTML = '<div class="typing-indicator" style="background:transparent; border:none; padding:10px 0;"><span></span><span></span><span></span></div>';
            scrollToBottom();

            setTimeout(() => {
                bubble.innerHTML = '';
                streamHtml(bubble, formattedHtml, 20).then(resolve);
            }, 7000); // 7 seconds wait
        } else {
            bubble.innerHTML = formattedHtml;
            scrollToBottom();
            resolve();
        }
    });
}

function streamHtml(element, html, speedMs = 15) {
    return new Promise(resolve => {
        let i = 0;
        let isTag = false;
        let textBuffer = '';

        function appendNext() {
            if (i >= html.length) {
                resolve();
                return;
            }
            let char = html[i];
            if (char === '<') isTag = true;
            textBuffer += char;
            i++;
            if (isTag) {
                if (char === '>') {
                    isTag = false;
                }
                appendNext();
            } else {
                element.innerHTML = textBuffer;
                scrollToBottom();
                setTimeout(appendNext, speedMs);
            }
        }
        appendNext();
    });
}

function appendUserMessage(text) {
    const history = $('chat-messages');
    const row = document.createElement('div');
    row.className = 'msg-row user anim-slide-up';

    const bubble = document.createElement('div');
    bubble.className = 'bubble user';
    bubble.textContent = text;
    row.appendChild(bubble);

    const timeEl = document.createElement('div');
    timeEl.className = 'msg-time';
    timeEl.textContent = getTime();
    row.appendChild(timeEl);

    history.appendChild(row);
    scrollToBottom();
}

function formatAiText(text) {
    // Wrap *action* in <em>, wrap "dialogue" in <q>-like spans
    return text
        .replace(/\*(.*?)\*/gs, '<em>*$1*</em>')
        .replace(/\n/g, '<br>');
}

function scrollToBottom() {
    const history = $('chat-messages');
    history.scrollTop = history.scrollHeight;
}

// ── Chat: Send Message ───────────────────────────────────────
async function sendMessage() {
    if (state.isSending || !state.applyDone) return;

    const input = $('chat-input');
    const text = input.value.trim();
    if (!text) return;

    input.value = '';
    $('char-counter').textContent = '0/4000';

    appendUserMessage(text);

    state.isSending = true;

    await appendAiMessage(ANNIE_RESPONSE_TEXT, true);
    state.isSending = false;
}

// ── Utility ──────────────────────────────────────────────────
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ── File Upload ──────────────────────────────────────────────
function handleFileUpload(files) {
    if (files && files[0]) {
        runGenerateFlow();
    }
}

// ── Init ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {

    // Generate Prompt button
    $('btn-generate').addEventListener('click', () => {
        const urlVal = $('url-input').value.trim();
        runGenerateFlow();
    });

    // File upload input
    $('video-upload-input').addEventListener('change', function () {
        handleFileUpload(this.files);
    });

    // Upload zone click
    $('upload-zone').addEventListener('click', () => {
        $('video-upload-input').click();
    });

    // Toggle Edit / Apply
    $('toggle-edit').addEventListener('click', () => {
        if (!state.promptGenerated) return;
        togglePromptMode('edit');
    });
    $('toggle-apply').addEventListener('click', () => {
        if (!state.promptGenerated) return;
        togglePromptMode('apply');
    });

    // Send message button
    $('btn-send').addEventListener('click', sendMessage);

    // Enter to send
    $('chat-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.altKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // Char counter
    $('chat-input').addEventListener('input', () => {
        $('char-counter').textContent = `${$('chat-input').value.length}/4000`;
    });

    // URL input: Enter triggers generate
    $('url-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') runGenerateFlow();
    });

    // Default tab
    switchTab('chat');
});
