/**
 * Mundus Novus — The 3D Engine
 *
 * Orb → Language → Seed (lagniappe) → Hatch → Customize → Submit → Membrane.
 * Three.js r128 + GSAP 3.12 (both from CDN), Web Audio API for the living sound.
 */
(function () {
	'use strict';

	var CFG = window.MN_CONFIG || {};
	var ASSETS = CFG.assets || {
		orb: 'https://thepkfarms.com/wp-content/uploads/2026/04/IMG_5328.png',
		seed: 'https://thepkfarms.com/wp-content/uploads/2026/04/seed.glb',
		top_egg: 'https://thepkfarms.com/wp-content/uploads/2026/04/top_egg.glb',
		egg_support: 'https://thepkfarms.com/wp-content/uploads/2026/04/egg_support.glb',
		btm_egg: 'https://thepkfarms.com/wp-content/uploads/2026/04/btm_egg.glb',
		nexus: 'https://thepkfarms.com/wp-content/uploads/2026/04/Apollo_Genesis.glb',
		membrane: 'https://thepkfarms.com/wp-content/uploads/2026/04/membrane.glb',
		globe: 'https://thepkfarms.com/wp-content/uploads/2026/04/MundusNovous_globe.glb'
	};
	var REST = (CFG.restUrl || '/wp-json/mn/v1').replace(/\/$/, '');
	var NONCE = CFG.nonce || '';

	/* ------------------------------------------------------------------ *
	 * THE LAWS
	 *
	 * Everything in this universe derives from these constants. Change a
	 * law and the whole organism changes with it — placement, growth,
	 * breath, and voice are one system, not separate effects.
	 *
	 *  Placement — the membrane is not a sphere. It is an infinite FLAT
	 *              tiling — cells reproducing outward, ring by ring, each
	 *              ring φ times further out and φ² times more populous
	 *              than the last (surface area scales with r²). What
	 *              makes it look like a sphere bulging on screen is a
	 *              single conformal map, the inverse stereographic
	 *              projection: a flat point (x, y) lands on the unit
	 *              sphere at
	 *                  d = x² + y²
	 *                  ( 2x/(d+1), 2y/(d+1), (d-1)/(d+1) )
	 *              (the inverse of P(x,y,z) = (x/(1-z), y/(1-z))). The
	 *              origin maps to the genesis pole; as flat radius grows
	 *              without bound the image creeps toward the far pole but
	 *              never arrives — the boundary of the flat plane IS
	 *              infinity, exactly as in the Poincaré disk. Tiles near
	 *              that boundary render smaller for free, because the
	 *              projection's own conformal scale factor 2/(d+1) is
	 *              what shrinks them — nothing is faked.
	 *  Growth    — shell 0 holds 144 cells (a Fibonacci number). Each next
	 *              shell is φ times further out (in the flat plane) and
	 *              holds φ² times more. The tiling can reproduce forever
	 *              without crowding; there is always another ring.
	 *  Cells     — every position in the tiling exists whether or not
	 *              anyone has claimed it. A cell starts blank (dormant
	 *              membrane tissue). It differentiates — becomes solid —
	 *              only when a visitor decorates and submits a Nexus into
	 *              it. The organism is made of one cell at a time.
	 *  Breath    — one frequency animates every living thing, including
	 *              the audio drone. The world inhales as one body.
	 *  Voice     — color IS sound: hue maps onto two octaves above the
	 *              root tone, so every palette is also a chord.
	 * ------------------------------------------------------------------ */
	var LAWS = {
		PHI: (1 + Math.sqrt(5)) / 2,
		GOLDEN_ANGLE: Math.PI * (3 - Math.sqrt(5)),
		SHELL_SEED_CAPACITY: 144,
		FLAT_BASE_RADIUS: 0.16,
		DISPLAY_RADIUS: 20,
		BREATH_HZ: 0.22,
		BREATH_DEPTH: 0.035,
		BASE_FREQUENCY: 110
	};

	/* ------------------------------------------------------------------ *
	 * Translations
	 * ------------------------------------------------------------------ */
	var LANGUAGES = [
		{ code: 'en', label: 'English' },
		{ code: 'es', label: 'Español' },
		{ code: 'fr', label: 'Français' },
		{ code: 'de', label: 'Deutsch' },
		{ code: 'pt', label: 'Português' },
		{ code: 'it', label: 'Italiano' },
		{ code: 'ja', label: '日本語' },
		{ code: 'zh', label: '中文' }
	];

	var I18N = {
		en: { lagniappe: 'Thank you… here is your lagniappe gift.', hint: 'Touch the Seed to wake it.', touchOrb: 'Touch the Orb', touchSeed: 'Touch the Seed', shape: 'Shape your Nexus', primary: 'Primary color', secondary: 'Secondary color', texture: 'Texture', upload: 'Upload your own', voice: 'Voice', submit: 'Give it to the world', partOf: 'You are part of the organism', celebration: 'Your Nexus now lives on the membrane, forever. The universe is {n} souls strong.', explore: 'Explore the membrane', pending: 'Your Nexus was received. A caretaker will place it on the membrane soon.' },
		es: { lagniappe: 'Gracias… aquí está tu regalo, tu lagniappe.', hint: 'Toca la Semilla para despertarla.', touchOrb: 'Toca el Orbe', touchSeed: 'Toca la Semilla', shape: 'Da forma a tu Nexus', primary: 'Color primario', secondary: 'Color secundario', texture: 'Textura', upload: 'Sube la tuya', voice: 'Voz', submit: 'Entrégalo al mundo', partOf: 'Eres parte del organismo', celebration: 'Tu Nexus ahora vive en la membrana, para siempre. El universo tiene {n} almas.', explore: 'Explora la membrana', pending: 'Tu Nexus fue recibido. Un guardián lo colocará en la membrana pronto.' },
		fr: { lagniappe: 'Merci… voici votre cadeau, votre lagniappe.', hint: 'Touchez la Graine pour l’éveiller.', touchOrb: 'Touchez l’Orbe', touchSeed: 'Touchez la Graine', shape: 'Façonnez votre Nexus', primary: 'Couleur primaire', secondary: 'Couleur secondaire', texture: 'Texture', upload: 'Téléversez la vôtre', voice: 'Voix', submit: 'Offrez-le au monde', partOf: 'Vous faites partie de l’organisme', celebration: 'Votre Nexus vit désormais sur la membrane, pour toujours. L’univers compte {n} âmes.', explore: 'Explorer la membrane', pending: 'Votre Nexus a été reçu. Un gardien le placera bientôt sur la membrane.' },
		de: { lagniappe: 'Danke… hier ist dein Lagniappe-Geschenk.', hint: 'Berühre den Samen, um ihn zu wecken.', touchOrb: 'Berühre die Kugel', touchSeed: 'Berühre den Samen', shape: 'Forme deinen Nexus', primary: 'Primärfarbe', secondary: 'Sekundärfarbe', texture: 'Textur', upload: 'Eigene hochladen', voice: 'Stimme', submit: 'Schenke es der Welt', partOf: 'Du bist Teil des Organismus', celebration: 'Dein Nexus lebt jetzt für immer auf der Membran. Das Universum zählt {n} Seelen.', explore: 'Membran erkunden', pending: 'Dein Nexus wurde empfangen. Ein Hüter platziert ihn bald auf der Membran.' },
		pt: { lagniappe: 'Obrigado… aqui está o seu presente, seu lagniappe.', hint: 'Toque na Semente para acordá-la.', touchOrb: 'Toque no Orbe', touchSeed: 'Toque na Semente', shape: 'Molde o seu Nexus', primary: 'Cor primária', secondary: 'Cor secundária', texture: 'Textura', upload: 'Envie a sua', voice: 'Voz', submit: 'Entregue ao mundo', partOf: 'Você faz parte do organismo', celebration: 'Seu Nexus agora vive na membrana, para sempre. O universo tem {n} almas.', explore: 'Explorar a membrana', pending: 'Seu Nexus foi recebido. Um guardião o colocará na membrana em breve.' },
		it: { lagniappe: 'Grazie… ecco il tuo regalo, la tua lagniappe.', hint: 'Tocca il Seme per svegliarlo.', touchOrb: 'Tocca la Sfera', touchSeed: 'Tocca il Seme', shape: 'Dai forma al tuo Nexus', primary: 'Colore primario', secondary: 'Colore secondario', texture: 'Texture', upload: 'Carica la tua', voice: 'Voce', submit: 'Donalo al mondo', partOf: 'Sei parte dell’organismo', celebration: 'Il tuo Nexus ora vive sulla membrana, per sempre. L’universo conta {n} anime.', explore: 'Esplora la membrana', pending: 'Il tuo Nexus è stato ricevuto. Un custode lo collocherà presto sulla membrana.' },
		ja: { lagniappe: 'ありがとう… これはあなたへの贈り物、ラニャップです。', hint: '種に触れて目覚めさせてください。', touchOrb: 'オーブに触れる', touchSeed: '種に触れる', shape: 'あなたのネクサスを形づくる', primary: 'メインカラー', secondary: 'サブカラー', texture: 'テクスチャ', upload: '画像をアップロード', voice: '音色', submit: '世界へ贈る', partOf: 'あなたは生命体の一部です', celebration: 'あなたのネクサスは永遠に膜の上で生き続けます。宇宙には {n} の魂が宿っています。', explore: '膜を探索する', pending: 'ネクサスを受け取りました。まもなく膜に配置されます。' },
		zh: { lagniappe: '谢谢… 这是给你的礼物，你的 lagniappe。', hint: '触摸种子来唤醒它。', touchOrb: '触摸光球', touchSeed: '触摸种子', shape: '塑造你的 Nexus', primary: '主色', secondary: '辅色', texture: '纹理', upload: '上传你自己的', voice: '音色', submit: '献给世界', partOf: '你已成为生命体的一部分', celebration: '你的 Nexus 将永远活在薄膜之上。宇宙已有 {n} 个灵魂。', explore: '探索薄膜', pending: '已收到你的 Nexus。守护者很快会将它放置到薄膜上。' }
	};

	var INSTRUMENTS = [
		{ key: 'piano', label: '🎹', wave: 'triangle' },
		{ key: 'crystal', label: '💠', wave: 'sine' },
		{ key: 'strings', label: '🎻', wave: 'sawtooth' },
		{ key: 'bells', label: '🔔', wave: 'sine' },
		{ key: 'synth', label: '🌊', wave: 'square' }
	];

	var TEXTURES = ['none', 'nebula', 'cells', 'waves', 'crackle', 'stardust'];

	var REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	/* ------------------------------------------------------------------ *
	 * Visitor memory — localStorage with cookie fallback
	 * ------------------------------------------------------------------ */
	var Memory = {
		KEY: 'mn_visitor',
		data: null,
		load: function () {
			var raw = null;
			try { raw = window.localStorage.getItem(this.KEY); } catch (e) {}
			if (!raw) {
				var m = document.cookie.match(/(?:^|;\s*)mn_visitor=([^;]*)/);
				if (m) { try { raw = decodeURIComponent(m[1]); } catch (e) {} }
			}
			try { this.data = raw ? JSON.parse(raw) : null; } catch (e) { this.data = null; }
			if (!this.data || !this.data.id) {
				this.data = { id: 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10), lang: '', visits: 0, nexuses: [] };
			}
			this.data.visits += 1;
			this.save();
			return this.data;
		},
		save: function () {
			var raw = JSON.stringify(this.data);
			try { window.localStorage.setItem(this.KEY, raw); } catch (e) {}
			try {
				document.cookie = 'mn_visitor=' + encodeURIComponent(raw) + ';path=/;max-age=' + 60 * 60 * 24 * 365 + ';SameSite=Lax';
			} catch (e) {}
		}
	};

	/* ------------------------------------------------------------------ *
	 * REST helper
	 * ------------------------------------------------------------------ */
	function api(path, method, body) {
		var opts = {
			method: method || 'GET',
			headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': NONCE }
		};
		if (body) { opts.body = JSON.stringify(body); }
		return fetch(REST + path, opts).then(function (r) {
			if (!r.ok) { return r.json().catch(function () { return {}; }).then(function (j) { throw j; }); }
			return r.json();
		});
	}

	/* ------------------------------------------------------------------ *
	 * Audio engine — color becomes sound
	 * ------------------------------------------------------------------ */
	var Audio = {
		ctx: null, master: null, droneOsc: null, droneOsc2: null, droneGain: null,
		wave: 'triangle', started: false,

		start: function () {
			if (this.started) { return; }
			var AC = window.AudioContext || window.webkitAudioContext;
			if (!AC) { return; }
			this.ctx = new AC();
			this.master = this.ctx.createGain();
			this.master.gain.value = 0.12;
			this.master.connect(this.ctx.destination);

			this.droneGain = this.ctx.createGain();
			this.droneGain.gain.value = 0.35;
			this.droneGain.connect(this.master);

			// The Law of Breath applies to sound too: a slow LFO makes the
			// drone swell and recede in the same rhythm as everything else.
			var lfo = this.ctx.createOscillator();
			lfo.frequency.value = LAWS.BREATH_HZ;
			var lfoGain = this.ctx.createGain();
			lfoGain.gain.value = 0.1;
			lfo.connect(lfoGain);
			lfoGain.connect(this.droneGain.gain);
			lfo.start();

			this.droneOsc = this.ctx.createOscillator();
			this.droneOsc.type = 'sine';
			this.droneOsc.frequency.value = LAWS.BASE_FREQUENCY;
			this.droneOsc.connect(this.droneGain);
			this.droneOsc.start();

			// A slightly detuned partner voice makes the drone feel alive.
			this.droneOsc2 = this.ctx.createOscillator();
			this.droneOsc2.type = 'sine';
			this.droneOsc2.frequency.value = LAWS.BASE_FREQUENCY * 1.006;
			var g2 = this.ctx.createGain();
			g2.gain.value = 0.18;
			g2.connect(this.master);
			this.droneOsc2.connect(g2);
			this.droneOsc2.start();

			this.started = true;
		},

		resume: function () {
			if (this.ctx && this.ctx.state === 'suspended') { this.ctx.resume(); }
		},

		/** The Law of Voice: hue (0–360) maps onto two octaves above the root tone. */
		hueToFrequency: function (hue) {
			return LAWS.BASE_FREQUENCY * Math.pow(2, (hue % 360) / 180);
		},

		setColor: function (hexColor) {
			if (!this.started) { return; }
			var hue = hexToHsl(hexColor).h;
			var f = this.hueToFrequency(hue);
			var now = this.ctx.currentTime;
			this.droneOsc.frequency.cancelScheduledValues(now);
			this.droneOsc.frequency.linearRampToValueAtTime(f, now + 0.25);
			this.droneOsc2.frequency.cancelScheduledValues(now);
			this.droneOsc2.frequency.linearRampToValueAtTime(f * 1.006, now + 0.25);
		},

		setInstrument: function (waveType) {
			this.wave = waveType;
			if (this.droneOsc) { this.droneOsc.type = waveType === 'square' ? 'triangle' : waveType; }
		},

		ping: function (freq, duration, volume) {
			if (!this.started) { return; }
			var t = this.ctx.currentTime;
			var osc = this.ctx.createOscillator();
			var gain = this.ctx.createGain();
			osc.type = this.wave;
			osc.frequency.value = freq;
			gain.gain.setValueAtTime(0.0001, t);
			gain.gain.exponentialRampToValueAtTime(volume || 0.25, t + 0.02);
			gain.gain.exponentialRampToValueAtTime(0.0001, t + (duration || 0.6));
			osc.connect(gain);
			gain.connect(this.master);
			osc.start(t);
			osc.stop(t + (duration || 0.6) + 0.05);
		},

		/** Celebration: a rising major arpeggio rooted on the chosen hue. */
		arpeggio: function (hexColor) {
			if (!this.started) { return; }
			var root = this.hueToFrequency(hexToHsl(hexColor).h);
			var ratios = [1, 1.25, 1.5, 2, 2.5, 3, 4];
			var self = this;
			ratios.forEach(function (r, i) {
				setTimeout(function () { self.ping(root * r, 0.9, 0.3); }, i * 110);
			});
		},

		crack: function () {
			if (!this.started) { return; }
			// A short filtered noise burst — the shell giving way.
			var t = this.ctx.currentTime;
			var len = Math.floor(this.ctx.sampleRate * 0.4);
			var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
			var d = buf.getChannelData(0);
			for (var i = 0; i < len; i++) { d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2); }
			var src = this.ctx.createBufferSource();
			src.buffer = buf;
			var filter = this.ctx.createBiquadFilter();
			filter.type = 'bandpass';
			filter.frequency.value = 900;
			var gain = this.ctx.createGain();
			gain.gain.value = 0.5;
			src.connect(filter); filter.connect(gain); gain.connect(this.master);
			src.start(t);
		}
	};

	/* ------------------------------------------------------------------ *
	 * Color helpers
	 * ------------------------------------------------------------------ */
	function hexToHsl(hex) {
		var c = new THREE.Color(hex);
		var hsl = { h: 0, s: 0, l: 0 };
		c.getHSL(hsl);
		return { h: hsl.h * 360, s: hsl.s, l: hsl.l };
	}

	/* ------------------------------------------------------------------ *
	 * Procedural textures — painted on canvas, no external files needed
	 * ------------------------------------------------------------------ */
	function makeTexture(key, primary, secondary) {
		if (key === 'none') { return null; }
		var size = 256;
		var cv = document.createElement('canvas');
		cv.width = cv.height = size;
		var ctx = cv.getContext('2d');
		ctx.fillStyle = primary;
		ctx.fillRect(0, 0, size, size);
		ctx.fillStyle = secondary;
		var i, x, y, r;

		if (key === 'nebula') {
			for (i = 0; i < 60; i++) {
				x = Math.random() * size; y = Math.random() * size; r = 8 + Math.random() * 40;
				var grd = ctx.createRadialGradient(x, y, 0, x, y, r);
				grd.addColorStop(0, secondary);
				grd.addColorStop(1, 'rgba(0,0,0,0)');
				ctx.fillStyle = grd;
				ctx.fillRect(x - r, y - r, r * 2, r * 2);
			}
		} else if (key === 'cells') {
			for (i = 0; i < 40; i++) {
				x = Math.random() * size; y = Math.random() * size; r = 6 + Math.random() * 18;
				ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
				ctx.globalAlpha = 0.5 + Math.random() * 0.5;
				ctx.fill();
			}
			ctx.globalAlpha = 1;
		} else if (key === 'waves') {
			ctx.strokeStyle = secondary;
			ctx.lineWidth = 4;
			for (var row = 0; row < size; row += 16) {
				ctx.beginPath();
				for (x = 0; x <= size; x += 4) {
					y = row + Math.sin(x / 18 + row) * 6;
					if (x === 0) { ctx.moveTo(x, y); } else { ctx.lineTo(x, y); }
				}
				ctx.stroke();
			}
		} else if (key === 'crackle') {
			ctx.strokeStyle = secondary;
			ctx.lineWidth = 2;
			for (i = 0; i < 30; i++) {
				x = Math.random() * size; y = Math.random() * size;
				ctx.beginPath(); ctx.moveTo(x, y);
				for (var seg = 0; seg < 6; seg++) {
					x += (Math.random() - 0.5) * 60; y += (Math.random() - 0.5) * 60;
					ctx.lineTo(x, y);
				}
				ctx.stroke();
			}
		} else if (key === 'stardust') {
			for (i = 0; i < 400; i++) {
				ctx.globalAlpha = Math.random();
				ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
			}
			ctx.globalAlpha = 1;
		} else if (key === 'membraneCell') {
			// Internal only (not offered in the visitor's texture picker): the
			// interlocking swirl-and-eye motif of dormant membrane tissue,
			// after the Escher reptile tessellation and the carved sphere.
			ctx.strokeStyle = secondary;
			ctx.lineWidth = 3;
			for (i = 0; i < 6; i++) {
				var cx = 40 + (i % 3) * 90;
				var cy = 55 + Math.floor(i / 3) * 130;
				ctx.beginPath();
				ctx.moveTo(cx - 32, cy);
				ctx.quadraticCurveTo(cx, cy - 38, cx + 32, cy);
				ctx.quadraticCurveTo(cx, cy + 38, cx - 32, cy);
				ctx.stroke();
				ctx.globalAlpha = 0.65;
				ctx.beginPath();
				ctx.arc(cx, cy, 6, 0, Math.PI * 2);
				ctx.fill();
				ctx.globalAlpha = 1;
			}
		}

		var tex = new THREE.CanvasTexture(cv);
		tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
		return tex;
	}

	/* ------------------------------------------------------------------ *
	 * The flat tiling, and the projection that makes it look like a
	 * sphere — see THE LAWS above for the reasoning.
	 * ------------------------------------------------------------------ */

	/** Fibonacci-number shell capacities: 144, 377, 987, 2584, … */
	function shellCapacity(shell) {
		return shell === 0
			? LAWS.SHELL_SEED_CAPACITY
			: Math.round(LAWS.SHELL_SEED_CAPACITY * Math.pow(LAWS.PHI * LAWS.PHI, shell));
	}

	/** How far shell k sits from the genesis point, on the flat plane. */
	function shellFlatRadius(shell) {
		return LAWS.FLAT_BASE_RADIUS * Math.pow(LAWS.PHI, shell);
	}

	/**
	 * The Law of Growth. A global membrane index resolves to a shell of
	 * the fractal: shell k sits at flat radius FLAT_BASE_RADIUS·φᵏ and
	 * holds 144·φ²ᵏ cells. When a shell fills, the next ring begins —
	 * recursion without end, always more flat plane left to fill.
	 */
	function shellForIndex(index) {
		var shell = 0;
		var start = 0;
		var capacity = shellCapacity(0);
		while (index >= start + capacity) {
			start += capacity;
			shell += 1;
			capacity = shellCapacity(shell);
		}
		return { shell: shell, localIndex: index - start, capacity: capacity };
	}

	/**
	 * Inverse stereographic projection — the exact inverse of
	 * P(x,y,z) = (x/(1-z), y/(1-z)). Takes a point on the infinite flat
	 * plane and returns where it lands on the unit sphere. This is the
	 * entire trick: the tiling math below never leaves the flat plane;
	 * only this one conformal map bends it into the illusion of a globe.
	 * The return also carries the local conformal scale factor 2/(d+1),
	 * which is exactly how much smaller a flat shape of fixed size
	 * appears once projected here — real shrinkage, not a fudge.
	 */
	function inverseStereographic(x, y) {
		var d = x * x + y * y;
		var denom = d + 1;
		return {
			point: new THREE.Vector3(2 * x / denom, 2 * y / denom, (d - 1) / denom),
			scale: 2 / denom
		};
	}

	/** A cell's coordinate on the flat plane, before projection. */
	function cellFlatCoord(shell, localIndex) {
		// A tiny deterministic wobble keeps a shell's ring from reading as
		// a perfect, mechanical circle, without introducing randomness —
		// every visitor's browser must compute the exact same layout.
		var wobble = 1 + 0.04 * Math.sin(localIndex * 2.399963);
		var r = shellFlatRadius(shell) * wobble;
		var theta = LAWS.GOLDEN_ANGLE * localIndex;
		return { x: r * Math.cos(theta), y: r * Math.sin(theta) };
	}

	/** Where a cell actually renders: sphere position, outward normal, scale. */
	function cellSpherePoint(shell, localIndex) {
		var flat = cellFlatCoord(shell, localIndex);
		var proj = inverseStereographic(flat.x, flat.y);
		var normal = proj.point; // already unit length — a property of this projection
		return {
			position: normal.clone().multiplyScalar(LAWS.DISPLAY_RADIUS),
			normal: normal,
			scale: proj.scale
		};
	}

	/* ------------------------------------------------------------------ *
	 * Membrane tissue — every cell rendered as one small tile in the
	 * tangent plane at its projected point, sized by the projection's own
	 * conformal scale factor. All blank cells across all active shells are
	 * merged into a single BufferGeometry (one draw call, however many
	 * thousand cells exist) — only claimed cells get individual meshes.
	 * ------------------------------------------------------------------ */
	var MAX_BLANK_SHELL = 9; // safety cap so a runaway population can't stall the main thread
	var shellTileSizeCache = {};

	/**
	 * A tile's world-space half-size, grounded in reality rather than
	 * assumed: measure the actual distance between two neighboring cells
	 * in this shell (after projection) and size tiles to roughly fill
	 * that gap. This is what makes cells read as an interlocking mosaic
	 * instead of a blurred ring near the genesis pole, and shrink
	 * correctly on their own near the far boundary — no separate
	 * conformal-factor bookkeeping required.
	 */
	function shellTileHalfSize(shell) {
		if (shellTileSizeCache[shell] !== undefined) { return shellTileSizeCache[shell]; }
		var a = cellSpherePoint(shell, 0).position;
		var b = cellSpherePoint(shell, 1).position;
		var size = Math.max(0.04, a.distanceTo(b) * 0.42);
		shellTileSizeCache[shell] = size;
		return size;
	}

	var TILE_UVS = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]; // matches the a,b,c,a,c,e winding below

	function appendTileQuad(positions, normals, uvs, offset, point, normal, halfSize) {
		var uvOffset = (offset / 3) * 2;
		var up = Math.abs(normal.y) < 0.99 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
		var tangentU = new THREE.Vector3().crossVectors(up, normal).normalize().multiplyScalar(halfSize);
		var tangentV = new THREE.Vector3().crossVectors(normal, tangentU).normalize().multiplyScalar(halfSize);
		var a = point.clone().sub(tangentU).sub(tangentV);
		var b = point.clone().add(tangentU).sub(tangentV);
		var c = point.clone().add(tangentU).add(tangentV);
		var e = point.clone().sub(tangentU).add(tangentV);
		var verts = [a, b, c, a, c, e];
		for (var i = 0; i < 6; i++) {
			positions[offset + i * 3] = verts[i].x;
			positions[offset + i * 3 + 1] = verts[i].y;
			positions[offset + i * 3 + 2] = verts[i].z;
			normals[offset + i * 3] = normal.x;
			normals[offset + i * 3 + 1] = normal.y;
			normals[offset + i * 3 + 2] = normal.z;
			uvs[uvOffset + i * 2] = TILE_UVS[i * 2];
			uvs[uvOffset + i * 2 + 1] = TILE_UVS[i * 2 + 1];
		}
		return offset + 18;
	}

	function buildBlankTileGeometry(maxShell) {
		maxShell = Math.min(maxShell, MAX_BLANK_SHELL);
		var totalCells = 0;
		var k;
		for (k = 0; k <= maxShell; k++) { totalCells += shellCapacity(k); }

		var positions = new Float32Array(totalCells * 18);
		var normals = new Float32Array(totalCells * 18);
		var uvs = new Float32Array(totalCells * 12);
		var offset = 0;

		for (k = 0; k <= maxShell; k++) {
			var capacity = shellCapacity(k);
			var halfSize = shellTileHalfSize(k);
			for (var j = 0; j < capacity; j++) {
				var cell = cellSpherePoint(k, j);
				offset = appendTileQuad(positions, normals, uvs, offset, cell.position, cell.normal, halfSize);
			}
		}

		var geo = new THREE.BufferGeometry();
		geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
		geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
		geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
		return geo;
	}

	/** Dormant tissue: translucent, muted, undifferentiated — until claimed. */
	function makeBlankCellMaterial() {
		var tex = makeTexture('membraneCell', '#1b2438', '#3d5978');
		return new THREE.MeshStandardMaterial({
			color: 0x28324a,
			map: tex,
			transparent: true,
			opacity: 0.5,
			roughness: 0.8,
			metalness: 0.05,
			emissive: 0x14202f,
			emissiveIntensity: 0.25
		});
	}

	/* ==================================================================== *
	 * THE APP
	 * ==================================================================== */
	var App = {
		state: 'loading', // loading → orb → language → seed → hatching → customize → submitting → celebration → membrane
		lang: 'en',
		visitor: null,

		scene: null, camera: null, renderer: null, clock: null,
		raycaster: null, pointer: null, gltfLoader: null,

		orb: null, orbLight: null, seed: null, seedParts: {}, nucleus: null,
		membraneGroup: null, membraneShell: null, membraneHeart: null, blankMaterial: null, stars: null,
		particles: null, particleVelocities: null,

		userChoices: {
			color_primary: '#6C5CE7',
			color_secondary: '#00B894',
			roughness: 0.3,
			metalness: 0.5,
			emissive: 0.4,
			transparency: 0,
			texture_key: 'none',
			instrument: 'piano'
		},
		uploadedTexture: null,
		membraneData: { count: 0, radius: 12, nexuses: [] },

		el: {},

		/* ------------------------------------------------- boot -------- */
		init: function () {
			var ids = ['mn-container', 'mn-canvas', 'mn-ui', 'mn-announcer', 'mn-action', 'mn-loader',
				'mn-language', 'mn-lang-grid', 'mn-lagniappe', 'mn-lagniappe-text', 'mn-lagniappe-hint',
				'mn-tool', 'mn-color-primary', 'mn-color-secondary', 'mn-texture-grid', 'mn-texture-upload',
				'mn-roughness', 'mn-metalness', 'mn-emissive', 'mn-transparency', 'mn-instrument-row',
				'mn-submit', 'mn-celebration', 'mn-celebration-text', 'mn-explore'];
			var self = this;
			ids.forEach(function (id) { self.el[id] = document.getElementById(id); });
			if (!this.el['mn-canvas']) { return; }

			this.visitor = Memory.load();
			if (this.visitor.lang && I18N[this.visitor.lang]) { this.lang = this.visitor.lang; }

			this.setupScene();
			this.buildStars();
			this.buildOrb();
			this.buildLanguageButtons();
			this.buildTextureButtons();
			this.buildInstrumentButtons();
			this.bindEvents();

			// Warm the membrane data early; the geometry loads lazily.
			api('/membrane').then(function (data) { self.membraneData = data; }).catch(function () {});

			this.setState('orb');
			this.animate();
		},

		t: function (key) {
			var pack = I18N[this.lang] || I18N.en;
			return pack[key] || I18N.en[key] || key;
		},

		announce: function (text) {
			if (this.el['mn-announcer']) { this.el['mn-announcer'].textContent = text; }
		},

		/* ------------------------------------------------- scene ------- */
		setupScene: function () {
			var canvas = this.el['mn-canvas'];
			try {
				this.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
			} catch (e) {
				throw new Error('WebGL is not available in this browser or device, so the 3D world cannot render');
			}
			var isMobile = /Mobi|Android/i.test(navigator.userAgent);
			this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
			this.renderer.setSize(window.innerWidth, window.innerHeight);
			this.renderer.outputEncoding = THREE.sRGBEncoding;

			this.scene = new THREE.Scene();
			this.scene.background = new THREE.Color(0x050510);
			this.scene.fog = new THREE.FogExp2(0x050510, 0.018);

			this.camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 400);
			this.camera.position.set(0, 0, 10);

			this.scene.add(new THREE.AmbientLight(0x334, 1.2));
			var key = new THREE.DirectionalLight(0xffffff, 0.9);
			key.position.set(5, 8, 6);
			this.scene.add(key);
			var rim = new THREE.DirectionalLight(0x6c5ce7, 0.5);
			rim.position.set(-6, -3, -5);
			this.scene.add(rim);

			this.clock = new THREE.Clock();
			this.raycaster = new THREE.Raycaster();
			this.pointer = new THREE.Vector2();
			this.gltfLoader = (typeof THREE.GLTFLoader === 'function') ? new THREE.GLTFLoader() : null;
		},

		buildStars: function () {
			var count = 1200;
			var geo = new THREE.BufferGeometry();
			var pos = new Float32Array(count * 3);
			for (var i = 0; i < count; i++) {
				var v = new THREE.Vector3().randomDirection ? new THREE.Vector3().randomDirection() : null;
				var theta = Math.random() * Math.PI * 2;
				var phi = Math.acos(2 * Math.random() - 1);
				var r = 60 + Math.random() * 120;
				pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
				pos[i * 3 + 1] = r * Math.cos(phi);
				pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
			}
			geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
			var mat = new THREE.PointsMaterial({ color: 0x8899cc, size: 0.35, sizeAttenuation: true, transparent: true, opacity: 0.8 });
			this.stars = new THREE.Points(geo, mat);
			this.scene.add(this.stars);
		},

		/* ------------------------------------------------- the orb ----- */
		buildOrb: function () {
			var orbGeo = new THREE.IcosahedronGeometry(2.5, 2);
			var orbMat = new THREE.MeshPhysicalMaterial({
				color: 0x4ECDC4,
				emissive: 0x4ECDC4,
				emissiveIntensity: 0.3,
				roughness: 0.1,
				metalness: 0.1,
				transparent: true,
				opacity: 0.95
			});
			this.orb = new THREE.Mesh(orbGeo, orbMat);
			this.orb.name = 'orb';

			// Try to dress the orb in its real skin (the provided PNG).
			var self = this;
			new THREE.TextureLoader().load(ASSETS.orb, function (tex) {
				tex.encoding = THREE.sRGBEncoding;
				orbMat.map = tex;
				orbMat.color.set(0xffffff);
				orbMat.needsUpdate = true;
			}, undefined, function () { /* procedural look stands on its own */ });

			// Inner heart — a smaller, brighter core.
			var core = new THREE.Mesh(
				new THREE.IcosahedronGeometry(1.4, 1),
				new THREE.MeshBasicMaterial({ color: 0x9fe8e2, transparent: true, opacity: 0.35 })
			);
			this.orb.add(core);

			this.orbLight = new THREE.PointLight(0x4ECDC4, 1.4, 30);
			this.orb.add(this.orbLight);

			this.scene.add(this.orb);
			this.hideVeil();
		},

		hideVeil: function () {
			var veil = this.el['mn-loader'];
			if (!veil) { return; }
			gsap.to(veil, { opacity: 0, duration: 0.8, onComplete: function () { veil.classList.add('mn-hidden'); } });
		},

		/* -------------------------------------------- UI construction -- */
		buildLanguageButtons: function () {
			var grid = this.el['mn-lang-grid'];
			var self = this;
			LANGUAGES.forEach(function (l) {
				var btn = document.createElement('button');
				btn.type = 'button';
				btn.className = 'mn-lang-btn';
				btn.textContent = l.label;
				btn.setAttribute('lang', l.code);
				btn.addEventListener('click', function () { self.chooseLanguage(l.code); });
				grid.appendChild(btn);
			});
		},

		buildTextureButtons: function () {
			var grid = this.el['mn-texture-grid'];
			var self = this;
			TEXTURES.forEach(function (key, i) {
				var btn = document.createElement('button');
				btn.type = 'button';
				btn.className = 'mn-texture-btn' + (i === 0 ? ' mn-selected' : '');
				btn.dataset.texture = key;
				btn.setAttribute('role', 'radio');
				btn.setAttribute('aria-checked', i === 0 ? 'true' : 'false');
				btn.setAttribute('aria-label', 'Texture: ' + key);
				btn.textContent = key === 'none' ? '∅' : '';
				if (key !== 'none') {
					var preview = makeTexture(key, '#3a3a55', '#8f7df0');
					btn.style.backgroundImage = 'url(' + preview.image.toDataURL() + ')';
				}
				btn.addEventListener('click', function () {
					self.uploadedTexture = null;
					self.selectTexture(key, btn);
				});
				grid.appendChild(btn);
			});
		},

		selectTexture: function (key, btn) {
			this.userChoices.texture_key = key;
			var all = this.el['mn-texture-grid'].querySelectorAll('.mn-texture-btn');
			all.forEach(function (b) {
				b.classList.remove('mn-selected');
				b.setAttribute('aria-checked', 'false');
			});
			if (btn) { btn.classList.add('mn-selected'); btn.setAttribute('aria-checked', 'true'); }
			this.applyMaterial();
		},

		buildInstrumentButtons: function () {
			var row = this.el['mn-instrument-row'];
			var self = this;
			INSTRUMENTS.forEach(function (inst, i) {
				var btn = document.createElement('button');
				btn.type = 'button';
				btn.className = 'mn-instrument-btn' + (i === 0 ? ' mn-selected' : '');
				btn.setAttribute('role', 'radio');
				btn.setAttribute('aria-checked', i === 0 ? 'true' : 'false');
				btn.setAttribute('aria-label', 'Instrument: ' + inst.key);
				btn.innerHTML = inst.label + '<span>' + inst.key + '</span>';
				btn.addEventListener('click', function () {
					self.userChoices.instrument = inst.key;
					Audio.setInstrument(inst.wave);
					Audio.ping(Audio.hueToFrequency(hexToHsl(self.userChoices.color_primary).h) * 2, 0.5, 0.25);
					row.querySelectorAll('.mn-instrument-btn').forEach(function (b) {
						b.classList.remove('mn-selected');
						b.setAttribute('aria-checked', 'false');
					});
					btn.classList.add('mn-selected');
					btn.setAttribute('aria-checked', 'true');
				});
				row.appendChild(btn);
			});
		},

		/* -------------------------------------------- interaction ------ */
		bindEvents: function () {
			var self = this;
			var canvas = this.el['mn-canvas'];

			canvas.addEventListener('pointerdown', function (e) {
				self.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
				self.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
				self.handleTap(true);
			});
			canvas.addEventListener('pointermove', function (e) {
				self.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
				self.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
				self.handleTap(false);
			});

			// Keyboard / screen-reader path: the action button mirrors the tap.
			this.el['mn-action'].addEventListener('click', function () { self.primaryAction(); });

			this.el['mn-color-primary'].addEventListener('input', function (e) {
				self.userChoices.color_primary = e.target.value;
				self.applyMaterial();
				Audio.setColor(e.target.value);
			});
			this.el['mn-color-secondary'].addEventListener('input', function (e) {
				self.userChoices.color_secondary = e.target.value;
				self.applyMaterial();
			});

			['roughness', 'metalness', 'emissive', 'transparency'].forEach(function (prop) {
				self.el['mn-' + prop].addEventListener('input', function (e) {
					self.userChoices[prop] = parseFloat(e.target.value);
					self.applyMaterial();
				});
			});

			this.el['mn-texture-upload'].addEventListener('change', function (e) {
				var file = e.target.files && e.target.files[0];
				if (!file || !/^image\//.test(file.type)) { return; }
				var reader = new FileReader();
				reader.onload = function (ev) {
					new THREE.TextureLoader().load(ev.target.result, function (tex) {
						tex.encoding = THREE.sRGBEncoding;
						self.uploadedTexture = tex;
						self.selectTexture('upload', null);
					});
				};
				reader.readAsDataURL(file);
			});

			this.el['mn-submit'].addEventListener('click', function () { self.submitNexus(); });
			this.el['mn-explore'].addEventListener('click', function () { self.enterMembraneView(); });

			window.addEventListener('resize', function () {
				self.camera.aspect = window.innerWidth / window.innerHeight;
				self.camera.updateProjectionMatrix();
				self.renderer.setSize(window.innerWidth, window.innerHeight);
			});
		},

		handleTap: function (isClick) {
			var target = null;
			if (this.state === 'orb' && this.orb) { target = this.orb; }
			if (this.state === 'seed' && this.seed) { target = this.seed; }
			if (!target) {
				if (isClick) { Audio.start(); Audio.resume(); }
				return;
			}
			this.raycaster.setFromCamera(this.pointer, this.camera);
			var hits = this.raycaster.intersectObject(target, true);
			this.el['mn-canvas'].style.cursor = hits.length ? 'pointer' : 'default';
			if (isClick) {
				Audio.start();
				Audio.resume();
				if (hits.length) { this.primaryAction(); }
			}
		},

		primaryAction: function () {
			Audio.start();
			Audio.resume();
			if (this.state === 'orb') { this.setState('language'); }
			else if (this.state === 'seed') { this.hatch(); }
		},

		/* -------------------------------------------- state machine ---- */
		setState: function (next) {
			this.state = next;
			var el = this.el;
			var show = function (node) { node.classList.remove('mn-hidden'); gsap.fromTo(node, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }); };
			var hide = function (node) { node.classList.add('mn-hidden'); };

			[el['mn-language'], el['mn-lagniappe'], el['mn-tool'], el['mn-celebration']].forEach(hide);
			el['mn-action'].classList.add('mn-hidden');

			if (next === 'orb') {
				el['mn-action'].textContent = this.t('touchOrb');
				el['mn-action'].classList.remove('mn-hidden');
				this.announce('A glowing orb floats before you. Activate it to begin.');
			} else if (next === 'language') {
				show(el['mn-language']);
				var first = el['mn-lang-grid'].querySelector('button');
				if (first) { first.focus(); }
				this.announce('Choose your language.');
			} else if (next === 'seed') {
				show(el['mn-lagniappe']);
				el['mn-lagniappe-text'].textContent = this.t('lagniappe');
				el['mn-lagniappe-hint'].textContent = this.t('hint');
				el['mn-action'].textContent = this.t('touchSeed');
				el['mn-action'].classList.remove('mn-hidden');
				this.announce(this.t('lagniappe') + ' ' + this.t('hint'));
			} else if (next === 'customize') {
				document.getElementById('mn-tool-title').textContent = this.t('shape');
				document.getElementById('mn-lbl-primary').textContent = this.t('primary');
				document.getElementById('mn-lbl-secondary').textContent = this.t('secondary');
				document.getElementById('mn-lbl-texture').textContent = this.t('texture');
				document.getElementById('mn-lbl-upload').textContent = this.t('upload');
				document.getElementById('mn-lbl-instrument').textContent = this.t('voice');
				el['mn-submit'].textContent = this.t('submit');
				show(el['mn-tool']);
				this.announce(this.t('shape'));
			} else if (next === 'celebration') {
				document.getElementById('mn-celebration-title').textContent = this.t('partOf');
				el['mn-explore'].textContent = this.t('explore');
				show(el['mn-celebration']);
				el['mn-explore'].focus();
			}
		},

		/* -------------------------------------------- step 1 → 2 ------- */
		chooseLanguage: function (code) {
			this.lang = code;
			this.visitor.lang = code;
			Memory.save();

			api('/visitor', 'POST', { visitor_id: this.visitor.id, language: code }).catch(function () {});

			this.el['mn-language'].classList.add('mn-hidden');
			Audio.ping(440, 0.5, 0.2);
			this.morphOrbToSeed();
		},

		morphOrbToSeed: function () {
			var self = this;
			this.buildSeed(function () {
				self.seed.scale.set(0.001, 0.001, 0.001);
				self.scene.add(self.seed);

				var tl = gsap.timeline({ onComplete: function () { self.setState('seed'); } });
				tl.to(self.orb.scale, { x: 0.001, y: 0.001, z: 0.001, duration: REDUCED_MOTION ? 0.2 : 1.1, ease: 'power3.in' })
					.to(self.orb.rotation, { y: '+=6.283', duration: REDUCED_MOTION ? 0.2 : 1.1, ease: 'power2.in' }, '<')
					.add(function () { self.scene.remove(self.orb); })
					.to(self.seed.scale, { x: 1, y: 1, z: 1, duration: REDUCED_MOTION ? 0.2 : 1.4, ease: 'elastic.out(1, 0.55)' });
			});
		},

		/* -------------------------------------------- the seed --------- */
		buildSeed: function (done) {
			var self = this;
			this.seed = new THREE.Group();
			this.seed.name = 'seed';

			var shellMat = new THREE.MeshPhysicalMaterial({
				color: 0xEDE7DB, roughness: 0.35, metalness: 0.15,
				emissive: 0x4ECDC4, emissiveIntensity: 0.08
			});
			var glowMat = new THREE.MeshPhysicalMaterial({
				color: 0xFFF6D8, emissive: 0xFFD97A, emissiveIntensity: 0.6,
				roughness: 0.2, metalness: 0
			});

			// Procedural fallback pieces (sphere halves + torus ring + core),
			// swapped for the real GLB parts when each one loads.
			var topGeo = new THREE.SphereGeometry(1.6, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2);
			topGeo.scale(1, 1.25, 1);
			var top = new THREE.Mesh(topGeo, shellMat);
			top.position.y = 0.2;

			var btmGeo = new THREE.SphereGeometry(1.6, 32, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
			btmGeo.scale(1, 1.25, 1);
			var btm = new THREE.Mesh(btmGeo, shellMat.clone());
			btm.position.y = -0.2;

			var support = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.08, 12, 48), shellMat.clone());
			support.rotation.x = Math.PI / 2;

			var inner = new THREE.Mesh(new THREE.SphereGeometry(1.05, 24, 18), glowMat);

			var seedLight = new THREE.PointLight(0xFFD97A, 0.8, 18);
			this.seed.add(top, btm, support, inner, seedLight);
			this.seedParts = { top: top, btm: btm, support: support, inner: inner, light: seedLight };

			// Upgrade with the real GLB parts, lazily and independently.
			var swaps = [
				{ url: ASSETS.top_egg, key: 'top', y: 0.2 },
				{ url: ASSETS.btm_egg, key: 'btm', y: -0.2 },
				{ url: ASSETS.egg_support, key: 'support', y: 0 },
				{ url: ASSETS.seed, key: 'inner', y: 0 }
			];
			if (this.gltfLoader) {
				swaps.forEach(function (part) {
					self.gltfLoader.load(part.url, function (gltf) {
						var obj = gltf.scene;
						normalizeScale(obj, part.key === 'inner' ? 1.9 : 3.2);
						obj.position.y = part.y;
						var old = self.seedParts[part.key];
						if (old && old.parent === self.seed) {
							self.seed.remove(old);
							self.seed.add(obj);
							self.seedParts[part.key] = obj;
						}
					}, undefined, function () { /* keep the procedural piece */ });
				});
			}

			done();
		},

		/* -------------------------------------------- step 3: hatch ---- */
		hatch: function () {
			if (this.state !== 'seed') { return; }
			this.state = 'hatching';
			this.el['mn-lagniappe'].classList.add('mn-hidden');
			this.el['mn-action'].classList.add('mn-hidden');
			this.announce('The seed is hatching. Light pours out.');

			var self = this;
			Audio.crack();

			this.buildNucleus(function () {
				self.nucleus.scale.set(0.001, 0.001, 0.001);
				self.scene.add(self.nucleus);

				var burst = new THREE.PointLight(0xFFFFFF, 0, 40);
				self.scene.add(burst);

				var d = REDUCED_MOTION ? 0.25 : 1;
				var tl = gsap.timeline({
					onComplete: function () {
						self.scene.remove(self.seed);
						self.scene.remove(burst);
						self.seed = null;
						self.setState('customize');
						self.applyMaterial();
						Audio.setColor(self.userChoices.color_primary);
					}
				});

				// The shell trembles…
				tl.to(self.seed.rotation, { z: 0.06, yoyo: true, repeat: 5, duration: 0.08 * d })
					// …cracks open — the halves fly apart…
					.to(self.seedParts.top.position, { y: 4.5, duration: 1.2 * d, ease: 'power3.out' })
					.to(self.seedParts.top.rotation, { x: 0.9, z: 0.5, duration: 1.2 * d, ease: 'power2.out' }, '<')
					.to(self.seedParts.btm.position, { y: -4, duration: 1.2 * d, ease: 'power3.out' }, '<')
					.to(self.seedParts.btm.rotation, { x: -0.7, z: -0.4, duration: 1.2 * d }, '<')
					.to(self.seedParts.support.position, { y: -5, duration: 1 * d, ease: 'power2.in' }, '<')
					// …light bursts out…
					.to(burst, { intensity: 6, duration: 0.3 * d, ease: 'power4.out' }, '<0.15')
					.add(function () { self.spawnParticles(0xFFE9A8, 220, 0.16); Audio.arpeggio('#FFD97A'); }, '<')
					.to(burst, { intensity: 0.6, duration: 1.4 * d, ease: 'power2.out' })
					// …and the nucleus is born.
					.to(self.nucleus.scale, { x: 1, y: 1, z: 1, duration: 1.6 * d, ease: 'elastic.out(1, 0.5)' }, '-=1.2')
					.to(self.camera.position, { z: 8, duration: 1.2 * d, ease: 'power2.inOut' }, '<')
					// fade the spent shell
					.to({}, {
						duration: 0.6 * d,
						onUpdate: function () {
							self.seed.traverse(function (o) {
								if (o.isMesh && o.material) {
									o.material.transparent = true;
									o.material.opacity = Math.max(0, (o.material.opacity === undefined ? 1 : o.material.opacity) - 0.08);
								}
							});
						}
					}, '-=1.4');
			});
		},

		/* -------------------------------------------- the nucleus ------ */
		buildNucleus: function (done) {
			var self = this;
			var group = new THREE.Group();
			group.name = 'nucleus';

			var mat = new THREE.MeshPhysicalMaterial({
				color: new THREE.Color(this.userChoices.color_primary),
				emissive: new THREE.Color(this.userChoices.color_primary),
				emissiveIntensity: this.userChoices.emissive,
				roughness: this.userChoices.roughness,
				metalness: this.userChoices.metalness,
				transparent: true,
				opacity: 1
			});

			// Procedural placeholder: a living octahedron heart.
			var placeholder = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 1), mat);
			group.add(placeholder);
			group.userData.paintable = [placeholder];

			var halo = new THREE.PointLight(this.userChoices.color_primary, 1.2, 20);
			group.add(halo);
			group.userData.halo = halo;

			this.nucleus = group;

			if (this.gltfLoader) {
				this.gltfLoader.load(ASSETS.nexus, function (gltf) {
					var obj = gltf.scene;
					normalizeScale(obj, 3);
					var paintable = [];
					obj.traverse(function (o) {
						if (o.isMesh) {
							o.material = mat.clone();
							paintable.push(o);
						}
					});
					group.remove(placeholder);
					group.add(obj);
					group.userData.paintable = paintable;
					self.applyMaterial();
				}, undefined, function () { /* octahedron heart remains */ });
			}

			done();
		},

		/* -------------------------------------- step 4: live material -- */
		applyMaterial: function () {
			if (!this.nucleus || !this.nucleus.userData.paintable) { return; }
			var c = this.userChoices;
			var tex = null;
			if (c.texture_key === 'upload' && this.uploadedTexture) {
				tex = this.uploadedTexture;
			} else if (c.texture_key !== 'none' && c.texture_key !== 'upload') {
				tex = makeTexture(c.texture_key, c.color_primary, c.color_secondary);
			}

			this.nucleus.userData.paintable.forEach(function (mesh) {
				var m = mesh.material;
				m.color.set(tex ? '#ffffff' : c.color_primary);
				m.emissive.set(c.color_secondary);
				m.emissiveIntensity = c.emissive;
				m.roughness = c.roughness;
				m.metalness = c.metalness;
				m.opacity = 1 - c.transparency;
				m.transparent = true;
				m.map = tex;
				m.needsUpdate = true;
			});

			if (this.nucleus.userData.halo) {
				this.nucleus.userData.halo.color.set(c.color_primary);
			}
		},

		/* -------------------------------------- step 5: submission ----- */
		submitNexus: function () {
			if (this.state !== 'customize') { return; }
			this.state = 'submitting';
			var self = this;
			var btn = this.el['mn-submit'];
			btn.disabled = true;

			var index = this.membraneData.count || 0;
			var s = shellForIndex(index);
			var cell = cellSpherePoint(s.shell, s.localIndex);
			cell.shell = s.shell;

			var payload = {
				visitor_id: this.visitor.id,
				language: this.lang,
				color_primary: this.userChoices.color_primary,
				color_secondary: this.userChoices.color_secondary,
				roughness: this.userChoices.roughness,
				metalness: this.userChoices.metalness,
				emissive: this.userChoices.emissive,
				transparency: this.userChoices.transparency,
				texture_key: this.userChoices.texture_key,
				instrument: this.userChoices.instrument,
				position: { x: cell.position.x, y: cell.position.y, z: cell.position.z }
			};

			api('/nexus', 'POST', payload).then(function (res) {
				btn.disabled = false;
				self.visitor.nexuses.push(res.id);
				Memory.save();
				self.el['mn-tool'].classList.add('mn-hidden');
				self.travelToMembrane(cell, res);
			}).catch(function (err) {
				btn.disabled = false;
				self.state = 'customize';
				self.announce((err && err.message) || 'The membrane did not answer. Try again.');
				gsap.fromTo(btn, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(2, 0.3)' });
			});
		},

		travelToMembrane: function (cell, result) {
			var self = this;
			var d = REDUCED_MOTION ? 0.3 : 1;
			var viewDist = LAWS.DISPLAY_RADIUS * 2.2;
			var targetPos = cell.position;
			var targetScale = (shellTileHalfSize(cell.shell) * 1.3) / 0.55;

			this.buildMembrane(function () {
				var tl = gsap.timeline({
					onComplete: function () {
						self.celebrate(result);
					}
				});

				// The membrane fades in around us…
				self.membraneGroup.visible = true;
				tl.to(self.camera.position, { z: viewDist, y: viewDist * 0.15, duration: 2 * d, ease: 'power2.inOut' })
					// …and the newborn Nexus flies home, into its own cell.
					.to(self.nucleus.position, { x: targetPos.x, y: targetPos.y, z: targetPos.z, duration: 2.2 * d, ease: 'power3.inOut' }, '<0.3')
					.to(self.nucleus.scale, { x: targetScale, y: targetScale, z: targetScale, duration: 2.2 * d, ease: 'power2.inOut' }, '<')
					.to(self.nucleus.rotation, { y: '+=9.42', duration: 2.2 * d, ease: 'power2.inOut' }, '<')
					.add(function () {
						self.nucleus.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cell.normal);
						self.spawnParticles(new THREE.Color(self.userChoices.color_primary).getHex(), 300, 0.2, targetPos);
						Audio.arpeggio(self.userChoices.color_primary);
					})
					// The organism differentiates one more cell — a ripple across the tissue.
					.to(self.membraneGroup.scale, { x: 1.02, y: 1.02, z: 1.02, duration: 0.8 * d, yoyo: true, repeat: 1, ease: 'sine.inOut' });
			});
		},

		celebrate: function (result) {
			var approved = result && result.status === 'approved';
			var total = result ? result.total_nexuses : this.membraneData.count + 1;
			this.el['mn-celebration-text'].textContent = approved
				? this.t('celebration').replace('{n}', total)
				: this.t('pending');
			this.setState('celebration');
			this.state = 'celebration';
			this.announce(this.t('partOf'));
		},

		enterMembraneView: function () {
			this.state = 'membrane';
			this.el['mn-celebration'].classList.add('mn-hidden');
			var viewDist = LAWS.DISPLAY_RADIUS * 2.8;
			gsap.to(this.camera.position, { z: viewDist, y: viewDist * 0.24, duration: REDUCED_MOTION ? 0.3 : 2, ease: 'power2.inOut' });
			this.announce('You are drifting around the membrane. Every cell is either dormant tissue or a soul who arrived.');
		},

		/* -------------------------------------------- the membrane ----- */
		buildMembrane: function (done) {
			if (this.membraneGroup) { done(); return; }
			var self = this;
			this.membraneGroup = new THREE.Group();
			this.membraneGroup.visible = false;
			this.scene.add(this.membraneGroup);

			api('/membrane').then(function (data) {
				self.membraneData = data;
				self.populateMembrane(data);
				done();
			}).catch(function () {
				self.populateMembrane(self.membraneData);
				done();
			});
		},

		populateMembrane: function (data) {
			var count = Math.max(data.nexuses.length, 1);
			var outermost = shellForIndex(count - 1);
			var self = this;
			// One ring of visible blank tissue always waits beyond the
			// frontier — the organism is always already making room.
			var maxBlankShell = outermost.shell + 1;

			// The membrane tissue itself: every cell that could exist at this
			// stage of growth, in one merged mesh (a single draw call no
			// matter how many thousand cells are dormant). See THE LAWS.
			this.blankMaterial = makeBlankCellMaterial();
			var blankMesh = new THREE.Mesh(buildBlankTileGeometry(maxBlankShell), this.blankMaterial);
			this.membraneGroup.add(blankMesh);
			this.membraneShell = blankMesh;

			if (this.gltfLoader) {
				this.gltfLoader.load(ASSETS.membrane, function (gltf) {
					var obj = gltf.scene;
					normalizeScale(obj, LAWS.DISPLAY_RADIUS * 2.3);
					obj.traverse(function (o) {
						if (o.isMesh) {
							o.material.transparent = true;
							o.material.opacity = 0.1;
						}
					});
					self.membraneGroup.add(obj);
				}, undefined, function () {});

				// The heart of the organism: the Mundus Novus globe, turning
				// slowly at the genesis pole the whole tissue grows from.
				this.gltfLoader.load(ASSETS.globe, function (gltf) {
					var obj = gltf.scene;
					normalizeScale(obj, LAWS.DISPLAY_RADIUS * 0.28);
					obj.userData.isHeart = true;
					obj.userData.baseScale = obj.scale.x;
					self.membraneGroup.add(obj);
					if (self.membraneHeart) { self.membraneGroup.remove(self.membraneHeart); }
					self.membraneHeart = obj;
				}, undefined, function () {});
			}

			// Procedural heart until (or in case) the globe arrives.
			var heart = new THREE.Mesh(
				new THREE.IcosahedronGeometry(LAWS.DISPLAY_RADIUS * 0.12, 2),
				new THREE.MeshPhysicalMaterial({
					color: 0x4ECDC4, emissive: 0x4ECDC4, emissiveIntensity: 0.7,
					roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.9
				})
			);
			heart.userData.isHeart = true;
			heart.userData.baseScale = 1;
			this.membraneHeart = heart;
			this.membraneGroup.add(heart);
			this.membraneGroup.add(new THREE.PointLight(0x4ECDC4, 1.1, LAWS.DISPLAY_RADIUS * 3));

			// Every soul: a cell that has differentiated. Position is never
			// trusted from storage — it is always recomputed from the index,
			// so every visitor's browser renders the identical membrane.
			var geo = new THREE.OctahedronGeometry(0.55, 0);
			data.nexuses.forEach(function (nx, i) {
				var globalIndex = nx.membrane_index != null ? nx.membrane_index : i;
				var s = shellForIndex(globalIndex);
				var cell = cellSpherePoint(s.shell, s.localIndex);
				var mat = new THREE.MeshPhysicalMaterial({
					color: new THREE.Color(nx.color_primary || '#6C5CE7'),
					emissive: new THREE.Color(nx.color_secondary || nx.color_primary || '#00B894'),
					emissiveIntensity: nx.emissive != null ? nx.emissive : 0.4,
					roughness: nx.roughness != null ? nx.roughness : 0.3,
					metalness: nx.metalness != null ? nx.metalness : 0.5,
					transparent: true,
					opacity: 1 - (nx.transparency || 0)
				});
				var mesh = new THREE.Mesh(geo, mat);
				mesh.position.copy(cell.position);
				mesh.userData.baseScale = (shellTileHalfSize(s.shell) * 1.3) / 0.55;
				mesh.scale.setScalar(mesh.userData.baseScale);
				mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cell.normal);
				mesh.userData.phase = Math.random() * Math.PI * 2;
				self.membraneGroup.add(mesh);
			});
		},

		/* -------------------------------------------- particles -------- */
		spawnParticles: function (colorHex, count, size, origin) {
			if (this.particles) { this.scene.remove(this.particles); }
			origin = origin || new THREE.Vector3(0, 0, 0);
			var geo = new THREE.BufferGeometry();
			var pos = new Float32Array(count * 3);
			this.particleVelocities = new Float32Array(count * 3);
			for (var i = 0; i < count; i++) {
				pos[i * 3] = origin.x; pos[i * 3 + 1] = origin.y; pos[i * 3 + 2] = origin.z;
				var theta = Math.random() * Math.PI * 2;
				var phi = Math.acos(2 * Math.random() - 1);
				var speed = 0.06 + Math.random() * 0.18;
				this.particleVelocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
				this.particleVelocities[i * 3 + 1] = Math.cos(phi) * speed;
				this.particleVelocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
			}
			geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
			var mat = new THREE.PointsMaterial({ color: colorHex, size: size, transparent: true, opacity: 1 });
			this.particles = new THREE.Points(geo, mat);
			this.scene.add(this.particles);

			var self = this;
			gsap.to(mat, {
				opacity: 0, duration: REDUCED_MOTION ? 0.4 : 2.4, ease: 'power1.out',
				onComplete: function () {
					if (self.particles) { self.scene.remove(self.particles); self.particles = null; }
				}
			});
		},

		/* -------------------------------------------- the heartbeat ---- */
		animate: function () {
			var self = this;
			requestAnimationFrame(function () { self.animate(); });

			var t = this.clock.getElapsedTime();
			// The Law of Breath: one rhythm for every living thing.
			var breathe = 1 + Math.sin(2 * Math.PI * LAWS.BREATH_HZ * t) * LAWS.BREATH_DEPTH;

			if (this.orb && this.orb.parent) {
				if (this.state === 'orb') { this.orb.scale.setScalar(breathe * 1); }
				this.orb.rotation.y += 0.004;
				this.orb.rotation.x = Math.sin(t * 0.4) * 0.1;
				this.orb.position.y = Math.sin(t * 0.9) * 0.25;
				if (this.orbLight) { this.orbLight.intensity = 1.2 + Math.sin(t * 2.2) * 0.5; }
			}

			if (this.seed && this.state === 'seed') {
				this.seed.scale.setScalar(breathe);
				this.seed.rotation.y += 0.003;
				this.seed.position.y = Math.sin(t * 0.8) * 0.2;
				if (this.seedParts.light) { this.seedParts.light.intensity = 0.8 + Math.sin(t * 3) * 0.3; }
			}

			if (this.nucleus && (this.state === 'customize' || this.state === 'hatching')) {
				this.nucleus.rotation.y += 0.005;
				this.nucleus.position.y = Math.sin(t * 0.7) * 0.15;
				if (this.state === 'customize') { this.nucleus.scale.setScalar(breathe); }
			}

			if (this.membraneGroup && this.membraneGroup.visible) {
				// The camera rises off-axis during travel/explore tweens;
				// keep it aimed at the organism's center every frame.
				this.camera.lookAt(0, 0, 0);
				this.membraneGroup.rotation.y += 0.0008;
				var pulse = 1 + (breathe - 1) * 0.3;
				if (this.membraneShell) { this.membraneShell.scale.setScalar(pulse); }
				if (this.blankMaterial) { this.blankMaterial.emissiveIntensity = 0.2 + Math.sin(2 * Math.PI * LAWS.BREATH_HZ * t) * 0.08; }
				if (this.membraneHeart) {
					this.membraneHeart.rotation.y -= 0.0016;
					this.membraneHeart.scale.setScalar((this.membraneHeart.userData.baseScale || 1) * breathe);
				}
				this.membraneGroup.children.forEach(function (child) {
					if (child.isMesh && child.userData.phase !== undefined) {
						child.rotation.y += 0.01;
						var base = child.userData.baseScale || 1;
						child.scale.setScalar(base * (1 + Math.sin(t * 1.6 + child.userData.phase) * 0.12));
					}
				});
			}

			if (this.stars) { this.stars.rotation.y += 0.0002; }

			if (this.particles) {
				var arr = this.particles.geometry.attributes.position.array;
				for (var i = 0; i < arr.length; i += 3) {
					arr[i] += this.particleVelocities[i];
					arr[i + 1] += this.particleVelocities[i + 1];
					arr[i + 2] += this.particleVelocities[i + 2];
				}
				this.particles.geometry.attributes.position.needsUpdate = true;
			}

			this.renderer.render(this.scene, this.camera);
		}
	};

	/** Uniformly scale an object so its largest dimension equals `target`. */
	function normalizeScale(obj, target) {
		var box = new THREE.Box3().setFromObject(obj);
		var size = new THREE.Vector3();
		box.getSize(size);
		var max = Math.max(size.x, size.y, size.z);
		if (max > 0) { obj.scale.multiplyScalar(target / max); }
		box.setFromObject(obj);
		var center = new THREE.Vector3();
		box.getCenter(center);
		obj.position.sub(center);
	}

	/* ==================================================================== *
	 * BOOTSTRAP — the Law of Healing applied to the code itself.
	 *
	 * If an optimizer, combiner, or blocker kept Three.js / GSAP from
	 * loading in order, fetch them ourselves. If that also fails, tell the
	 * visitor plainly instead of leaving an eternal loading veil.
	 * ==================================================================== */
	var CDN = {
		three: 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
		gltf: 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js',
		gsap: 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js'
	};

	function loadScript(src, done) {
		var s = document.createElement('script');
		s.src = src;
		s.async = false;
		s.onload = function () { done(true); };
		s.onerror = function () { done(false); };
		document.head.appendChild(s);
	}

	function showFatal(message) {
		var veil = document.getElementById('mn-loader');
		if (!veil) { return; }
		veil.classList.remove('mn-hidden');
		veil.style.opacity = '1';
		veil.innerHTML =
			'<div class="mn-loader-orb" style="animation:none;filter:grayscale(0.7);"></div>' +
			'<p style="max-width:420px;text-align:center;text-transform:none;letter-spacing:normal;font-size:0.95rem;line-height:1.6;">' +
			message + '</p>';
		var live = document.getElementById('mn-announcer');
		if (live) { live.textContent = message; }
	}

	function ensureLibraries(done) {
		var steps = [];
		if (typeof THREE === 'undefined') { steps.push(CDN.three); }

		function loadChain(list, i) {
			if (i >= list.length) {
				// THREE may have just arrived; GLTFLoader and GSAP next.
				var rest = [];
				if (typeof THREE !== 'undefined' && typeof THREE.GLTFLoader !== 'function') { rest.push(CDN.gltf); }
				if (typeof gsap === 'undefined') { rest.push(CDN.gsap); }
				if (!rest.length) { return done(); }
				var pending = rest.length;
				rest.forEach(function (src) {
					loadScript(src, function () {
						pending -= 1;
						if (pending === 0) { done(); }
					});
				});
				return;
			}
			loadScript(list[i], function () { loadChain(list, i + 1); });
		}
		loadChain(steps, 0);
	}

	function start() {
		ensureLibraries(function () {
			if (typeof THREE === 'undefined' || typeof gsap === 'undefined') {
				showFatal(
					'The universe could not wake: a required library (' +
					(typeof THREE === 'undefined' ? 'Three.js' : 'GSAP') +
					') was blocked from loading. If you run a caching or optimization plugin ' +
					'(e.g. SiteGround Speed Optimizer), exclude this page from JavaScript ' +
					'combining/deferring and reload.'
				);
				return;
			}
			try {
				App.init();
			} catch (e) {
				showFatal('The universe could not wake: ' + (e && e.message ? e.message : 'unexpected error') + '.');
				if (window.console && console.error) { console.error('Mundus Novus init failed:', e); }
			}
		});

		// Watchdog: if nothing has claimed the stage after 20 s, say why.
		setTimeout(function () {
			if (App.state === 'loading') {
				showFatal(
					'The universe is taking unusually long to wake. Check the browser console ' +
					'for blocked scripts, and make sure this page is excluded from JavaScript ' +
					'optimization in your caching plugin.'
				);
			}
		}, 20000);
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', start);
	} else {
		start();
	}
})();
