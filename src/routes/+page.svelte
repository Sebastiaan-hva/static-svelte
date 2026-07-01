<script>
	import { base } from '$app/paths';
	import { onMount } from 'svelte';

	// Our story started here. Everything below counts from this day.
	const START = [2026, 4, 2]; // 2 April 2026

	// Each line is a "scene": a real date, its own mood (theme), and a
	// reveal technique (anim). Told in order, from our first night on.
	// Dates are my best guess — tweak the [month, day] to the real ones.
	const scenes = [
		{ date: [4, 2],  theme: 'dawn',     anim: 'blur',   line: "Here I've kept our memories, so you can't forget." },
		{ date: [4, 2],  theme: 'dinner',   anim: 'rise',   line: 'It started over ramen in Utrecht.' },
		{ date: [4, 5],  theme: 'horror',   anim: 'flicker',line: "I didn't understand Mulholland Drive, but I understand you." },
		{ date: [4, 19], theme: 'disco',    anim: 'pulse',  line: 'We danced on a floor made of pixels and light.' },
		{ date: [5, 14], theme: 'hemel',    anim: 'flutter',line: 'Butterflies in the morning, glow-golf after dark.' },
		{ date: [5, 20], theme: 'dolphin',  anim: 'sway',   line: 'Nikolai the walrus won you over instantly.' },
		{ date: [5, 27], theme: 'daiza',    anim: 'blur',   line: 'At Pairi Daiza, the Bengal tiger caught your eye.' },
		{ date: [5, 28], theme: 'cinema',   anim: 'pop',    line: 'The biggest screen in Antwerp, and bowls of pho.' },
		{ date: [6, 7],  theme: 'boulder',  anim: 'climb',  line: 'You climbed the bouldering hall till your fingers ached.' },
		{ date: [6, 12], theme: 'trashtv',  anim: 'glitch', line: 'You love your YouTube slop, and I love you.' },
		{ date: [6, 15], theme: 'ember',    anim: 'flicker',line: 'You struggled with the Stray Demon; I backseated you through it all.' },
		{ date: [6, 21], theme: 'comiccon', anim: 'pop',    line: 'At Comic-Con you were Greg, a lost little boy, the day you lost me in the crowd.' },
		{ date: [6, 25], theme: 'dinner',   anim: 'blur',   line: 'You bring me food out of nowhere, just because.' },
		{ date: [6, 28], theme: 'lift',     anim: 'slam',   line: 'You trained hard for that meet, then hit (almost) every lift.' },
		{ date: [6, 29], theme: 'books',    anim: 'wobble', line: 'You get lost in bookstores, home with another booknook.' },
		{ date: [6, 30], theme: 'asmr',     anim: 'whisper',line: 'You drift to sleep on whispers, soft and close.' },
		{ date: [7, 1],  theme: 'writing',  anim: 'type',   line: 'Your book lets readers choose their path. I already chose you.' },
		{ date: [7, 2],  theme: 'closing',  anim: 'glow',   line: 'Three months today. So many chapters left to write.' }
	];

	// Day-count + elapsed label, measured from START.
	const MS_DAY = 86400000;
	const startDate = new Date(START[0], START[1] - 1, START[2]);
	function dayOf([m, d]) {
		return Math.round((new Date(START[0], m - 1, d) - startDate) / MS_DAY);
	}
	const lastDay = dayOf(scenes[scenes.length - 1].date);

	// Deterministic scatter for particle FX (stable across renders, no RNG).
	function particles(n, seed, o = {}) {
		let s = seed * 1013 + 7;
		const rnd = () => ((s = (s * 9301 + 49297) % 233280), s / 233280);
		const { size = [3, 7], dur = [8, 16], drift = 60 } = o;
		return Array.from({ length: n }, () => ({
			x: +(rnd() * 100).toFixed(2),
			y: +(rnd() * 100).toFixed(2),
			delay: +(rnd() * -dur[1]).toFixed(2),
			dur: +(dur[0] + rnd() * (dur[1] - dur[0])).toFixed(2),
			size: +(size[0] + rnd() * (size[1] - size[0])).toFixed(1),
			drift: Math.round((rnd() - 0.5) * 2 * drift)
		}));
	}
	const embers = particles(20, 1, { size: [2, 6], dur: [6, 13], drift: 50 });
	const orbs = particles(16, 2, { size: [6, 15], dur: [11, 22], drift: 90 });
	const bokeh = particles(11, 3, { size: [40, 110], dur: [14, 26], drift: 40 });

	// Add your photo(s) to /static/photos and list them here — the final
	// scene shows them as a little stack of film stills.
	const photos = [
		{ src: `${base}/photos/us-01.jpg`, place: 'us' }
	];

	// Every movie we watched, in order — rolls as end credits.
	const movies = [
		'Mulholland Drive',
		'Scent of a Woman',
		'The Substance',
		'Avatar: The Last Airbender (2026)',
		'Requiem for a Dream',
		'Coraline',
		'Creep',
		'The Hunchback of Notre Dame',
		'The Rocky Horror Picture Show',
		'Office Space',
		'Obsession',
		'The Island of Dr. Moreau',
		'Project Hail Mary',
		'Primal Fear',
		'The Wailing'
	];

	// ── Soft gate ──────────────────────────────────────────────
	// A light password screen. NOT real security: the poem and photo
	// are still static files, so treat this as a friendly barrier.
	// To change the passphrase, run in a terminal:
	//   node -e "const c=require('crypto');console.log(c.createHash('sha256').update('YOUR WORD'.trim().toLowerCase()).digest('hex'))"
	// and paste the result below. Update PASS_HINT to match.
	const PASS_HASH = '653d7fe72b6169a8b769e1b2d08e295b507257cc2c475ceb780b6d869d1b6d36'; // "2-4-2026"
	const PASS_HINT = 'The day it all started (d-m-yyyy)';

	let unlocked = $state(false);
	let guess = $state('');
	let wrong = $state(false);

	async function sha256(str) {
		const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
		return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
	}

	async function tryUnlock(e) {
		e?.preventDefault();
		const hash = await sha256(guess.trim().toLowerCase());
		if (hash === PASS_HASH) {
			unlocked = true;
			try {
				sessionStorage.setItem('threemonths-unlocked', '1');
			} catch {}
		} else {
			wrong = true;
			guess = '';
		}
	}

	let active = $state(0);
	let revealed = $state(new Set());
	let hintGone = $state(false);
	let progress = $state(0); // 0..1 scroll position, drives the day counter + fill
	const total = scenes.length;

	const theme = $derived(scenes[active]?.theme ?? 'dawn');
	const dayCount = $derived(Math.round(progress * lastDay));

	function reveal(node, index) {
		const io = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					if (e.isIntersecting && e.intersectionRatio > 0.5) {
						active = index;
						if (!revealed.has(index)) {
							revealed = new Set(revealed).add(index);
						}
					}
				}
			},
			{ threshold: [0.5, 0.75] }
		);
		io.observe(node);
		return { destroy: () => io.disconnect() };
	}

	onMount(() => {
		try {
			if (sessionStorage.getItem('threemonths-unlocked') === '1') unlocked = true;
		} catch {}

		const onScroll = () => {
			if (window.scrollY > 40) hintGone = true;
			const max = document.documentElement.scrollHeight - window.innerHeight;
			progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
		};
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll, { passive: true });
		return () => {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
		};
	});

	function toTop() {
		window.scrollTo({ top: 0, behavior: 'smooth' });
	}
