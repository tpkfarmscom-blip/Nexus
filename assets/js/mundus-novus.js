/**
 * Mundus Novus - 3D Interactive Experience
 * Peaceful Kingdom Farms
 */

(function() {
    'use strict';

    // ============== CORE SETUP ==============
    let scene, camera, renderer, clock;
    let models = {};
    let paintingMeshes = [];
    let currentEmotion = 'Calm';
    let audioContext, audioListener;
    let isPainting = false;
    let velocity = new THREE.Vector3();
    let move = {
        forward: false,
        backward: false,
        left: false,
        right: false,
        up: false,
        down: false
    };

    // Get assets from WordPress localized data
    const ASSETS = (window.mundusNovusData && window.mundusNovusData.assets) || {
        apollo: 'https://thepkfarms.com/wp-content/uploads/2026/04/Apollo_Genesis.glb',
        membrane: 'https://thepkfarms.com/wp-content/uploads/2026/05/Mundus_Novus_Membrane.glb',
        seed: 'https://thepkfarms.com/wp-content/uploads/2026/04/seed.glb',
        btm_egg: 'https://thepkfarms.com/wp-content/uploads/2026/04/btm_egg.glb',
        egg_support: 'https://thepkfarms.com/wp-content/uploads/2026/04/egg_support.glb',
        top_egg: 'https://thepkfarms.com/wp-content/uploads/2026/04/top_egg.glb'
    };

    function init() {
        const container = document.getElementById('mundus-novus-container');
        if (!container) return;

        clock = new THREE.Clock();
        scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x110022, 0.012);

        const width = container.clientWidth;
        const height = container.clientHeight;

        camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 200);
        camera.position.set(0, 8, 25);

        renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
        renderer.shadowMap.enabled = true;
        container.appendChild(renderer.domElement);

        // Lights
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        scene.add(ambientLight);

        const sun = new THREE.DirectionalLight(0xffeecc, 1.4);
        sun.position.set(15, 30, 20);
        sun.castShadow = true;
        sun.shadow.mapSize.width = 2048;
        sun.shadow.mapSize.height = 2048;
        sun.shadow.camera.far = 200;
        scene.add(sun);

        initSpatialAudio();
        loadAssets();
        createLanguageUI();
        setupControls();

        window.addEventListener('resize', () => {
            const newWidth = container.clientWidth;
            const newHeight = container.clientHeight;
            camera.aspect = newWidth / newHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(newWidth, newHeight);
        });

        animate();
    }

    function initSpatialAudio() {
        try {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            audioListener = audioContext.listener;
        } catch (e) {
            console.warn('Web Audio API not supported:', e);
        }
    }

    async function loadAssets() {
        const loader = new THREE.GLTFLoader();
        
        for (let [key, url] of Object.entries(ASSETS)) {
            try {
                loader.load(url, gltf => {
                    const m = gltf.scene;
                    models[key] = m;
                    scene.add(m);
                    
                    if (key === 'apollo') m.position.set(0, 12, -40);
                    if (key === 'seed') m.position.set(0, 3, 0);
                }, undefined, error => {
                    console.warn(`Failed to load asset: ${key}`, error);
                });
            } catch (e) {
                console.warn(`Error loading ${key}:`, e);
            }
        }
    }

    function createLanguageUI() {
        const langs = ['English', 'Español', 'Français', 'Deutsch', 'Português'];
        const container = document.getElementById('lang-container');
        if (!container) return;

        langs.forEach(l => {
            const btn = document.createElement('div');
            btn.className = 'lang-btn';
            btn.textContent = l;
            btn.onclick = () => startRitual();
            container.appendChild(btn);
        });
    }

    function startRitual() {
        const welcome = document.getElementById('welcome');
        const langContainer = document.getElementById('lang-container');
        
        if (welcome) welcome.style.opacity = 0;
        if (langContainer) langContainer.style.opacity = 0;
        
        setTimeout(() => {
            if (welcome) welcome.style.display = 'none';
            if (langContainer) langContainer.style.display = 'none';
        }, 600);
    }

    function setupControls() {
        document.addEventListener('keydown', e => {
            if (e.key === 'w' || e.key === 'W') move.forward = true;
            if (e.key === 's' || e.key === 'S') move.backward = true;
            if (e.key === 'a' || e.key === 'A') move.left = true;
            if (e.key === 'd' || e.key === 'D') move.right = true;
            if (e.key === ' ') {
                e.preventDefault();
                move.up = true;
            }
            if (e.key === 'Shift') move.down = true;
        });

        document.addEventListener('keyup', e => {
            if (e.key === 'w' || e.key === 'W') move.forward = false;
            if (e.key === 's' || e.key === 'S') move.backward = false;
            if (e.key === 'a' || e.key === 'A') move.left = false;
            if (e.key === 'd' || e.key === 'D') move.right = false;
            if (e.key === ' ') move.up = false;
            if (e.key === 'Shift') move.down = false;
        });

        // Painting
        const container = document.getElementById('mundus-novus-container');
        if (container) {
            container.addEventListener('mousedown', () => isPainting = true);
            container.addEventListener('mouseup', () => isPainting = false);
            container.addEventListener('mousemove', onPaint);
        }
    }

    function onPaint(e) {
        if (!isPainting) return;
        
        const container = document.getElementById('mundus-novus-container');
        if (!container) return;

        const rect = container.getBoundingClientRect();
        const mouse = new THREE.Vector2(
            ((e.clientX - rect.left) / container.clientWidth) * 2 - 1,
            -((e.clientY - rect.top) / container.clientHeight) * 2 + 1
        );

        // Create a paint stroke
        const stroke = new THREE.Mesh(
            new THREE.SphereGeometry(0.3, 6, 6),
            new THREE.MeshBasicMaterial({ color: 0xffaa77 })
        );
        stroke.position.set(mouse.x * 10, 5 + Math.random() * 4, -10);
        scene.add(stroke);
        paintingMeshes.push(stroke);

        // Limit number of paint strokes for performance
        if (paintingMeshes.length > 500) {
            const oldStroke = paintingMeshes.shift();
            scene.remove(oldStroke);
        }
    }

    function animate() {
        requestAnimationFrame(animate);
        const delta = clock.getDelta();
        
        if (typeof TWEEN !== 'undefined') {
            TWEEN.update();
        }

        // Flight
        const speed = 25 * delta;
        if (move.forward) camera.translateZ(-speed);
        if (move.backward) camera.translateZ(speed);
        if (move.left) camera.translateX(-speed);
        if (move.right) camera.translateX(speed);
        if (move.up) camera.position.y += speed;
        if (move.down) camera.position.y -= speed;

        // Clamp camera height
        if (camera.position.y < 1) camera.position.y = 1;
        if (camera.position.y > 100) camera.position.y = 100;

        // Sync audio listener
        if (audioListener) {
            try {
                audioListener.positionX.value = camera.position.x;
                audioListener.positionY.value = camera.position.y;
                audioListener.positionZ.value = camera.position.z;
            } catch (e) {
                // Audio context may not be available
            }
        }

        // Gentle animations
        if (models.apollo) {
            models.apollo.rotation.y += 0.003;
        }

        renderer.render(scene, camera);
    }

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
