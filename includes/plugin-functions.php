<?php
/**
 * Mundus Novus Plugin Functions
 * 
 * @package MundusNovus
 */

// Exit if accessed directly
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Enqueue plugin scripts and styles
 */
add_action( 'wp_enqueue_scripts', 'mundus_novus_enqueue_scripts' );

function mundus_novus_enqueue_scripts() {
	// Enqueue Three.js library
	wp_enqueue_script(
		'three-js',
		'https://cdnjs.cloudflare.com/ajax/libs/three.js/r134/three.min.js',
		array(),
		'r134',
		true
	);

	// Enqueue GLTFLoader
	wp_enqueue_script(
		'gltf-loader',
		'https://cdn.jsdelivr.net/npm/three@0.134.0/examples/js/loaders/GLTFLoader.js',
		array( 'three-js' ),
		'0.134.0',
		true
	);

	// Enqueue TWEEN.js
	wp_enqueue_script(
		'tween-js',
		'https://cdnjs.cloudflare.com/ajax/libs/tween.js/18.6.4/tween.umd.js',
		array(),
		'18.6.4',
		true
	);

	// Enqueue plugin styles
	wp_enqueue_style(
		'mundus-novus-styles',
		MUNDUS_NOVUS_PLUGIN_URL . 'assets/css/mundus-novus.css',
		array(),
		MUNDUS_NOVUS_VERSION
	);

	// Enqueue plugin script
	wp_enqueue_script(
		'mundus-novus-script',
		MUNDUS_NOVUS_PLUGIN_URL . 'assets/js/mundus-novus.js',
		array( 'three-js', 'gltf-loader', 'tween-js' ),
		MUNDUS_NOVUS_VERSION,
		true
	);

	// Localize script with plugin data
	wp_localize_script(
		'mundus-novus-script',
		'mundusNovusData',
		array(
			'pluginUrl' => MUNDUS_NOVUS_PLUGIN_URL,
			'assets'    => array(
				'apollo'      => 'https://thepkfarms.com/wp-content/uploads/2026/04/Apollo_Genesis.glb',
				'membrane'    => 'https://thepkfarms.com/wp-content/uploads/2026/05/Mundus_Novus_Membrane.glb',
				'seed'        => 'https://thepkfarms.com/wp-content/uploads/2026/04/seed.glb',
				'btm_egg'     => 'https://thepkfarms.com/wp-content/uploads/2026/04/btm_egg.glb',
				'egg_support' => 'https://thepkfarms.com/wp-content/uploads/2026/04/egg_support.glb',
				'top_egg'     => 'https://thepkfarms.com/wp-content/uploads/2026/04/top_egg.glb',
			),
		)
	);
}

/**
 * Register shortcode for Mundus Novus experience
 */
add_shortcode( 'mundus_novus', 'mundus_novus_shortcode' );

function mundus_novus_shortcode( $atts ) {
	$atts = shortcode_atts(
		array(
			'width'  => '100%',
			'height' => '100vh',
		),
		$atts,
		'mundus_novus'
	);

	ob_start();
	?>
	<div id="mundus-novus-container" style="width: <?php echo esc_attr( $atts['width'] ); ?>; height: <?php echo esc_attr( $atts['height'] ); ?>;">
		<div id="ui">
			<div id="welcome"><?php esc_html_e( 'You are welcome to the Peaceful Kingdom Farms', 'mundus-novus' ); ?></div>
			<div class="lang-container" id="lang-container"></div>
			<div id="orb-hint"><?php esc_html_e( 'Michael\'s Orb awaits • WASD + Mouse to fly • Click to paint', 'mundus-novus' ); ?></div>
		</div>
	</div>
	<?php
	return ob_get_clean();
}

/**
 * Register settings page in admin
 */
add_action( 'admin_menu', 'mundus_novus_add_admin_menu' );

function mundus_novus_add_admin_menu() {
	add_menu_page(
		__( 'Mundus Novus', 'mundus-novus' ),
		__( 'Mundus Novus', 'mundus-novus' ),
		'manage_options',
		'mundus-novus',
		'mundus_novus_admin_page',
		'dashicons-grid-view',
		30
	);

	add_submenu_page(
		'mundus-novus',
		__( 'Settings', 'mundus-novus' ),
		__( 'Settings', 'mundus-novus' ),
		'manage_options',
		'mundus-novus-settings',
		'mundus_novus_settings_page'
	);
}

/**
 * Admin page callback
 */
function mundus_novus_admin_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( 'You do not have sufficient permissions to access this page.', 'mundus-novus' ) );
	}

	?>
	<div class="wrap">
		<h1><?php esc_html_e( 'Mundus Novus - Peaceful Kingdom Farms', 'mundus-novus' ); ?></h1>
		<p><?php esc_html_e( 'Welcome to the Mundus Novus plugin dashboard.', 'mundus-novus' ); ?></p>
		<p><?php esc_html_e( 'Use the shortcode [mundus_novus] on any page or post to display the 3D experience.', 'mundus-novus' ); ?></p>

		<h2><?php esc_html_e( 'Quick Start', 'mundus-novus' ); ?></h2>
		<ol>
			<li><?php esc_html_e( 'Go to Pages or Posts', 'mundus-novus' ); ?></li>
			<li><?php esc_html_e( 'Create a new page or edit an existing one', 'mundus-novus' ); ?></li>
			<li><?php esc_html_e( 'Add the shortcode: [mundus_novus]', 'mundus-novus' ); ?></li>
			<li><?php esc_html_e( 'Publish and enjoy!', 'mundus-novus' ); ?></li>
		</ol>

		<h2><?php esc_html_e( 'Controls', 'mundus-novus' ); ?></h2>
		<ul>
			<li><strong>WASD Keys:</strong> <?php esc_html_e( 'Navigate through space', 'mundus-novus' ); ?></li>
			<li><strong>Mouse:</strong> <?php esc_html_e( 'Look around', 'mundus-novus' ); ?></li>
			<li><strong>Space:</strong> <?php esc_html_e( 'Move up', 'mundus-novus' ); ?></li>
			<li><strong>Shift:</strong> <?php esc_html_e( 'Move down', 'mundus-novus' ); ?></li>
			<li><strong>Click & Drag:</strong> <?php esc_html_e( 'Paint in the scene', 'mundus-novus' ); ?></li>
		</ul>
	</div>
	<?php
}

/**
 * Settings page callback
 */
function mundus_novus_settings_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( 'You do not have sufficient permissions to access this page.', 'mundus-novus' ) );
	}

	?>
	<div class="wrap">
		<h1><?php esc_html_e( 'Mundus Novus Settings', 'mundus-novus' ); ?></h1>
		<p><?php esc_html_e( 'Settings and configuration options coming soon.', 'mundus-novus' ); ?></p>
	</div>
	<?php
}
