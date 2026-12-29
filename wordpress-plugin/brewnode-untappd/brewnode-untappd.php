<?php
/**
 * Plugin Name: Brewnode Untappd Stats
 * Description: Adds an [untappd_stats] shortcode that shows stats and alcohol consumption from an Untappd JSON export. All processing happens in the visitor's browser.
 * Version: 1.0.0
 * License: Beerware
 * License URI: https://github.com/BrewnodeDave/brewnode-untappd/blob/main/LICENSE
 * Text Domain: brewnode-untappd
 */

defined( 'ABSPATH' ) || exit;

define( 'BREWNODE_UNTAPPD_VERSION', '1.0.0' );

/**
 * Renders the dashboard.
 *
 * Attributes:
 *   src - optional URL of an Untappd JSON export to load automatically.
 *         Only same-site or https URLs are accepted. Without it, visitors choose a file.
 */
function brewnode_untappd_shortcode( $atts ) {
	$atts = shortcode_atts( array( 'src' => '' ), $atts, 'untappd_stats' );

	$src = esc_url_raw( $atts['src'], array( 'http', 'https' ) );

	$url = plugin_dir_url( __FILE__ ) . 'assets/';
	wp_enqueue_style( 'brewnode-untappd', $url . 'untappd-stats.css', array(), BREWNODE_UNTAPPD_VERSION );
	wp_enqueue_script( 'brewnode-untappd', $url . 'untappd-stats.js', array(), BREWNODE_UNTAPPD_VERSION, true );

	ob_start();
	include __DIR__ . '/templates/dashboard.php';
	return ob_get_clean();
}
add_shortcode( 'untappd_stats', 'brewnode_untappd_shortcode' );
