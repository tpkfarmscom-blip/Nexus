<?php
/**
 * Peaceful Kingdom Farms theme setup.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'PKF_THEME_VERSION', '1.0.0' );

/**
 * Theme support + nav menus.
 */
function pkf_theme_setup() {
	add_theme_support( 'title-tag' );
	add_theme_support( 'post-thumbnails' );
	add_theme_support( 'html5', array( 'search-form', 'comment-form', 'comment-list', 'gallery', 'caption', 'style', 'script' ) );
	add_theme_support( 'automatic-feed-links' );
	add_theme_support( 'align-wide' );
	add_theme_support( 'responsive-embeds' );

	// WooCommerce.
	add_theme_support( 'woocommerce' );
	add_theme_support( 'wc-product-gallery-zoom' );
	add_theme_support( 'wc-product-gallery-lightbox' );
	add_theme_support( 'wc-product-gallery-slider' );

	// Elementor gets a full-canvas theme to build against.
	add_theme_support( 'elementor' );

	register_nav_menus(
		array(
			'primary' => __( 'Primary Navigation', 'pkf' ),
			'footer'  => __( 'Footer Navigation', 'pkf' ),
		)
	);
}
add_action( 'after_setup_theme', 'pkf_theme_setup' );

/**
 * Styles + scripts.
 */
function pkf_enqueue_assets() {
	wp_enqueue_style(
		'pkf-google-fonts',
		'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&family=Karla:wght@400;500;700&family=Caveat:wght@500;700&display=swap',
		array(),
		null
	);

	wp_enqueue_style( 'pkf-style', get_stylesheet_uri(), array( 'pkf-google-fonts' ), PKF_THEME_VERSION );

	wp_enqueue_script( 'pkf-nav', get_template_directory_uri() . '/assets/js/nav.js', array(), PKF_THEME_VERSION, true );
}
add_action( 'wp_enqueue_scripts', 'pkf_enqueue_assets' );

/**
 * Register a slim theme.json-equivalent color palette for block editor /
 * WooCommerce blocks (Cart, Checkout) so they inherit brand colors.
 */
function pkf_editor_palette() {
	add_theme_support(
		'editor-color-palette',
		array(
			array( 'name' => __( 'Gulf Sky', 'pkf' ), 'slug' => 'gulf-sky', 'color' => '#0193D5' ),
			array( 'name' => __( 'Deep Water', 'pkf' ), 'slug' => 'deep-water', 'color' => '#1472A0' ),
			array( 'name' => __( 'New Leaf', 'pkf' ), 'slug' => 'new-leaf', 'color' => '#89C542' ),
			array( 'name' => __( 'Moss Row', 'pkf' ), 'slug' => 'moss-row', 'color' => '#739A4A' ),
			array( 'name' => __( 'Harvest Sun', 'pkf' ), 'slug' => 'harvest-sun', 'color' => '#DA4A28' ),
			array( 'name' => __( 'Navy', 'pkf' ), 'slug' => 'navy', 'color' => '#0E111B' ),
			array( 'name' => __( 'Parchment', 'pkf' ), 'slug' => 'parchment', 'color' => '#F7F1E4' ),
		)
	);
	add_theme_support(
		'editor-font-sizes',
		array(
			array( 'name' => __( 'Small', 'pkf' ), 'slug' => 'small', 'size' => 15 ),
			array( 'name' => __( 'Normal', 'pkf' ), 'slug' => 'normal', 'size' => 17 ),
			array( 'name' => __( 'Large', 'pkf' ), 'slug' => 'large', 'size' => 24 ),
			array( 'name' => __( 'Display', 'pkf' ), 'slug' => 'display', 'size' => 40 ),
		)
	);
}
add_action( 'after_setup_theme', 'pkf_editor_palette' );

/**
 * Body classes to make the WooCommerce/Elementor gutter behavior predictable.
 */
function pkf_body_classes( $classes ) {
	$classes[] = 'pkf-theme';
	return $classes;
}
add_filter( 'body_class', 'pkf_body_classes' );

/**
 * WooCommerce: use theme wrapper only when Elementor isn't building the page,
 * so Elementor-edited shop/product pages keep full canvas control.
 */
remove_action( 'woocommerce_before_main_content', 'woocommerce_output_content_wrapper', 10 );
remove_action( 'woocommerce_after_main_content', 'woocommerce_output_content_wrapper_end', 10 );

function pkf_wc_wrapper_start() {
	if ( function_exists( '\Elementor\Plugin' ) && \Elementor\Plugin::$instance->documents->get( get_the_ID() ) && \Elementor\Plugin::$instance->documents->get( get_the_ID() )->is_built_with_elementor() ) {
		return;
	}
	echo '<main class="pkf-container pkf-section">';
}
function pkf_wc_wrapper_end() {
	if ( function_exists( '\Elementor\Plugin' ) && \Elementor\Plugin::$instance->documents->get( get_the_ID() ) && \Elementor\Plugin::$instance->documents->get( get_the_ID() )->is_built_with_elementor() ) {
		return;
	}
	echo '</main>';
}
add_action( 'woocommerce_before_main_content', 'pkf_wc_wrapper_start', 10 );
add_action( 'woocommerce_after_main_content', 'pkf_wc_wrapper_end', 10 );

/**
 * Include theme-level template helpers.
 */
require_once get_template_directory() . '/inc/template-tags.php';
