<?php
/**
 * Shared header/footer template tags used by every page template.
 * Kept theme-side (rather than a template file) so Elementor "Canvas" pages
 * (which skip header.php/footer.php entirely) can still opt in via
 * pkf_site_header()/pkf_site_footer() if a template part calls them.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

function pkf_site_header() {
	?>
	<header class="pkf-header">
		<div class="pkf-header__inner">
			<a class="pkf-logo" href="<?php echo esc_url( home_url( '/' ) ); ?>">
				The Peaceful Kingdom <span>Farms</span>
			</a>

			<button class="pkf-nav-toggle" aria-expanded="false" aria-controls="pkf-primary-menu">
				<span></span><span></span><span></span>
				<span class="screen-reader-text"><?php esc_html_e( 'Menu', 'pkf' ); ?></span>
			</button>

			<nav class="pkf-primary-nav" id="pkf-primary-menu" aria-label="<?php esc_attr_e( 'Primary', 'pkf' ); ?>">
				<?php
				if ( has_nav_menu( 'primary' ) ) {
					wp_nav_menu(
						array(
							'theme_location' => 'primary',
							'container'      => false,
							'menu_class'     => '',
						)
					);
				} else {
					?>
					<ul>
						<li><a href="<?php echo esc_url( home_url( '/shop/candles' ) ); ?>">Candles</a></li>
						<li><a href="<?php echo esc_url( home_url( '/shop/hemp' ) ); ?>">Hemp &amp; Body Care</a></li>
						<li><a href="<?php echo esc_url( home_url( '/shop/bath-soaks' ) ); ?>">Bath Soaks</a></li>
						<li><a href="<?php echo esc_url( home_url( '/farm-goods' ) ); ?>">Farm Goods</a></li>
						<li><a href="<?php echo esc_url( home_url( '/cajun-kitchen' ) ); ?>">Cajun Kitchen</a></li>
						<li><a href="<?php echo esc_url( home_url( '/reiki' ) ); ?>">Reiki</a></li>
						<li><a href="<?php echo esc_url( home_url( '/crystal-guide' ) ); ?>">Crystal Guide</a></li>
						<li><a href="<?php echo esc_url( home_url( '/seed-cards' ) ); ?>">Seed Cards</a></li>
					</ul>
					<?php
				}
				?>
			</nav>

			<div class="pkf-header__cart">
				<?php if ( class_exists( 'WooCommerce' ) ) : ?>
					<a href="<?php echo esc_url( wc_get_cart_url() ); ?>">
						<?php esc_html_e( 'Cart', 'pkf' ); ?>
						(<?php echo absint( WC()->cart ? WC()->cart->get_cart_contents_count() : 0 ); ?>)
					</a>
				<?php endif; ?>
			</div>
		</div>
	</header>
	<?php
}

function pkf_site_footer() {
	?>
	<footer class="pkf-footer">
		<div class="pkf-container">
			<div class="pkf-footer__grid">
				<div>
					<h4><?php esc_html_e( 'The Peaceful Kingdom Farms', 'pkf' ); ?></h4>
					<p style="opacity:.75;font-size:.9rem;">Hand-poured in Pennsylvania. Grown, gathered, and blessed with intention.</p>
				</div>
				<div>
					<h4><?php esc_html_e( 'Shop', 'pkf' ); ?></h4>
					<ul>
						<li><a href="<?php echo esc_url( home_url( '/shop/candles' ) ); ?>">Candles</a></li>
						<li><a href="<?php echo esc_url( home_url( '/shop/hemp' ) ); ?>">Hemp &amp; Body Care</a></li>
						<li><a href="<?php echo esc_url( home_url( '/shop/bath-soaks' ) ); ?>">Bath Soaks</a></li>
						<li><a href="<?php echo esc_url( home_url( '/farm-goods' ) ); ?>">Farm Goods</a></li>
					</ul>
				</div>
				<div>
					<h4><?php esc_html_e( 'Explore', 'pkf' ); ?></h4>
					<ul>
						<li><a href="<?php echo esc_url( home_url( '/reiki' ) ); ?>">Reiki Practice</a></li>
						<li><a href="<?php echo esc_url( home_url( '/crystal-guide' ) ); ?>">Crystal Guide</a></li>
						<li><a href="<?php echo esc_url( home_url( '/cajun-kitchen' ) ); ?>">Cajun Kitchen</a></li>
						<li><a href="<?php echo esc_url( home_url( '/seed-cards' ) ); ?>">Seed Business Cards</a></li>
					</ul>
				</div>
				<div>
					<h4><?php esc_html_e( 'Visit', 'pkf' ); ?></h4>
					<ul>
						<li><span class="pkf-todo">TODO: farm address</span></li>
						<li><span class="pkf-todo">TODO: farmers' market schedule</span></li>
						<li><a href="mailto:hello@tpkfarms.com">hello@tpkfarms.com</a></li>
					</ul>
				</div>
			</div>

			<p class="pkf-disclaimer">
				These statements have not been evaluated by the Food and Drug Administration.
				Our products are not intended to diagnose, treat, cure, or prevent any disease.
				Reiki, aromatherapy, color therapy, reflexology, sound therapy, and crystal work are
				offered as spiritual practice and personal wellness ritual, not as medical treatment,
				and are not a substitute for the advice of a licensed physician or veterinarian.
				Hemp products sold here contain no drug claims and are not evaluated for therapeutic
				dosage. &copy; <?php echo esc_html( gmdate( 'Y' ) ); ?> The Peaceful Kingdom Farms.
			</p>
		</div>
	</footer>
	<?php
}
