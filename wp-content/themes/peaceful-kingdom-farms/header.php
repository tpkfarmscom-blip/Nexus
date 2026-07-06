<?php
/**
 * Header used for non-Elementor-canvas templates (blog, fallback pages).
 * Elementor "Canvas" template pages bypass this file entirely, which is
 * intentional so Elementor keeps full control of those layouts.
 */
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
?><!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<?php pkf_site_header(); ?>
