<?php
/**
 * Mundus Novus — uninstall.
 *
 * Runs only when the plugin is deleted from the Plugins screen.
 * Removes the custom tables, options, and transients the plugin created.
 * Deactivating the plugin leaves everything intact — the organism sleeps,
 * it does not die.
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

global $wpdb;

$wpdb->query( "DROP TABLE IF EXISTS {$wpdb->prefix}mn_nexus" );
$wpdb->query( "DROP TABLE IF EXISTS {$wpdb->prefix}mn_visitors" );
$wpdb->query( "DROP TABLE IF EXISTS {$wpdb->prefix}mn_state" );

delete_option( 'mn_auto_approve' );
delete_option( 'mn_page_id' );

// Clear any lingering rate-limit transients.
$wpdb->query(
	"DELETE FROM {$wpdb->options}
	 WHERE option_name LIKE '_transient_mn_rate_%'
	    OR option_name LIKE '_transient_timeout_mn_rate_%'"
);