</script>

{#if !unlocked}
	<div class="gate" data-theme="dawn">
		<div class="backdrop" aria-hidden="true"></div>
		<div class="grain" aria-hidden="true"></div>
		<div class="vignette" aria-hidden="true"></div>
		<form class="gate-card" onsubmit={tryUnlock}>
			<p class="gate-eyebrow">a private reel</p>
			<h1 class="gate-title">Three&nbsp;Months</h1>
			<label class="gate-label" for="pass">{PASS_HINT}</label>
			<input
				id="pass"
				class="gate-input"
				class:wrong
				type="password"
				autocomplete="off"
				bind:value={guess}
				oninput={() => (wrong = false)}
				placeholder="……"
			/>
			<button class="gate-btn" type="submit">Play ▸</button>
			{#if wrong}<p class="gate-error">not quite, try again</p>{/if}
		</form>
	</div>
{:else}
<div class="reel" data-theme={theme}>
	<!-- Ambient background that shifts with the active scene -->
	<div class="backdrop" aria-hidden="true"></div>

	<!-- Per-scene atmosphere, keyed so it restarts on each change -->
	<div class="fx" aria-hidden="true">
		{#key theme}
			{#if theme === 'disco'}
				<div class="fx-floor"></div>
			{:else if theme === 'ember'}
				{#each embers as p}
					<span class="fx-ember" style="left:{p.x}%; width:{p.size}px; height:{p.size}px; --dur:{p.dur}s; --delay:{p.delay}s; --drift:{p.drift}px"></span>
				{/each}
			{:else if theme === 'trashtv'}
				<div class="fx-static"></div>
				<div class="fx-scan"></div>
			{:else if theme === 'dolphin'}
				<div class="fx-water"></div>
			{:else if theme === 'hemel'}
				{#each orbs as p}
					<span class="fx-orb" style="left:{p.x}%; top:{p.y}%; width:{p.size}px; height:{p.size}px; --dur:{p.dur}s; --delay:{p.delay}s; --drift:{p.drift}px"></span>
				{/each}
			{:else if theme === 'cinema'}
				<div class="fx-beam"></div>
			{:else if theme === 'daiza'}
				<div class="fx-stripes"></div>
			{:else if theme === 'horror'}
				<div class="fx-fog"></div>
			{:else if theme === 'closing'}
				{#each bokeh as p}
					<span class="fx-bokeh" style="left:{p.x}%; top:{p.y}%; width:{p.size}px; height:{p.size}px; --dur:{p.dur}s; --delay:{p.delay}s; --drift:{p.drift}px"></span>
				{/each}
			{/if}
		{/key}
	</div>

	<!-- Constant cinematic overlays -->
	<div class="grain" aria-hidden="true"></div>
	<div class="vignette" aria-hidden="true"></div>

	<!-- The poem -->
	<main>
		{#each scenes as scene, i}
			<section
				class="scene"
				data-anim={scene.anim}
				class:in={revealed.has(i)}
				use:reveal={i}
			>
				<p class="line">
					{#if scene.anim === 'type' || scene.anim === 'rise'}
						{#each scene.line.split(' ') as word, w}
							<span class="word" style="--w:{w}">{word}&nbsp;</span>
						{/each}
					{:else}
						{scene.line}
					{/if}
				</p>
			</section>
		{/each}

		<!-- Final still(s) -->
		<section class="scene finale" data-anim="still" class:in={revealed.has(total)} use:reveal={total}>
			<div class="stills">
				{#each photos as photo, i}
					<figure class="still" style="--r:{i % 2 === 0 ? -2.5 : 2}deg; --d:{i}">
						<img src={photo.src} alt="Us" loading="lazy" />
						<figcaption>{photo.place}</figcaption>
					</figure>
				{/each}
			</div>
			<p class="signoff">Here's to every next three.</p>
		</section>

		<!-- End credits: everything we watched -->
		<section class="scene credits" class:in={revealed.has(total + 1)} use:reveal={total + 1}>
			<p class="credits-head">everything we've watched together</p>
			<ol class="credits-list">
				{#each movies as movie, i}
					<li style="--i:{i}">{movie}</li>
				{/each}
			</ol>
			<button class="replay" onclick={toTop}>↑ from the top</button>
		</section>
	</main>

	<!-- Scrubber: a real count of our days -->
	<footer class="scrubber" aria-hidden="true">
		<span class="tc">day {dayCount}</span>
		<span class="track"><span class="fill" style="width:{progress * 100}%"></span></span>
		<span class="tc">3 months</span>
	</footer>

	<!-- Scroll hint -->
	<div class="hint" class:gone={hintGone} aria-hidden="true">
		<span>scroll</span>
		<span class="arrow">↓</span>
	</div>
</div>
{/if}

<style>
	:global(*, *::before, *::after) {
		box-sizing: border-box;
	}
	:global(html) {
		scroll-behavior: smooth;
	}
	:global(html, body) {
		max-width: 100%;
		overflow-x: hidden;
	}
	:global(body) {
		margin: 0;
		background: #141013;
		color: #f3ece2;
		font-family: 'Fraunces', Georgia, 'Times New Roman', serif;
		-webkit-font-smoothing: antialiased;
	}

	.reel {
		position: relative;
		width: 100%;
	}

	/* ---- shifting background ---- */
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: 0;
		transition: background 1200ms ease;
		background:
			radial-gradient(120% 90% at 50% 8%, var(--glow, transparent) 0%, transparent 60%),
			linear-gradient(160deg, var(--c1, #1c151a) 0%, var(--c2, #141013) 55%, #0d0a0c 100%);
	}

	/* ---- per-scene atmosphere ---- */
	.fx {
		position: fixed;
		inset: 0;
		z-index: 1;
		overflow: hidden;
		pointer-events: none;
	}

	/* disco — a neon laser floor in perspective */
	.fx-floor {
		position: absolute;
		left: -25%;
		right: -25%;
		bottom: -10%;
		height: 70%;
		background-image:
			repeating-linear-gradient(90deg, transparent 0 39px, var(--accent) 39px 40px),
			repeating-linear-gradient(0deg, transparent 0 39px, #5cc4f0 39px 40px);
		background-size: 40px 40px;
		opacity: 0.35;
		transform: perspective(320px) rotateX(72deg);
		transform-origin: bottom center;
		animation: floor 2.2s linear infinite;
		mask-image: linear-gradient(to top, #000 10%, transparent 95%);
		-webkit-mask-image: linear-gradient(to top, #000 10%, transparent 95%);
	}
	@keyframes floor {
		from { background-position: 0 0, 0 0; }
		to { background-position: 0 40px, 0 40px; }
	}

	/* ember — a bonfire's rising sparks (Dark Souls) */
	.fx-ember {
		position: absolute;
		bottom: -5%;
		border-radius: 50%;
		background: radial-gradient(circle, #ffd27a 0%, var(--accent) 55%, transparent 75%);
		box-shadow: 0 0 8px var(--accent);
		opacity: 0;
		animation: ember var(--dur) ease-in infinite;
		animation-delay: var(--delay);
	}
	@keyframes ember {
		0% { transform: translate(0, 0) scale(1); opacity: 0; }
		12% { opacity: 0.9; }
		80% { opacity: 0.6; }
		100% { transform: translate(var(--drift), -100vh) scale(0.3); opacity: 0; }
	}

	/* trashtv — CRT static + rolling scanlines */
	.fx-static {
		position: absolute;
		inset: 0;
		opacity: 0.12;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='s'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23s)'/%3E%3C/svg%3E");
		animation: static 500ms steps(4) infinite;
	}
	@keyframes static {
		0% { transform: translate(0, 0); } 25% { transform: translate(-4%, 3%); }
		50% { transform: translate(3%, -2%); } 75% { transform: translate(-2%, 4%); }
		100% { transform: translate(2%, -3%); }
	}
	.fx-scan {
		position: absolute;
		inset: 0;
		background: repeating-linear-gradient(0deg, rgba(0,0,0,0.25) 0 2px, transparent 2px 4px);
		animation: scan 6s linear infinite;
	}
	@keyframes scan {
		from { background-position: 0 0; } to { background-position: 0 100vh; }
	}

	/* dolphin — moving water and caustics */
	.fx-water {
		position: absolute;
		inset: 0;
		background:
			radial-gradient(60% 40% at 30% 20%, rgba(120,200,240,0.18), transparent 60%),
			radial-gradient(50% 40% at 75% 60%, rgba(90,196,240,0.16), transparent 60%),
			repeating-linear-gradient(115deg, transparent 0 40px, rgba(160,220,255,0.05) 40px 80px);
		animation: water 12s ease-in-out infinite alternate;
	}
	@keyframes water {
		from { transform: translate3d(-3%, -1%, 0) scale(1.05); }
		to { transform: translate3d(3%, 2%, 0) scale(1.1); }
	}

	/* hemel — glowing orbs drifting in the dark */
	.fx-orb {
		position: absolute;
		border-radius: 50%;
		background: radial-gradient(circle, #d6ffe8 0%, var(--accent) 50%, transparent 72%);
		box-shadow: 0 0 12px var(--accent);
		opacity: 0;
		animation: orb var(--dur) ease-in-out infinite;
		animation-delay: var(--delay);
	}
	@keyframes orb {
		0% { transform: translate(0, 0); opacity: 0; }
		25% { opacity: 0.85; }
		75% { opacity: 0.85; }
		100% { transform: translate(var(--drift), -60px); opacity: 0; }
	}

	/* cinema — a projector shaft of light */
	.fx-beam {
		position: absolute;
		top: -10%;
		left: 50%;
		width: 140%;
		height: 130%;
		transform: translateX(-50%);
		background: conic-gradient(from 90deg at 50% -10%, transparent 78deg, rgba(232,176,106,0.14) 90deg, transparent 102deg);
		animation: beam 7s ease-in-out infinite;
	}
	@keyframes beam {
		0%, 100% { opacity: 0.7; }
		48% { opacity: 1; } 50% { opacity: 0.5; } 52% { opacity: 1; }
	}

	/* daiza — slow-drifting tiger stripes */
	.fx-stripes {
		position: absolute;
		inset: -20%;
		background: repeating-linear-gradient(65deg, transparent 0 34px, rgba(0,0,0,0.28) 34px 46px, transparent 46px 62px);
		opacity: 0.4;
		animation: stripes 26s linear infinite;
	}
	@keyframes stripes {
		from { transform: translateX(-60px); } to { transform: translateX(60px); }
	}

	/* horror — creeping fog */
	.fx-fog {
		position: absolute;
		inset: -30%;
		background:
			radial-gradient(45% 40% at 20% 70%, rgba(140,20,26,0.22), transparent 60%),
			radial-gradient(40% 35% at 80% 40%, rgba(80,0,4,0.3), transparent 60%);
		filter: blur(20px);
		animation: fog 16s ease-in-out infinite alternate;
	}
	@keyframes fog {
		from { transform: translate(-4%, 2%) scale(1.1); }
		to { transform: translate(5%, -3%) scale(1.25); }
	}

	/* closing — warm bokeh */
	.fx-bokeh {
		position: absolute;
		border-radius: 50%;
		background: radial-gradient(circle, var(--accent) 0%, transparent 70%);
		opacity: 0;
		filter: blur(2px);
		animation: bokeh var(--dur) ease-in-out infinite;
		animation-delay: var(--delay);
	}
	@keyframes bokeh {
		0% { transform: translate(0, 0) scale(0.8); opacity: 0; }
		30% { opacity: 0.5; }
		70% { opacity: 0.5; }
		100% { transform: translate(var(--drift), -50px) scale(1.1); opacity: 0; }
	}

	/* per-theme palettes */
	[data-theme='dawn']     { --c1:#3a2f45; --c2:#211a2a; --glow:#e8b3a688; --accent:#e8b3a6; }
	[data-theme='horror']   { --c1:#2a0708; --c2:#0b0505; --glow:#7c0f1444; --accent:#c0272d; }
	[data-theme='dinner']   { --c1:#3d2410; --c2:#1c130a; --glow:#e8a24d55; --accent:#e8a24d; }
	[data-theme='disco']    { --c1:#3a1145; --c2:#170a24; --glow:#ff5cc855; --accent:#ff5cc8; }
	[data-theme='hemel']    { --c1:#0a2a1a; --c2:#05130d; --glow:#39ff8844; --accent:#57f5b0; }
	[data-theme='dolphin']  { --c1:#0d2e4a; --c2:#071726; --glow:#3aa0d055; --accent:#5cc4f0; }
	[data-theme='cinema']   { --c1:#2a0d16; --c2:#140609; --glow:#e0a05055; --accent:#e8b06a; }
	[data-theme='ember']    { --c1:#2a1608; --c2:#100804; --glow:#e0701555; --accent:#f0902a; }
	[data-theme='daiza']    { --c1:#0f3b3a; --c2:#0a1f22; --glow:#3fb8a655; --accent:#54cbb6; }
	[data-theme='boulder']  { --c1:#2c2a33; --c2:#16151a; --glow:#d97a3d44; --accent:#e08a4a; }
	[data-theme='lift']     { --c1:#26262b; --c2:#101013; --glow:#d43a3a44; --accent:#e85c5c; }
	[data-theme='comiccon'] { --c1:#1b1145; --c2:#120b28; --glow:#f0c04066; --accent:#ffd24d; }
	[data-theme='trashtv']  { --c1:#2b0f33; --c2:#150a1a; --glow:#c23bd066; --accent:#d95cd6; }
	[data-theme='books']    { --c1:#3a2c1a; --c2:#1c1510; --glow:#d9a86855; --accent:#e0b878; }
	[data-theme='asmr']     { --c1:#1a2438; --c2:#0d1220; --glow:#6f8fd066; --accent:#9db6e8; }
	[data-theme='writing']  { --c1:#182236; --c2:#0c111d; --glow:#5c78b055; --accent:#a9c0f0; }
	[data-theme='closing']  { --c1:#3b2438; --c2:#1e131d; --glow:#e8a0b866; --accent:#f0b6c2; }

	/* ---- gate (soft password screen) ---- */
	.gate {
		position: relative;
		min-height: 100svh;
		display: grid;
		place-items: center;
		padding: 2rem clamp(1.25rem, 6vw, 4rem);
		box-sizing: border-box;
	}
	.gate-card {
		position: relative;
		z-index: 4;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.85rem;
		text-align: center;
		width: min(92vw, 26rem);
	}
	.gate-eyebrow {
		margin: 0;
		font-family: 'DM Mono', ui-monospace, monospace;
		font-size: 0.7rem;
		letter-spacing: 0.28em;
		text-transform: uppercase;
		color: rgba(243, 236, 226, 0.6);
	}
	.gate-title {
		margin: 0 0 0.4rem;
		font-weight: 400;
		font-size: clamp(2.6rem, 12vw, 4.2rem);
		line-height: 1;
		letter-spacing: -0.02em;
		text-shadow: 0 0 40px var(--glow, transparent);
	}
	.gate-label {
		font-style: italic;
		font-size: 1.05rem;
		color: rgba(243, 236, 226, 0.85);
		max-width: 24ch;
	}
	.gate-input {
		width: 100%;
		box-sizing: border-box;
		margin-top: 0.3rem;
		padding: 0.85rem 1rem;
		font-family: 'DM Mono', ui-monospace, monospace;
		font-size: 1rem;
		letter-spacing: 0.15em;
		text-align: center;
		color: #f6f0e6;
		background: rgba(255, 255, 255, 0.06);
		border: 1px solid rgba(243, 236, 226, 0.25);
		border-radius: 10px;
		transition: border-color 200ms ease, background 200ms ease, transform 120ms ease;
	}
	.gate-input::placeholder { color: rgba(243, 236, 226, 0.3); }
	.gate-input:focus {
		outline: none;
		border-color: var(--accent, #e8b3a6);
		background: rgba(255, 255, 255, 0.1);
	}
	.gate-input.wrong {
		border-color: #c0272d;
		animation: nudge 380ms ease;
	}
	@keyframes nudge {
		0%, 100% { transform: translateX(0); }
		25% { transform: translateX(-7px); }
		75% { transform: translateX(7px); }
	}
	.gate-btn {
		margin-top: 0.4rem;
		padding: 0.7rem 1.6rem;
		font-family: 'DM Mono', ui-monospace, monospace;
		font-size: 0.8rem;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: #141013;
		background: var(--accent, #e8b3a6);
		border: none;
		border-radius: 999px;
		cursor: pointer;
		transition: transform 150ms ease, filter 150ms ease;
	}
	.gate-btn:hover,
	.gate-btn:focus-visible { transform: translateY(-1px); filter: brightness(1.08); outline: none; }
	.gate-error {
		margin: 0;
		font-family: 'DM Mono', ui-monospace, monospace;
		font-size: 0.75rem;
		letter-spacing: 0.08em;
		color: #e88;
	}

	/* ---- cinematic overlays ---- */
	.grain {
		position: fixed;
		inset: -50%;
		z-index: 2;
		pointer-events: none;
		opacity: 0.06;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
		animation: grain 700ms steps(3) infinite;
	}
	@keyframes grain {
		0%   { transform: translate(0, 0); }
		33%  { transform: translate(-3%, 2%); }
		66%  { transform: translate(2%, -3%); }
		100% { transform: translate(-1%, 1%); }
	}
	.vignette {
		position: fixed;
		inset: 0;
		z-index: 3;
		pointer-events: none;
		background: radial-gradient(120% 120% at 50% 50%, transparent 52%, rgba(0, 0, 0, 0.55) 100%);
	}

	/* ---- scenes ---- */
	main {
		position: relative;
		z-index: 4;
	}
	.scene {
		min-height: 100svh;
		display: grid;
		place-items: center;
		padding: 2rem clamp(1.25rem, 6vw, 4rem);
		box-sizing: border-box;
	}
	.line {
		margin: 0;
		max-width: 18ch;
		text-align: center;
		text-wrap: balance;
		font-weight: 400;
		font-size: clamp(2rem, 8.5vw, 4.2rem);
		line-height: 1.12;
		letter-spacing: -0.01em;
		font-optical-sizing: auto;
		color: #f6f0e6;
		text-shadow: 0 2px 40px rgba(0, 0, 0, 0.5);
	}

	/* base hidden state; each anim refines it */
	.scene .line,
	.scene .word {
		opacity: 0;
		transition: opacity 900ms ease, transform 900ms ease, filter 900ms ease;
	}

	/* blur — the opening breath */
	[data-anim='blur'] .line { filter: blur(16px); transform: scale(1.04); }
	[data-anim='blur'].in .line { opacity: 1; filter: blur(0); transform: none; }

	/* flicker — a nervous bulb / a guttering bonfire */
	[data-anim='flicker'] .line { color: #f3ece2; }
	[data-anim='flicker'].in .line {
		opacity: 1;
		animation: flicker 2.6s both;
		text-shadow: 0 0 18px var(--accent);
	}
	@keyframes flicker {
		0% { opacity: 0; }
		8% { opacity: 1; } 10% { opacity: 0.2; } 12% { opacity: 1; }
		20% { opacity: 0.3; } 22% { opacity: 1; }
		55% { opacity: 1; } 57% { opacity: 0.4; } 59% { opacity: 1; }
		100% { opacity: 1; }
	}

	/* rise — words lift like steam off a plate */
	[data-anim='rise'] .word { transform: translateY(40px); filter: blur(4px); }
	[data-anim='rise'].in .word {
		opacity: 1; transform: none; filter: none;
		transition-delay: calc(var(--w) * 110ms);
	}

	/* sway — a gentle settle, like a dolphin's arc */
	[data-anim='sway'] .line { transform: translateX(-40px) rotate(-2deg); }
	[data-anim='sway'].in .line { opacity: 1; transform: none; animation: sway 5s ease-in-out 1s infinite; }
	@keyframes sway {
		0%, 100% { transform: rotate(-1.2deg); }
		50% { transform: rotate(1.2deg); }
	}

	/* pulse — a disco floor breathing with the beat */
	[data-anim='pulse'] .line { transform: scale(0.82); }
	[data-anim='pulse'].in .line {
		opacity: 1; transform: none;
		animation: pulse 1.5s ease-in-out 0.5s infinite;
	}
	@keyframes pulse {
		0%, 100% { transform: scale(1); text-shadow: 0 0 20px var(--accent); }
		50% { transform: scale(1.04); text-shadow: 0 0 42px var(--accent), 0 0 72px var(--accent); }
	}

	/* flutter — butterflies, then a glow left on in the dark */
	[data-anim='flutter'] .line { transform: translateY(28px) rotate(-4deg); }
	[data-anim='flutter'].in .line {
		opacity: 1; transform: none;
		text-shadow: 0 0 22px var(--accent);
		animation: flutter 6s ease-in-out 0.9s infinite;
	}
	@keyframes flutter {
		0%, 100% { transform: translateY(0) rotate(-1.6deg); }
		50% { transform: translateY(-9px) rotate(1.6deg); }
	}

	/* climb — the line ascends into place */
	[data-anim='climb'] .line { transform: translateY(90px); clip-path: inset(0 0 100% 0); }
	[data-anim='climb'].in .line {
		opacity: 1; transform: none; clip-path: inset(0 0 0 0);
		transition-duration: 1100ms;
	}

	/* slam — heavy, decisive; the screen takes it */
	[data-anim='slam'] .line { transform: scale(1.7); font-weight: 600; letter-spacing: 0.02em; }
	[data-anim='slam'].in .line {
		opacity: 1; transform: none;
		animation: slam 620ms cubic-bezier(0.2, 1.4, 0.3, 1) both;
	}
	@keyframes slam {
		0% { transform: scale(1.7); opacity: 0; }
		60% { opacity: 1; }
		70% { transform: scale(0.96); }
		100% { transform: scale(1); }
	}
	[data-anim='slam'].in { animation: shake 500ms ease-out; }
	@keyframes shake {
		0%, 100% { transform: translate(0, 0); }
		20% { transform: translate(-6px, 3px); }
		40% { transform: translate(5px, -4px); }
		60% { transform: translate(-4px, 2px); }
		80% { transform: translate(3px, -2px); }
	}

	/* pop — costumed entrance */
	[data-anim='pop'] .line { transform: scale(0.3) rotate(-6deg); }
	[data-anim='pop'].in .line {
		opacity: 1; transform: none;
		animation: pop 720ms cubic-bezier(0.2, 1.5, 0.35, 1) both;
	}
	@keyframes pop {
		0% { transform: scale(0.3) rotate(-6deg); opacity: 0; }
		70% { transform: scale(1.08) rotate(1.5deg); opacity: 1; }
		100% { transform: scale(1) rotate(0); }
	}

	/* glitch — a brief signal wobble, then it settles */
	[data-anim='glitch'] .line { transform: translateX(-6px); }
	[data-anim='glitch'].in .line {
		opacity: 1; transform: none;
		animation: glitch 620ms ease-out both;
	}
	@keyframes glitch {
		0% { opacity: 0; transform: translateX(-6px); text-shadow: 2px 0 #d95cd6, -2px 0 #54cbb6; }
		30% { opacity: 1; transform: translateX(2px); text-shadow: 2px 0 #d95cd6, -2px 0 #54cbb6; }
		55% { transform: translateX(-1px); text-shadow: 1px 0 #d95cd6, -1px 0 #54cbb6; }
		100% { transform: none; text-shadow: 0 2px 40px rgba(0,0,0,0.5); }
	}

	/* wobble — Shin-Chan silly */
	[data-anim='wobble'] .line { transform: rotate(-8deg) scale(0.85); }
	[data-anim='wobble'].in .line {
		opacity: 1; transform: none;
		animation: wobble 900ms ease-in-out both;
	}
	@keyframes wobble {
		0% { transform: rotate(-8deg) scale(0.85); opacity: 0; }
		30% { transform: rotate(6deg) scale(1.05); opacity: 1; }
		50% { transform: rotate(-4deg) scale(0.98); }
		70% { transform: rotate(2deg) scale(1.02); }
		100% { transform: rotate(0) scale(1); }
	}

	/* whisper — ASMR: soft, slow, with a spreading ripple */
	[data-anim='whisper'] .line { filter: blur(8px); letter-spacing: 0.08em; }
	[data-anim='whisper'].in .line {
		opacity: 0.92; filter: blur(0); letter-spacing: 0.02em;
		transition-duration: 1800ms;
	}
	[data-anim='whisper'].in::after {
		content: '';
		position: absolute;
		width: 40px; height: 40px;
		border-radius: 50%;
		border: 1px solid var(--accent);
		animation: ripple 3.4s ease-out infinite;
	}
	@keyframes ripple {
		0% { transform: scale(0.4); opacity: 0.6; }
		100% { transform: scale(9); opacity: 0; }
	}

	/* type — the writer's line, word by word, with a caret */
	[data-anim='type'] .word { transform: none; }
	[data-anim='type'].in .word {
		opacity: 1;
		transition: opacity 10ms linear;
		transition-delay: calc(var(--w) * 220ms);
	}
	[data-anim='type'].in .line::after {
		content: '';
		display: inline-block;
		width: 2px;
		height: 1em;
		margin-left: 2px;
		background: var(--accent);
		vertical-align: -0.12em;
		animation: caret 900ms steps(1) infinite;
	}
	@keyframes caret { 50% { opacity: 0; } }

	/* glow — the warm sign-off */
	[data-anim='glow'] .line { transform: scale(0.9); }
	[data-anim='glow'].in .line {
		opacity: 1; transform: none;
		color: #fff;
		text-shadow: 0 0 30px var(--accent), 0 0 60px rgba(240, 182, 194, 0.4);
		transition-duration: 1400ms;
	}

	/* ---- finale ---- */
	.finale {
		gap: 1.5rem;
		grid-auto-flow: row;
		align-content: center;
	}
	.stills {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 1rem;
	}
	.still {
		margin: 0;
		padding: 0.7rem 0.7rem 2.6rem;
		background: #faf6ee;
		border-radius: 3px;
		box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
		transform: rotate(var(--r)) translateY(40px);
		opacity: 0;
		transition: opacity 1s ease, transform 1s ease;
		transition-delay: calc(var(--d) * 200ms + 200ms);
		max-width: min(78vw, 340px);
	}
	.finale.in .still { opacity: 1; transform: rotate(var(--r)); }
	.still img {
		display: block;
		width: 100%;
		height: auto;
		max-height: 62svh;
		object-fit: contain;
		border-radius: 1px;
	}
	.still figcaption {
		font-family: 'DM Mono', ui-monospace, monospace;
		font-size: 0.72rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: #6b5f52;
		text-align: center;
		padding-top: 0.7rem;
	}
	.signoff {
		margin: 0;
		font-style: italic;
		font-size: clamp(1.3rem, 5vw, 2rem);
		color: #f6f0e6;
		text-align: center;
		opacity: 0;
		transition: opacity 1s ease 700ms;
		text-shadow: 0 0 30px var(--accent);
	}
	.finale.in .signoff { opacity: 1; }

	/* ---- end credits ---- */
	.credits {
		gap: 1.5rem;
		grid-auto-flow: row;
		align-content: center;
		text-align: center;
		padding-top: 4rem;
		padding-bottom: 5rem;
	}
	.credits-head {
		margin: 0;
		font-family: 'DM Mono', ui-monospace, monospace;
		font-size: 0.72rem;
		letter-spacing: 0.24em;
		text-transform: uppercase;
		color: rgba(243, 236, 226, 0.6);
		opacity: 0;
		transition: opacity 900ms ease;
	}
	.credits.in .credits-head { opacity: 1; }
	.credits-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		max-width: 22ch;
	}
	.credits-list li {
		font-size: clamp(1.05rem, 4vw, 1.55rem);
		line-height: 1.25;
		color: #f3ece2;
		text-wrap: balance;
		opacity: 0;
		transform: translateY(14px);
		transition: opacity 650ms ease, transform 650ms ease;
	}
	.credits.in .credits-list li {
		opacity: 1;
		transform: none;
		transition-delay: calc(var(--i, 0) * 80ms);
	}
	.replay {
		font-family: 'DM Mono', ui-monospace, monospace;
		font-size: 0.75rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #f3ece2;
		background: transparent;
		border: 1px solid rgba(243, 236, 226, 0.35);
		border-radius: 999px;
		padding: 0.6rem 1.2rem;
		cursor: pointer;
		opacity: 0;
		transition: opacity 1s ease 1400ms, background 200ms ease, border-color 200ms ease;
	}
	.credits.in .replay { opacity: 1; }
	.replay:hover,
	.replay:focus-visible {
		background: rgba(243, 236, 226, 0.1);
		border-color: rgba(243, 236, 226, 0.7);
		outline: none;
	}

	/* ---- scrubber ---- */
	.scrubber {
		position: fixed;
		left: 0; right: 0; bottom: 0;
		box-sizing: border-box;
		max-width: 100%;
		z-index: 5;
		display: flex;
		align-items: center;
		gap: 0.8rem;
		padding: 0.9rem clamp(1rem, 5vw, 2.5rem) calc(0.9rem + env(safe-area-inset-bottom));
		font-family: 'DM Mono', ui-monospace, monospace;
		font-size: 0.72rem;
		letter-spacing: 0.1em;
		color: rgba(243, 236, 226, 0.75);
		background: linear-gradient(to top, rgba(0, 0, 0, 0.55), transparent);
	}
	.tc { font-variant-numeric: tabular-nums; flex-shrink: 0; white-space: nowrap; }
	.track {
		flex: 1;
		min-width: 0;
		height: 2px;
		background: rgba(243, 236, 226, 0.2);
		border-radius: 2px;
		overflow: hidden;
	}
	.fill {
		display: block;
		height: 100%;
		background: var(--accent, #f3ece2);
		transition: background 1200ms ease;
	}

	/* ---- scroll hint ---- */
	.hint {
		position: fixed;
		left: 50%;
		bottom: 3.2rem;
		transform: translateX(-50%);
		z-index: 5;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.3rem;
		font-family: 'DM Mono', ui-monospace, monospace;
		font-size: 0.7rem;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: rgba(243, 236, 226, 0.7);
		transition: opacity 600ms ease;
	}
	.hint.gone { opacity: 0; pointer-events: none; }
	.arrow { animation: bob 1.6s ease-in-out infinite; }
	@keyframes bob {
		0%, 100% { transform: translateY(0); }
		50% { transform: translateY(6px); }
	}

	/* ---- reduced motion: keep it a calm fade ---- */
	@media (prefers-reduced-motion: reduce) {
		:global(html) { scroll-behavior: auto; }
		.grain, .arrow { animation: none; }
		.fx { display: none; }
		.scene .line,
		.scene .word,
		.still,
		.signoff,
		.credits-head,
		.credits-list li,
		.replay {
			transition: opacity 500ms ease !important;
			transform: none !important;
			filter: none !important;
			clip-path: none !important;
			animation: none !important;
		}
		.scene.in .line,
		.scene.in .word { opacity: 1 !important; }
		[data-anim='whisper'].in::after { display: none; }
		[data-anim='type'].in .line::after { display: none; }
	}
</style>
