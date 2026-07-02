<?php
/**
 * Plugin Name:       Mundus Novus
 * Plugin URI:        https://thepkfarms.com
 * Description:       A living 3D ecosystem. Visitors click the Orb, choose a language, receive a Seed (lagniappe), hatch a Nexus, customize it, and submit it to the ever-growing membrane.
 * Version:           1.0.1
 * Author:            The PK Farms
 * License:           GPL-2.0-or-later
 * Text Domain:       mundus-novus
 * Requires at least: 5.8
 * Requires PHP:      7.4
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'MN_VERSION', '1.0.1' );
define( 'MN_PLUGIN_FILE', __FILE__ );
define( 'MN_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
define( 'MN_PLUGIN_URL', plugin_dir_url( __FILE__ ) );

final class Mundus_Novus {

	const REST_NS = 'mn/v1';

	/** Remote 3D / image assets. Used exactly as provided — never local. */
	const ASSETS = array(
		'orb'         => 'https://thepkfarms.com/wp-content/uploads/2026/04/IMG_5328.png',
		'seed'        => 'https://thepkfarms.com/wp-content/uploads/2026/04/seed.glb',
		'top_egg'     => 'https://thepkfarms.com/wp-content/uploads/2026/04/top_egg.glb',
		'egg_support' => 'https://thepkfarms.com/wp-content/uploads/2026/04/egg_support.glb',
		'btm_egg'     => 'https://thepkfarms.com/wp-content/uploads/2026/04/btm_egg.glb',
		'nexus'       => 'https://thepkfarms.com/wp-content/uploads/2026/04/Apollo_Genesis.glb',
		'membrane'    => 'https://thepkfarms.com/wp-content/uploads/2026/04/membrane.glb',
		'globe'       => 'https://thepkfarms.com/wp-content/uploads/2026/04/MundusNovous_globe.glb',
	);

	const INSTRUMENTS = array( 'piano', 'crystal', 'strings', 'bells', 'synth' );

	private static $instance = null;

	/** True when the shortcode rendered on this request, so we enqueue assets in the footer. */
	private $shortcode_used = false;

	public static function instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	private function __construct() {
		register_activation_hook( MN_PLUGIN_FILE, array( $this, 'activate' ) );

		add_action( 'init', array( $this, 'register_shortcode' ) );
		add_action( 'rest_api_init', array( $this, 'register_rest_routes' ) );
		add_action( 'wp_enqueue_scripts', array( $this, 'register_assets' ) );
		add_action( 'wp_footer', array( $this, 'maybe_enqueue_assets' ), 5 );

		// Keep optimizers' hands off the 3D stack: SiteGround Optimizer
		// combine/minify/defer and Cloudflare Rocket Loader both break the
		// strict THREE → GLTFLoader → GSAP → app load order.
		add_filter( 'sgo_js_minify_exclude', array( $this, 'exclude_script_handles' ) );
		add_filter( 'sgo_javascript_combine_exclude', array( $this, 'exclude_script_handles' ) );
		add_filter( 'sgo_js_async_exclude', array( $this, 'exclude_script_handles' ) );
		add_filter( 'script_loader_tag', array( $this, 'protect_script_tags' ), 10, 2 );

		add_action( 'admin_menu', array( $this, 'register_admin_menu' ) );
		add_action( 'admin_post_mn_moderate', array( $this, 'handle_moderation' ) );
		add_action( 'admin_post_mn_save_settings', array( $this, 'handle_settings' ) );
	}

	/* ---------------------------------------------------------------------
	 * Activation: tables, seed state, experience page
	 * ------------------------------------------------------------------- */

	public function activate() {
		global $wpdb;
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';

		$charset = $wpdb->get_charset_collate();

		$nexus_table = "CREATE TABLE {$wpdb->prefix}mn_nexus (
			id BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
			visitor_id VARCHAR(64) NOT NULL DEFAULT '',
			color_primary VARCHAR(7) NOT NULL DEFAULT '#6C5CE7',
			color_secondary VARCHAR(7) NOT NULL DEFAULT '#00B894',
			roughness DECIMAL(4,3) NOT NULL DEFAULT 0.300,
			metalness DECIMAL(4,3) NOT NULL DEFAULT 0.500,
			emissive DECIMAL(4,3) NOT NULL DEFAULT 0.400,
			transparency DECIMAL(4,3) NOT NULL DEFAULT 0.000,
			texture_key VARCHAR(32) NOT NULL DEFAULT 'none',
			instrument VARCHAR(32) NOT NULL DEFAULT 'piano',
			pos_x DECIMAL(10,4) NOT NULL DEFAULT 0,
			pos_y DECIMAL(10,4) NOT NULL DEFAULT 0,
			pos_z DECIMAL(10,4) NOT NULL DEFAULT 0,
			membrane_index BIGINT(20) UNSIGNED NOT NULL DEFAULT 0,
			language VARCHAR(8) NOT NULL DEFAULT 'en',
			status VARCHAR(16) NOT NULL DEFAULT 'approved',
			ip_hash VARCHAR(64) NOT NULL DEFAULT '',
			created_at DATETIME NOT NULL,
			PRIMARY KEY  (id),
			KEY status (status),
			KEY visitor_id (visitor_id)
		) {$charset};";

		$visitors_table = "CREATE TABLE {$wpdb->prefix}mn_visitors (
			id BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
			visitor_id VARCHAR(64) NOT NULL,
			language VARCHAR(8) NOT NULL DEFAULT 'en',
			visit_count INT(11) UNSIGNED NOT NULL DEFAULT 1,
			nexus_count INT(11) UNSIGNED NOT NULL DEFAULT 0,
			first_seen DATETIME NOT NULL,
			last_seen DATETIME NOT NULL,
			PRIMARY KEY  (id),
			UNIQUE KEY visitor_id (visitor_id)
		) {$charset};";

		$state_table = "CREATE TABLE {$wpdb->prefix}mn_state (
			id BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
			state_key VARCHAR(64) NOT NULL,
			state_value LONGTEXT NOT NULL,
			updated_at DATETIME NOT NULL,
			PRIMARY KEY  (id),
			UNIQUE KEY state_key (state_key)
		) {$charset};";

		dbDelta( $nexus_table );
		dbDelta( $visitors_table );
		dbDelta( $state_table );

		$this->set_state( 'total_nexuses', $this->count_nexuses( 'approved' ) );
		$this->set_state( 'current_radius', $this->radius_for_count( max( 1, $this->count_nexuses( 'approved' ) ) ) );

		if ( false === get_option( 'mn_auto_approve', false ) ) {
			add_option( 'mn_auto_approve', 1 );
		}

		// Create the experience page once.
		$page_id = (int) get_option( 'mn_page_id', 0 );
		if ( ! $page_id || 'page' !== get_post_type( $page_id ) ) {
			$page_id = wp_insert_post( array(
				'post_title'   => 'Mundus Novus',
				'post_name'    => 'mundus-novus',
				'post_status'  => 'publish',
				'post_type'    => 'page',
				'post_content' => '[mundus_novus_canvas]',
			) );
			if ( $page_id && ! is_wp_error( $page_id ) ) {
				update_option( 'mn_page_id', $page_id );
			}
		}

		flush_rewrite_rules();
	}

	/* ---------------------------------------------------------------------
	 * State helpers
	 * ------------------------------------------------------------------- */

	private function set_state( $key, $value ) {
		global $wpdb;
		$wpdb->query( $wpdb->prepare(
			"INSERT INTO {$wpdb->prefix}mn_state (state_key, state_value, updated_at)
			 VALUES (%s, %s, %s)
			 ON DUPLICATE KEY UPDATE state_value = VALUES(state_value), updated_at = VALUES(updated_at)",
			$key,
			maybe_serialize( $value ),
			current_time( 'mysql', true )
		) );
	}

	private function get_state( $key, $default = null ) {
		global $wpdb;
		$row = $wpdb->get_var( $wpdb->prepare(
			"SELECT state_value FROM {$wpdb->prefix}mn_state WHERE state_key = %s",
			$key
		) );
		return null === $row ? $default : maybe_unserialize( $row );
	}

	private function count_nexuses( $status = '' ) {
		global $wpdb;
		if ( $status ) {
			return (int) $wpdb->get_var( $wpdb->prepare(
				"SELECT COUNT(*) FROM {$wpdb->prefix}mn_nexus WHERE status = %s", $status
			) );
		}
		return (int) $wpdb->get_var( "SELECT COUNT(*) FROM {$wpdb->prefix}mn_nexus" );
	}

	/**
	 * The Law of Growth — mirrored exactly in assets/js/app.js (shellForIndex).
	 *
	 * The membrane is a recursive fractal of concentric shells: shell 0 holds
	 * 144 souls (a Fibonacci number) at radius 12; each next shell is phi
	 * times wider and holds phi^2 times more (capacity follows surface area).
	 * Growth is therefore infinite and never crowded. This returns the radius
	 * of the outermost active shell for a given population.
	 */
	private function radius_for_count( $count ) {
		$phi      = ( 1 + sqrt( 5 ) ) / 2;
		$index    = max( 0, (int) $count - 1 ); // outermost soul's global index
		$shell    = 0;
		$start    = 0;
		$capacity = 144;
		while ( $index >= $start + $capacity ) {
			$start   += $capacity;
			$shell   += 1;
			$capacity = (int) round( 144 * pow( $phi * $phi, $shell ) );
		}
		return round( 12 * pow( $phi, $shell ), 4 );
	}

	private function refresh_state() {
		$count = $this->count_nexuses( 'approved' );
		$this->set_state( 'total_nexuses', $count );
		$this->set_state( 'current_radius', $this->radius_for_count( $count ) );
	}

	/* ---------------------------------------------------------------------
	 * Front-end: shortcode + assets
	 * ------------------------------------------------------------------- */

	public function register_shortcode() {
		add_shortcode( 'mundus_novus_canvas', array( $this, 'render_shortcode' ) );
	}

	public function register_assets() {
		// CDN libraries — required, no local copies.
		wp_register_script( 'mn-three', 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', array(), 'r128', true );
		wp_register_script( 'mn-gltf-loader', 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js', array( 'mn-three' ), '0.128.0', true );
		wp_register_script( 'mn-gsap', 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js', array(), '3.12.2', true );

		wp_register_script( 'mn-app', MN_PLUGIN_URL . 'assets/js/app.js', array( 'mn-three', 'mn-gltf-loader', 'mn-gsap' ), MN_VERSION, true );
		wp_register_style( 'mn-style', MN_PLUGIN_URL . 'assets/css/style.css', array(), MN_VERSION );

		wp_localize_script( 'mn-app', 'MN_CONFIG', array(
			'restUrl' => esc_url_raw( rest_url( self::REST_NS ) ),
			'nonce'   => wp_create_nonce( 'wp_rest' ),
			'assets'  => self::ASSETS,
			'version' => MN_VERSION,
		) );
	}

	public function exclude_script_handles( $exclude ) {
		return array_merge( (array) $exclude, array( 'mn-three', 'mn-gltf-loader', 'mn-gsap', 'mn-app' ) );
	}

	public function protect_script_tags( $tag, $handle ) {
		if ( in_array( $handle, array( 'mn-three', 'mn-gltf-loader', 'mn-gsap', 'mn-app' ), true ) ) {
			$tag = str_replace( '<script ', '<script data-cfasync="false" data-no-defer="1" data-no-optimize="1" data-no-minify="1" ', $tag );
		}
		return $tag;
	}

	public function render_shortcode() {
		$this->shortcode_used = true;
		wp_enqueue_style( 'mn-style' );

		ob_start();
		?>
<div id="mn-container" role="application" aria-label="Mundus Novus — a living 3D world">
	<canvas id="mn-canvas" aria-hidden="true"></canvas>

	<div id="mn-ui">
		<!-- Screen-reader live region for state announcements -->
		<div id="mn-announcer" class="mn-sr-only" aria-live="polite"></div>

		<!-- Accessible primary action (mirrors clicking the 3D object) -->
		<button id="mn-action" class="mn-action-btn" type="button">Touch the Orb</button>

		<!-- Loading veil -->
		<div id="mn-loader" class="mn-veil">
			<div class="mn-loader-orb"></div>
			<p>Awakening the universe&hellip;</p>
		</div>

		<!-- Step 1: language selection -->
		<div id="mn-language" class="mn-panel mn-hidden" role="dialog" aria-modal="true" aria-labelledby="mn-language-title">
			<h2 id="mn-language-title">Choose your tongue</h2>
			<div class="mn-lang-grid" id="mn-lang-grid"></div>
		</div>

		<!-- Step 2: lagniappe message -->
		<div id="mn-lagniappe" class="mn-panel mn-message mn-hidden" role="status">
			<p id="mn-lagniappe-text"></p>
			<p class="mn-hint" id="mn-lagniappe-hint"></p>
		</div>

		<!-- Step 4: the color / material tool -->
		<div id="mn-tool" class="mn-panel mn-tool mn-hidden" role="dialog" aria-labelledby="mn-tool-title">
			<h2 id="mn-tool-title">Shape your Nexus</h2>

			<div class="mn-tool-row">
				<label for="mn-color-primary"><span id="mn-lbl-primary">Primary color</span></label>
				<input type="color" id="mn-color-primary" value="#6C5CE7">
				<label for="mn-color-secondary"><span id="mn-lbl-secondary">Secondary color</span></label>
				<input type="color" id="mn-color-secondary" value="#00B894">
			</div>

			<div class="mn-tool-row">
				<span class="mn-group-label" id="mn-lbl-texture">Texture</span>
				<div class="mn-texture-grid" id="mn-texture-grid" role="radiogroup" aria-labelledby="mn-lbl-texture"></div>
				<label class="mn-upload-label" for="mn-texture-upload">
					<span id="mn-lbl-upload">Upload your own</span>
					<input type="file" id="mn-texture-upload" accept="image/*">
				</label>
			</div>

			<div class="mn-tool-row mn-sliders">
				<label>Roughness <input type="range" id="mn-roughness" min="0" max="1" step="0.01" value="0.3"></label>
				<label>Metalness <input type="range" id="mn-metalness" min="0" max="1" step="0.01" value="0.5"></label>
				<label>Glow <input type="range" id="mn-emissive" min="0" max="1" step="0.01" value="0.4"></label>
				<label>Transparency <input type="range" id="mn-transparency" min="0" max="0.9" step="0.01" value="0"></label>
			</div>

			<div class="mn-tool-row">
				<span class="mn-group-label" id="mn-lbl-instrument">Voice</span>
				<div class="mn-instrument-row" id="mn-instrument-row" role="radiogroup" aria-labelledby="mn-lbl-instrument"></div>
			</div>

			<button id="mn-submit" class="mn-submit-btn" type="button">Give it to the world</button>
		</div>

		<!-- Step 5: celebration -->
		<div id="mn-celebration" class="mn-panel mn-celebration mn-hidden" role="dialog" aria-labelledby="mn-celebration-title">
			<h2 id="mn-celebration-title">You are part of the organism</h2>
			<p id="mn-celebration-text"></p>
			<button id="mn-explore" class="mn-submit-btn" type="button">Explore the membrane</button>
		</div>
	</div>
</div>
		<?php
		return ob_get_clean();
	}

	/**
	 * Enqueue the heavy 3D stack only on pages that actually rendered the
	 * shortcode (lazy loading — the CDN scripts never touch other pages).
	 */
	public function maybe_enqueue_assets() {
		if ( $this->shortcode_used ) {
			wp_enqueue_script( 'mn-app' );
		}
	}

	/* ---------------------------------------------------------------------
	 * REST API
	 * ------------------------------------------------------------------- */

	public function register_rest_routes() {
		register_rest_route( self::REST_NS, '/membrane', array(
			'methods'             => WP_REST_Server::READABLE,
			'callback'            => array( $this, 'rest_get_membrane' ),
			'permission_callback' => '__return_true',
		) );

		register_rest_route( self::REST_NS, '/state', array(
			'methods'             => WP_REST_Server::READABLE,
			'callback'            => array( $this, 'rest_get_state' ),
			'permission_callback' => '__return_true',
		) );

		register_rest_route( self::REST_NS, '/nexus', array(
			'methods'             => WP_REST_Server::CREATABLE,
			'callback'            => array( $this, 'rest_create_nexus' ),
			'permission_callback' => array( $this, 'verify_nonce' ),
		) );

		register_rest_route( self::REST_NS, '/visitor', array(
			'methods'             => WP_REST_Server::CREATABLE,
			'callback'            => array( $this, 'rest_track_visitor' ),
			'permission_callback' => array( $this, 'verify_nonce' ),
		) );
	}

	/** CSRF guard for write endpoints. */
	public function verify_nonce( WP_REST_Request $request ) {
		$nonce = $request->get_header( 'X-WP-Nonce' );
		if ( ! $nonce || ! wp_verify_nonce( $nonce, 'wp_rest' ) ) {
			return new WP_Error( 'mn_bad_nonce', 'Invalid or missing security token.', array( 'status' => 403 ) );
		}
		return true;
	}

	public function rest_get_membrane( WP_REST_Request $request ) {
		global $wpdb;
		$rows = $wpdb->get_results(
			"SELECT id, color_primary, color_secondary, roughness, metalness, emissive, transparency,
			        texture_key, instrument, pos_x, pos_y, pos_z, membrane_index, created_at
			 FROM {$wpdb->prefix}mn_nexus
			 WHERE status = 'approved'
			 ORDER BY membrane_index ASC, id ASC
			 LIMIT 2000",
			ARRAY_A
		);

		$nexuses = array_map( function ( $row ) {
			return array(
				'id'              => (int) $row['id'],
				'color_primary'   => $row['color_primary'],
				'color_secondary' => $row['color_secondary'],
				'roughness'       => (float) $row['roughness'],
				'metalness'       => (float) $row['metalness'],
				'emissive'        => (float) $row['emissive'],
				'transparency'    => (float) $row['transparency'],
				'texture_key'     => $row['texture_key'],
				'instrument'      => $row['instrument'],
				'position'        => array(
					'x' => (float) $row['pos_x'],
					'y' => (float) $row['pos_y'],
					'z' => (float) $row['pos_z'],
				),
				'membrane_index'  => (int) $row['membrane_index'],
				'created_at'      => $row['created_at'],
			);
		}, $rows ? $rows : array() );

		return rest_ensure_response( array(
			'count'   => count( $nexuses ),
			'radius'  => (float) $this->get_state( 'current_radius', $this->radius_for_count( count( $nexuses ) ) ),
			'nexuses' => $nexuses,
		) );
	}

	public function rest_get_state( WP_REST_Request $request ) {
		$count = (int) $this->get_state( 'total_nexuses', 0 );
		return rest_ensure_response( array(
			'total_nexuses'  => $count,
			'current_radius' => (float) $this->get_state( 'current_radius', $this->radius_for_count( $count ) ),
			'next_index'     => $count,
			'auto_approve'   => (bool) get_option( 'mn_auto_approve', 1 ),
		) );
	}

	public function rest_create_nexus( WP_REST_Request $request ) {
		global $wpdb;

		// Gentle rate limit: one birth per IP per 20 seconds.
		$ip_hash   = hash( 'sha256', $this->client_ip() . wp_salt( 'nonce' ) );
		$rate_key  = 'mn_rate_' . substr( $ip_hash, 0, 32 );
		if ( get_transient( $rate_key ) ) {
			return new WP_Error( 'mn_rate_limited', 'The membrane needs a moment to breathe. Try again shortly.', array( 'status' => 429 ) );
		}
		set_transient( $rate_key, 1, 20 );

		$params = $request->get_json_params();
		if ( ! is_array( $params ) ) {
			$params = $request->get_params();
		}

		$primary   = $this->sanitize_hex( $params['color_primary'] ?? '', '#6C5CE7' );
		$secondary = $this->sanitize_hex( $params['color_secondary'] ?? '', '#00B894' );

		$instrument = isset( $params['instrument'] ) ? sanitize_key( $params['instrument'] ) : 'piano';
		if ( ! in_array( $instrument, self::INSTRUMENTS, true ) ) {
			$instrument = 'piano';
		}

		$texture_key = isset( $params['texture_key'] ) ? sanitize_key( $params['texture_key'] ) : 'none';
		$texture_key = substr( $texture_key, 0, 32 );

		$position = isset( $params['position'] ) && is_array( $params['position'] ) ? $params['position'] : array();
		$pos_x    = $this->clamp_float( $position['x'] ?? 0, -1000, 1000 );
		$pos_y    = $this->clamp_float( $position['y'] ?? 0, -1000, 1000 );
		$pos_z    = $this->clamp_float( $position['z'] ?? 0, -1000, 1000 );

		$visitor_id = isset( $params['visitor_id'] ) ? substr( sanitize_key( $params['visitor_id'] ), 0, 64 ) : '';
		$language   = isset( $params['language'] ) ? substr( sanitize_key( $params['language'] ), 0, 8 ) : 'en';

		$status = get_option( 'mn_auto_approve', 1 ) ? 'approved' : 'pending';
		$index  = (int) $this->get_state( 'total_nexuses', 0 );

		$inserted = $wpdb->insert(
			$wpdb->prefix . 'mn_nexus',
			array(
				'visitor_id'      => $visitor_id,
				'color_primary'   => $primary,
				'color_secondary' => $secondary,
				'roughness'       => $this->clamp_float( $params['roughness'] ?? 0.3, 0, 1 ),
				'metalness'       => $this->clamp_float( $params['metalness'] ?? 0.5, 0, 1 ),
				'emissive'        => $this->clamp_float( $params['emissive'] ?? 0.4, 0, 1 ),
				'transparency'    => $this->clamp_float( $params['transparency'] ?? 0, 0, 0.9 ),
				'texture_key'     => $texture_key,
				'instrument'      => $instrument,
				'pos_x'           => $pos_x,
				'pos_y'           => $pos_y,
				'pos_z'           => $pos_z,
				'membrane_index'  => $index,
				'language'        => $language,
				'status'          => $status,
				'ip_hash'         => $ip_hash,
				'created_at'      => current_time( 'mysql', true ),
			),
			array( '%s', '%s', '%s', '%f', '%f', '%f', '%f', '%s', '%s', '%f', '%f', '%f', '%d', '%s', '%s', '%s', '%s' )
		);

		if ( false === $inserted ) {
			return new WP_Error( 'mn_db_error', 'The membrane could not accept the Nexus.', array( 'status' => 500 ) );
		}

		$nexus_id = (int) $wpdb->insert_id;

		if ( 'approved' === $status ) {
			$this->refresh_state();
		}

		if ( $visitor_id ) {
			$wpdb->query( $wpdb->prepare(
				"UPDATE {$wpdb->prefix}mn_visitors SET nexus_count = nexus_count + 1, last_seen = %s WHERE visitor_id = %s",
				current_time( 'mysql', true ),
				$visitor_id
			) );
		}

		return rest_ensure_response( array(
			'id'             => $nexus_id,
			'status'         => $status,
			'membrane_index' => $index,
			'total_nexuses'  => (int) $this->get_state( 'total_nexuses', 0 ),
			'current_radius' => (float) $this->get_state( 'current_radius', $this->radius_for_count( 1 ) ),
		) );
	}

	public function rest_track_visitor( WP_REST_Request $request ) {
		global $wpdb;

		$params = $request->get_json_params();
		if ( ! is_array( $params ) ) {
			$params = $request->get_params();
		}

		$visitor_id = isset( $params['visitor_id'] ) ? substr( sanitize_key( $params['visitor_id'] ), 0, 64 ) : '';
		if ( '' === $visitor_id ) {
			return new WP_Error( 'mn_bad_visitor', 'Missing visitor id.', array( 'status' => 400 ) );
		}
		$language = isset( $params['language'] ) ? substr( sanitize_key( $params['language'] ), 0, 8 ) : 'en';
		$now      = current_time( 'mysql', true );

		$wpdb->query( $wpdb->prepare(
			"INSERT INTO {$wpdb->prefix}mn_visitors (visitor_id, language, visit_count, nexus_count, first_seen, last_seen)
			 VALUES (%s, %s, 1, 0, %s, %s)
			 ON DUPLICATE KEY UPDATE visit_count = visit_count + 1, language = VALUES(language), last_seen = VALUES(last_seen)",
			$visitor_id,
			$language,
			$now,
			$now
		) );

		$row = $wpdb->get_row( $wpdb->prepare(
			"SELECT visit_count, nexus_count FROM {$wpdb->prefix}mn_visitors WHERE visitor_id = %s",
			$visitor_id
		), ARRAY_A );

		return rest_ensure_response( array(
			'visitor_id'  => $visitor_id,
			'language'    => $language,
			'visit_count' => $row ? (int) $row['visit_count'] : 1,
			'nexus_count' => $row ? (int) $row['nexus_count'] : 0,
		) );
	}

	/* ---------------------------------------------------------------------
	 * Admin: moderation dashboard + settings
	 * ------------------------------------------------------------------- */

	public function register_admin_menu() {
		add_menu_page(
			'Mundus Novus',
			'Mundus Novus',
			'manage_options',
			'mundus-novus',
			array( $this, 'render_admin_page' ),
			'dashicons-admin-site-alt3',
			58
		);
	}

	public function render_admin_page() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( 'Insufficient permissions.' );
		}
		global $wpdb;

		$filter = isset( $_GET['mn_status'] ) ? sanitize_key( wp_unslash( $_GET['mn_status'] ) ) : 'all';
		$where  = in_array( $filter, array( 'pending', 'approved', 'rejected' ), true )
			? $wpdb->prepare( 'WHERE status = %s', $filter )
			: '';

		$rows = $wpdb->get_results(
			"SELECT * FROM {$wpdb->prefix}mn_nexus {$where} ORDER BY id DESC LIMIT 200",
			ARRAY_A
		);

		$total    = $this->count_nexuses();
		$approved = $this->count_nexuses( 'approved' );
		$pending  = $this->count_nexuses( 'pending' );
		$visitors = (int) $wpdb->get_var( "SELECT COUNT(*) FROM {$wpdb->prefix}mn_visitors" );
		$radius   = (float) $this->get_state( 'current_radius', $this->radius_for_count( $approved ) );
		$page_id  = (int) get_option( 'mn_page_id', 0 );
		?>
		<div class="wrap">
			<h1>Mundus Novus — The Living Membrane</h1>

			<?php if ( isset( $_GET['mn_notice'] ) ) : ?>
				<div class="notice notice-success is-dismissible"><p><?php echo esc_html( sanitize_text_field( wp_unslash( $_GET['mn_notice'] ) ) ); ?></p></div>
			<?php endif; ?>

			<div style="display:flex;gap:16px;flex-wrap:wrap;margin:16px 0;">
				<?php
				$cards = array(
					'Total Nexuses'   => $total,
					'On the membrane' => $approved,
					'Awaiting review' => $pending,
					'Visitors'        => $visitors,
					'Membrane radius' => $radius,
				);
				foreach ( $cards as $label => $value ) : ?>
					<div style="background:#fff;border:1px solid #ccd0d4;border-radius:8px;padding:14px 22px;min-width:150px;">
						<div style="font-size:26px;font-weight:600;"><?php echo esc_html( $value ); ?></div>
						<div style="color:#646970;"><?php echo esc_html( $label ); ?></div>
					</div>
				<?php endforeach; ?>
			</div>

			<?php if ( $page_id ) : ?>
				<p>Experience page: <a href="<?php echo esc_url( get_permalink( $page_id ) ); ?>" target="_blank"><?php echo esc_url( get_permalink( $page_id ) ); ?></a>
					&nbsp;|&nbsp; Shortcode: <code>[mundus_novus_canvas]</code></p>
			<?php endif; ?>

			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" style="margin:12px 0;">
				<?php wp_nonce_field( 'mn_save_settings' ); ?>
				<input type="hidden" name="action" value="mn_save_settings">
				<label>
					<input type="checkbox" name="mn_auto_approve" value="1" <?php checked( get_option( 'mn_auto_approve', 1 ), 1 ); ?>>
					Auto-approve new Nexuses (uncheck to hold every submission for moderation)
				</label>
				<?php submit_button( 'Save settings', 'secondary', 'submit', false ); ?>
			</form>

			<ul class="subsubsub">
				<?php foreach ( array( 'all', 'pending', 'approved', 'rejected' ) as $tab ) : ?>
					<li>
						<a href="<?php echo esc_url( add_query_arg( array( 'page' => 'mundus-novus', 'mn_status' => $tab ), admin_url( 'admin.php' ) ) ); ?>"
						   class="<?php echo $filter === $tab ? 'current' : ''; ?>"><?php echo esc_html( ucfirst( $tab ) ); ?></a> |
					</li>
				<?php endforeach; ?>
			</ul>

			<table class="widefat striped" style="margin-top:32px;">
				<thead>
					<tr>
						<th>ID</th><th>Colors</th><th>Texture</th><th>Instrument</th><th>Position</th>
						<th>Language</th><th>Status</th><th>Created (UTC)</th><th>Actions</th>
					</tr>
				</thead>
				<tbody>
				<?php if ( empty( $rows ) ) : ?>
					<tr><td colspan="9">No Nexuses yet. The membrane is waiting.</td></tr>
				<?php else : foreach ( $rows as $row ) : ?>
					<tr>
						<td><?php echo (int) $row['id']; ?></td>
						<td>
							<span style="display:inline-block;width:18px;height:18px;border-radius:50%;vertical-align:middle;background:<?php echo esc_attr( $row['color_primary'] ); ?>;"></span>
							<span style="display:inline-block;width:18px;height:18px;border-radius:50%;vertical-align:middle;background:<?php echo esc_attr( $row['color_secondary'] ); ?>;"></span>
							<code><?php echo esc_html( $row['color_primary'] ); ?></code>
						</td>
						<td><?php echo esc_html( $row['texture_key'] ); ?></td>
						<td><?php echo esc_html( $row['instrument'] ); ?></td>
						<td><code><?php echo esc_html( round( $row['pos_x'], 1 ) . ', ' . round( $row['pos_y'], 1 ) . ', ' . round( $row['pos_z'], 1 ) ); ?></code></td>
						<td><?php echo esc_html( $row['language'] ); ?></td>
						<td><strong><?php echo esc_html( $row['status'] ); ?></strong></td>
						<td><?php echo esc_html( $row['created_at'] ); ?></td>
						<td>
							<?php
							foreach ( array( 'approve', 'reject', 'delete' ) as $verb ) {
								$url = wp_nonce_url(
									admin_url( 'admin-post.php?action=mn_moderate&mn_do=' . $verb . '&nexus=' . (int) $row['id'] ),
									'mn_moderate_' . (int) $row['id']
								);
								printf(
									'<a href="%s" class="button button-small"%s>%s</a> ',
									esc_url( $url ),
									'delete' === $verb ? ' onclick="return confirm(\'Delete this Nexus forever?\');"' : '',
									esc_html( ucfirst( $verb ) )
								);
							}
							?>
						</td>
					</tr>
				<?php endforeach; endif; ?>
				</tbody>
			</table>
		</div>
		<?php
	}

	public function handle_moderation() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( 'Insufficient permissions.' );
		}
		global $wpdb;

		$nexus_id = isset( $_GET['nexus'] ) ? (int) $_GET['nexus'] : 0;
		$verb     = isset( $_GET['mn_do'] ) ? sanitize_key( wp_unslash( $_GET['mn_do'] ) ) : '';
		check_admin_referer( 'mn_moderate_' . $nexus_id );

		if ( $nexus_id && in_array( $verb, array( 'approve', 'reject', 'delete' ), true ) ) {
			if ( 'delete' === $verb ) {
				$wpdb->delete( $wpdb->prefix . 'mn_nexus', array( 'id' => $nexus_id ), array( '%d' ) );
				$notice = 'Nexus #' . $nexus_id . ' deleted.';
			} else {
				$wpdb->update(
					$wpdb->prefix . 'mn_nexus',
					array( 'status' => 'approve' === $verb ? 'approved' : 'rejected' ),
					array( 'id' => $nexus_id ),
					array( '%s' ),
					array( '%d' )
				);
				$notice = 'Nexus #' . $nexus_id . ' ' . ( 'approve' === $verb ? 'approved' : 'rejected' ) . '.';
			}
			$this->refresh_state();
		} else {
			$notice = 'Nothing to do.';
		}

		wp_safe_redirect( add_query_arg(
			array( 'page' => 'mundus-novus', 'mn_notice' => rawurlencode( $notice ) ),
			admin_url( 'admin.php' )
		) );
		exit;
	}

	public function handle_settings() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( 'Insufficient permissions.' );
		}
		check_admin_referer( 'mn_save_settings' );
		update_option( 'mn_auto_approve', empty( $_POST['mn_auto_approve'] ) ? 0 : 1 );
		wp_safe_redirect( add_query_arg(
			array( 'page' => 'mundus-novus', 'mn_notice' => rawurlencode( 'Settings saved.' ) ),
			admin_url( 'admin.php' )
		) );
		exit;
	}

	/* ---------------------------------------------------------------------
	 * Small utilities
	 * ------------------------------------------------------------------- */

	private function sanitize_hex( $value, $fallback ) {
		$value = is_string( $value ) ? sanitize_hex_color( $value ) : '';
		return $value ? $value : $fallback;
	}

	private function clamp_float( $value, $min, $max ) {
		return max( $min, min( $max, (float) $value ) );
	}

	private function client_ip() {
		// REMOTE_ADDR only — proxy headers are spoofable.
		return isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '0.0.0.0';
	}
}

Mundus_Novus::instance();
