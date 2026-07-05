# Nexus
Site<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Mundus Novus — Peaceful Kingdom Farms</title>
    <style>
        body { margin:0; overflow:hidden; background:#050508; font-family:'Courier New', monospace; color:#f0f3f5; }
        #ui { position:absolute; top:0; left:0; width:100%; height:100%; pointer-events:none; z-index:20; }
        #welcome { position:absolute; top:18%; left:50%; transform:translateX(-50%); font-size:2.4rem; text-align:center; text-shadow:0 0 40px gold; animation:glow 4s infinite alternate; }
        @keyframes glow { from {opacity:0.8;} to {opacity:1;} }
        .lang-container { position:absolute; top:42%; left:50%; transform:translate(-50%,-50%); display:flex; flex-wrap:wrap; gap:12px; justify-content:center; pointer-events:auto; }
        .lang-btn { padding:14px 32px; background:rgba(255,215,0,0.18); border:2px solid gold; border-radius:50px; color:white; cursor:pointer; transition:all 0.4s; font-size:1.1rem; }
        .lang-btn:hover { background:gold; color:#111; transform:scale(1.1); }
        #orb-hint { position:absolute; bottom:30px; left:50%; transform:translateX(-50%); opacity:0.7; font-size:0.95rem; }
    </style>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r134/three.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/three@0.134.0/examples/js/loaders/GLTFLoader.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/tween.js/18.6.4/tween.umd.js"></script>
</head>
<body>
    <div id="ui">
        <div id="welcome">You are welcome to the Peaceful Kingdom Farms</div>
        <div class="lang-container" id="lang-container"></div>
        <div id="orb-hint">Michael’s Orb awaits • WASD + Mouse to fly • Click to paint</div>
    </div>

    <script>
        // ============== CORE SETUP ==============
        let scene, camera, renderer, clock;
        let models = {};
        let paintingMeshes = [];
        let currentEmotion = 'Calm';
        let audioContext, audioListener;
        let isPainting = false;
        let velocity = new THREE.Vector3();
        let move = {forward:false, backward:false, left:false, right:false, up:false, down:false};

        const ASSETS = {
            apollo: 'https://thepkfarms.com/wp-content/uploads/2026/04/Apollo_Genesis.glb',
            membrane: 'https://thepkfarms.com/wp-content/uploads/2026/05/Mundus_Novus_Membrane.glb',
            seed: 'https://thepkfarms.com/wp-content/uploads/2026/04/seed.glb',
            btm_egg: 'https://thepkfarms.com/wp-content/uploads/2026/04/btm_egg.glb',
            egg_support: 'https://thepkfarms.com/wp-content/uploads/2026/04/egg_support.glb',
            top_egg: 'https://thepkfarms.com/wp-content/uploads/2026/04/top_egg.glb'
        };

        function init() {
            clock = new THREE.Clock();
            scene = new THREE.Scene();
            scene.fog = new THREE.FogExp2(0x110022, 0.012);

            camera = new THREE.PerspectiveCamera(62, window.innerWidth/window.innerHeight, 0.1, 200);
            camera.position.set(0, 8, 25);

            renderer = new THREE.WebGLRenderer({antialias:true});
            renderer.setSize(window.innerWidth, window.innerHeight);
            renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
            document.body.appendChild(renderer.domElement);

            // Lights
            scene.add(new THREE.AmbientLight(0xffffff, 0.6));
            const sun = new THREE.DirectionalLight(0xffeecc, 1.4);
            sun.position.set(15, 30, 20);
            scene.add(sun);

            initSpatialAudio();
            loadAssets();
            createLanguageUI();
            setupControls();

            window.addEventListener('resize', () => {
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(window.innerWidth, window.innerHeight);
            });

            animate();
        }

        function initSpatialAudio() {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            audioListener = audioContext.listener;
        }

        async function loadAssets() {
            const loader = new THREE.GLTFLoader();
            for (let [key, url] of Object.entries(ASSETS)) {
                loader.load(url, gltf => {
                    const m = gltf.scene;
                    models[key] = m;
                    scene.add(m);
                    if (key === 'apollo') m.position.set(0, 12, -40);
                    if (key === 'seed') m.position.set(0, 3, 0);
                });
            }
        }

        function createLanguageUI() {
            const langs = ['English','Español','Français','Deutsch','Português'];
            const container = document.getElementById('lang-container');
            langs.forEach(l => {
                const btn = document.createElement('div');
                btn.className = 'lang-btn';
                btn.textContent = l;
                btn.onclick = () => startRitual();
                container.appendChild(btn);
            });
        }

        function startRitual() {
            document.getElementById('welcome').style.opacity = 0;
            document.getElementById('lang-container').style.opacity = 0;
            setTimeout(() => initSpatialAudio(), 600);
        }

        function setupControls() {
            document.addEventListener('keydown', e => {
                if (e.key === 'w') move.forward = true;
                if (e.key === 's') move.backward = true;
                if (e.key === 'a') move.left = true;
                if (e.key === 'd') move.right = true;
                if (e.key === ' ') move.up = true;
                if (e.key === 'Shift') move.down = true;
            });
            document.addEventListener('keyup', e => {
                if (e.key === 'w') move.forward = false;
                // ... similar for others
            });

            // Painting
            renderer.domElement.addEventListener('mousedown', () => isPainting = true);
            renderer.domElement.addEventListener('mouseup', () => isPainting = false);
            renderer.domElement.addEventListener('mousemove', onPaint);
        }

        function onPaint(e) {
            if (!isPainting) return;
            const mouse = new THREE.Vector2(
                (e.clientX / window.innerWidth) * 2 - 1,
                -(e.clientY / window.innerHeight) * 2 + 1
            );
            // Raycast and add stroke (simplified)
            const stroke = new THREE.Mesh(new THREE.SphereGeometry(0.3, 6, 6), new THREE.MeshBasicMaterial({color:0xffaa77}));
            stroke.position.set(mouse.x*10, 5 + Math.random()*4, -10);
            scene.add(stroke);
            paintingMeshes.push(stroke);
        }

        function animate() {
            requestAnimationFrame(animate);
            const delta = clock.getDelta();
            TWEEN.update();

            // Flight
            const speed = 25 * delta;
            if (move.forward) camera.translateZ(-speed);
            if (move.backward) camera.translateZ(speed);
            if (move.left) camera.translateX(-speed);
            if (move.right) camera.translateX(speed);
            if (move.up) camera.position.y += speed;
            if (move.down) camera.position.y -= speed;

            // Sync listener
            if (audioListener) {
                audioListener.positionX.value = camera.position.x;
                audioListener.positionY.value = camera.position.y;
                audioListener.positionZ.value = camera.position.z;
            }

            // Gentle animations
            if (models.apollo) models.apollo.rotation.y += 0.003;

            renderer.render(scene, camera);
        }

        init();
    </script>
</body>
</html>

