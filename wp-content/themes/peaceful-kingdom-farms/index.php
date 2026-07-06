<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
get_header();
?>
<main class="pkf-container pkf-section">
	<?php
	if ( have_posts() ) :
		while ( have_posts() ) :
			the_post();
			?>
			<article <?php post_class(); ?>>
				<?php the_title( '<h2><a href="' . esc_url( get_permalink() ) . '">', '</a></h2>' ); ?>
				<div><?php the_excerpt(); ?></div>
			</article>
			<?php
		endwhile;
	else :
		esc_html_e( 'Nothing found.', 'pkf' );
	endif;
	?>
</main>
<?php
get_footer();
