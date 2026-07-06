<?php
/**
 * Fallback page template. Pages built in Elementor use Elementor's own
 * "Canvas" or "Theme Header/Footer" template and never render this file's
 * <main> markup — this only fires for plain WordPress-edited pages.
 */
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
get_header();
?>
<main class="pkf-container pkf-section">
	<?php
	while ( have_posts() ) :
		the_post();
		the_title( '<h1>', '</h1>' );
		the_content();
	endwhile;
	?>
</main>
<?php
get_footer();
