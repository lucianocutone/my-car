<?php
/**
 * Plugin Name: My Car - Manutenzioni
 * Description: Headless backend per la gestione di veicoli, interventi e scadenze (CPT, tassonomia, meta REST, CORS).
 * Version: 1.0.0
 * Requires PHP: 7.4
 * Text Domain: my-car
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const MYCAR_TIPI_INTERVENTO    = array( 'gomme', 'revisione', 'tagliando', 'straordinaria' );
const MYCAR_TIPI_GOMME         = array( 'estive', 'invernali', '4stagioni' );
const MYCAR_ESITI_REVISIONE    = array( 'regolare', 'ripetere', 'sospeso' );

/**
 * Origini consentite per CORS. Definire MYCAR_ALLOWED_ORIGINS in wp-config.php
 * (stringa separata da virgole) oppure usare il filtro `mycar_allowed_origins`.
 */
function mycar_allowed_origins() {
	$raw     = defined( 'MYCAR_ALLOWED_ORIGINS' ) ? MYCAR_ALLOWED_ORIGINS : 'http://localhost:5173';
	$origins = array_filter( array_map( 'trim', explode( ',', $raw ) ) );
	return apply_filters( 'mycar_allowed_origins', $origins );
}

/* ---------------------------------------------------------------------------
 * Custom Post Types e tassonomia
 * ------------------------------------------------------------------------- */
function mycar_register_content_types() {
	register_post_type(
		'manutenzioni',
		array(
			'labels'          => array(
				'name'          => 'Manutenzioni',
				'singular_name' => 'Manutenzione',
			),
			'public'          => false,
			'show_ui'         => true,
			'show_in_rest'    => true,
			'rest_base'       => 'manutenzioni',
			'menu_icon'       => 'dashicons-car',
			'supports'        => array( 'title', 'author', 'custom-fields' ),
			'capability_type' => 'post',
			'map_meta_cap'    => true,
		)
	);

	register_post_type(
		'veicoli',
		array(
			'labels'          => array(
				'name'          => 'Veicoli',
				'singular_name' => 'Veicolo',
			),
			'public'          => false,
			'show_ui'         => true,
			'show_in_rest'    => true,
			'rest_base'       => 'veicoli',
			'menu_icon'       => 'dashicons-admin-generic',
			'supports'        => array( 'title', 'author', 'custom-fields' ),
			'capability_type' => 'post',
			'map_meta_cap'    => true,
		)
	);

	register_taxonomy(
		'tipo_manutenzione',
		array( 'manutenzioni' ),
		array(
			'labels'       => array(
				'name'          => 'Tipi di manutenzione',
				'singular_name' => 'Tipo di manutenzione',
			),
			'public'       => false,
			'show_ui'      => true,
			'show_in_rest' => true,
			'rest_base'    => 'tipo_manutenzione',
			'hierarchical' => true,
		)
	);
}
add_action( 'init', 'mycar_register_content_types' );

/* ---------------------------------------------------------------------------
 * Meta fields
 * ------------------------------------------------------------------------- */
function mycar_sanitize_date( $value ) {
	$value = sanitize_text_field( (string) $value );
	if ( '' === $value ) {
		return '';
	}
	$d = DateTime::createFromFormat( 'Y-m-d', $value );
	return ( $d && $d->format( 'Y-m-d' ) === $value ) ? $value : '';
}

function mycar_sanitize_cost( $value ) {
	return max( 0, round( (float) $value, 2 ) );
}

function mycar_sanitize_km( $value ) {
	return max( 0, (int) $value );
}

function mycar_sanitize_enum_factory( array $allowed ) {
	return function ( $value ) use ( $allowed ) {
		$value = sanitize_text_field( (string) $value );
		return in_array( $value, $allowed, true ) ? $value : '';
	};
}

function mycar_register_meta_fields() {
	$cap_edit = function () {
		return current_user_can( 'edit_posts' );
	};

	$manutenzioni_meta = array(
		'tipo_intervento'               => array( 'string', 'mycar_sanitize_enum_factory', MYCAR_TIPI_INTERVENTO ),
		'data_intervento'               => array( 'string', 'mycar_sanitize_date' ),
		'km'                            => array( 'integer', 'mycar_sanitize_km' ),
		'costo'                         => array( 'number', 'mycar_sanitize_cost' ),
		'data_prossima_scadenza'        => array( 'string', 'mycar_sanitize_date' ),
		'km_prossima_scadenza'          => array( 'integer', 'mycar_sanitize_km' ),
		'veicolo_id'                    => array( 'integer', 'absint' ),
		'note'                          => array( 'string', 'sanitize_textarea_field' ),
		'gomme_tipo'                    => array( 'string', 'mycar_sanitize_enum_factory', MYCAR_TIPI_GOMME ),
		'gomme_marca_modello'           => array( 'string', 'sanitize_text_field' ),
		'gomme_inversione_equilibratura' => array( 'boolean', 'rest_sanitize_boolean' ),
		'revisione_esito'               => array( 'string', 'mycar_sanitize_enum_factory', MYCAR_ESITI_REVISIONE ),
		'tagliando_lavori'              => array( 'string', 'sanitize_textarea_field' ),
		'officina'                      => array( 'string', 'sanitize_text_field' ),
		'descrizione_intervento'        => array( 'string', 'sanitize_textarea_field' ),
		'ricambi_sostituiti'            => array( 'string', 'sanitize_textarea_field' ),
		'ricevuta_url'                  => array( 'string', 'esc_url_raw' ),
	);

	foreach ( $manutenzioni_meta as $key => $def ) {
		$sanitize = $def[1];
		if ( 'mycar_sanitize_enum_factory' === $sanitize ) {
			$sanitize = mycar_sanitize_enum_factory( $def[2] );
		}
		register_post_meta(
			'manutenzioni',
			$key,
			array(
				'type'              => $def[0],
				'single'            => true,
				'show_in_rest'      => true,
				'sanitize_callback' => $sanitize,
				'auth_callback'     => $cap_edit,
			)
		);
	}

	$veicoli_meta = array(
		'targa'                    => array( 'string', function ( $v ) {
			return strtoupper( preg_replace( '/[^A-Za-z0-9]/', '', (string) $v ) );
		} ),
		'modello'                  => array( 'string', 'sanitize_text_field' ),
		'anno'                     => array( 'integer', 'absint' ),
		'km_attuali'               => array( 'integer', 'mycar_sanitize_km' ),
		'acquisto_data'            => array( 'string', 'mycar_sanitize_date' ),
		'acquisto_prezzo'          => array( 'number', 'mycar_sanitize_cost' ),
		'acquisto_finanziamento'   => array( 'boolean', 'rest_sanitize_boolean' ),
		'acquisto_numero_rate'     => array( 'integer', 'absint' ),
		'acquisto_importo_rata'    => array( 'number', 'mycar_sanitize_cost' ),
		'acquisto_data_prima_rata' => array( 'string', 'mycar_sanitize_date' ),
	);

	foreach ( $veicoli_meta as $key => $def ) {
		register_post_meta(
			'veicoli',
			$key,
			array(
				'type'              => $def[0],
				'single'            => true,
				'show_in_rest'      => true,
				'sanitize_callback' => $def[1],
				'auth_callback'     => $cap_edit,
			)
		);
	}
}
add_action( 'init', 'mycar_register_meta_fields' );

/* ---------------------------------------------------------------------------
 * Validazione e logica server-side
 * ------------------------------------------------------------------------- */
function mycar_validate_manutenzione( $prepared_post, $request ) {
	$meta = $request->get_param( 'meta' );
	if ( ! is_array( $meta ) ) {
		return $prepared_post;
	}

	if ( array_key_exists( 'tipo_intervento', $meta ) && ! in_array( $meta['tipo_intervento'], MYCAR_TIPI_INTERVENTO, true ) ) {
		return new WP_Error( 'mycar_tipo_non_valido', 'tipo_intervento non valido.', array( 'status' => 400 ) );
	}
	if ( array_key_exists( 'data_intervento', $meta ) && '' === mycar_sanitize_date( $meta['data_intervento'] ) ) {
		return new WP_Error( 'mycar_data_non_valida', 'data_intervento deve essere nel formato YYYY-MM-DD.', array( 'status' => 400 ) );
	}
	foreach ( array( 'km', 'costo' ) as $field ) {
		if ( isset( $meta[ $field ] ) && (float) $meta[ $field ] < 0 ) {
			return new WP_Error( 'mycar_valore_negativo', "$field non può essere negativo.", array( 'status' => 400 ) );
		}
	}
	return $prepared_post;
}
add_filter( 'rest_pre_insert_manutenzioni', 'mycar_validate_manutenzione', 10, 2 );

/**
 * Con il finanziamento attivo il numero di rate è obbligatorio. Negli
 * aggiornamenti parziali i valori mancanti sono letti da quelli già salvati.
 */
function mycar_validate_veicolo( $prepared_post, $request ) {
	$meta = $request->get_param( 'meta' );
	if ( ! is_array( $meta ) ) {
		return $prepared_post;
	}

	foreach ( array( 'acquisto_prezzo', 'acquisto_importo_rata' ) as $field ) {
		if ( isset( $meta[ $field ] ) && (float) $meta[ $field ] < 0 ) {
			return new WP_Error( 'mycar_valore_negativo', "$field non può essere negativo.", array( 'status' => 400 ) );
		}
	}

	if ( array_key_exists( 'acquisto_finanziamento', $meta ) || array_key_exists( 'acquisto_numero_rate', $meta ) ) {
		$valori = array();
		foreach ( array( 'acquisto_finanziamento', 'acquisto_numero_rate' ) as $key ) {
			if ( array_key_exists( $key, $meta ) ) {
				$valori[ $key ] = $meta[ $key ];
			} else {
				$valori[ $key ] = empty( $prepared_post->ID ) ? 0 : get_post_meta( $prepared_post->ID, $key, true );
			}
		}
		if ( rest_sanitize_boolean( $valori['acquisto_finanziamento'] ) && (int) $valori['acquisto_numero_rate'] < 1 ) {
			return new WP_Error( 'mycar_rate_non_valide', 'acquisto_numero_rate è obbligatorio se è presente un finanziamento.', array( 'status' => 400 ) );
		}
	}
	return $prepared_post;
}
add_filter( 'rest_pre_insert_veicoli', 'mycar_validate_veicolo', 10, 2 );

/**
 * Dopo il salvataggio: senza finanziamento i dati delle rate vengono azzerati.
 */
function mycar_after_insert_veicolo( $post ) {
	if ( get_post_meta( $post->ID, 'acquisto_finanziamento', true ) ) {
		return;
	}
	$vuoti = array(
		'acquisto_numero_rate'     => 0,
		'acquisto_importo_rata'    => 0,
		'acquisto_data_prima_rata' => '',
	);
	foreach ( $vuoti as $key => $vuoto ) {
		if ( get_post_meta( $post->ID, $key, true ) ) {
			update_post_meta( $post->ID, $key, $vuoto );
		}
	}
}
add_action( 'rest_after_insert_veicoli', 'mycar_after_insert_veicolo' );

/**
 * Dopo il salvataggio: assegna il termine di tassonomia e calcola la prossima
 * revisione (+2 anni) se non fornita.
 */
function mycar_after_insert_manutenzione( $post ) {
	$tipo = get_post_meta( $post->ID, 'tipo_intervento', true );
	if ( in_array( $tipo, MYCAR_TIPI_INTERVENTO, true ) ) {
		$term = term_exists( $tipo, 'tipo_manutenzione' );
		if ( ! $term ) {
			$term = wp_insert_term( $tipo, 'tipo_manutenzione', array( 'slug' => $tipo ) );
		}
		if ( ! is_wp_error( $term ) ) {
			wp_set_object_terms( $post->ID, (int) $term['term_id'], 'tipo_manutenzione' );
		}
	}

	$data = get_post_meta( $post->ID, 'data_intervento', true );
	if ( 'revisione' === $tipo && $data && ! get_post_meta( $post->ID, 'data_prossima_scadenza', true ) ) {
		$next = DateTime::createFromFormat( 'Y-m-d', $data );
		if ( $next ) {
			$next->modify( '+2 years' );
			update_post_meta( $post->ID, 'data_prossima_scadenza', $next->format( 'Y-m-d' ) );
		}
	}
}
add_action( 'rest_after_insert_manutenzioni', 'mycar_after_insert_manutenzione' );

/* ---------------------------------------------------------------------------
 * Isolamento dei dati: via REST ogni utente, amministratori compresi, accede
 * solo ai propri contenuti
 * ------------------------------------------------------------------------- */

/**
 * Limita gli elenchi all'utente corrente. Sovrascrive anche i parametri REST
 * `author` e `author_exclude` (author__in / author__not_in): WP_Query li
 * combinerebbe con `author`, permettendo di aggirare il filtro.
 */
function mycar_restrict_to_author( $args ) {
	unset( $args['author'], $args['author__not_in'] );
	$args['author__in'] = array( get_current_user_id() );
	return $args;
}
add_filter( 'rest_manutenzioni_query', 'mycar_restrict_to_author' );
add_filter( 'rest_veicoli_query', 'mycar_restrict_to_author' );

/**
 * Blocca lettura, modifica ed eliminazione per ID dei contenuti altrui.
 * Risponde 404 (come per un ID inesistente) e non 403, che farebbe uscire
 * l'utente dall'app.
 */
function mycar_restrict_single_to_author( $response, $handler, $request ) {
	if ( is_wp_error( $response ) || ! preg_match( '#^/wp/v2/(manutenzioni|veicoli)/\d+#i', $request->get_route() ) ) {
		return $response;
	}
	// Stesso parametro usato dal controller core, che può arrivare anche da query string o body.
	$post = get_post( (int) $request['id'] );
	if ( $post && in_array( $post->post_type, array( 'manutenzioni', 'veicoli' ), true ) && (int) $post->post_author !== get_current_user_id() ) {
		return new WP_Error( 'rest_post_invalid_id', 'Contenuto non trovato.', array( 'status' => 404 ) );
	}
	return $response;
}
add_filter( 'rest_request_before_callbacks', 'mycar_restrict_single_to_author', 10, 3 );

/* ---------------------------------------------------------------------------
 * Accesso REST solo ad utenti autenticati sulle risorse del plugin
 * ------------------------------------------------------------------------- */
function mycar_require_auth( $result ) {
	if ( ! empty( $result ) ) {
		return $result;
	}
	$route = isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
	if ( preg_match( '#/wp/v2/(manutenzioni|veicoli|tipo_manutenzione)#', $route ) && ! is_user_logged_in() ) {
		return new WP_Error( 'mycar_non_autenticato', 'Autenticazione richiesta.', array( 'status' => 401 ) );
	}
	return $result;
}
add_filter( 'rest_authentication_errors', 'mycar_require_auth', 20 );

/* ---------------------------------------------------------------------------
 * CORS
 * ------------------------------------------------------------------------- */
function mycar_send_cors_headers( $value ) {
	$origin  = isset( $_SERVER['HTTP_ORIGIN'] ) ? esc_url_raw( wp_unslash( $_SERVER['HTTP_ORIGIN'] ) ) : '';
	$allowed = mycar_allowed_origins();

	if ( $origin && in_array( $origin, $allowed, true ) ) {
		header( 'Access-Control-Allow-Origin: ' . $origin );
		header( 'Vary: Origin', false );
		header( 'Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS' );
		header( 'Access-Control-Allow-Headers: Authorization, Content-Type, X-WP-Nonce' );
		header( 'Access-Control-Expose-Headers: X-WP-Total, X-WP-TotalPages' );
		header( 'Access-Control-Max-Age: 600' );
	}
	return $value;
}

function mycar_init_cors() {
	remove_filter( 'rest_pre_serve_request', 'rest_send_cors_headers' );
	add_filter( 'rest_pre_serve_request', 'mycar_send_cors_headers' );
}
add_action( 'rest_api_init', 'mycar_init_cors', 15 );

// Risponde alle preflight OPTIONS prima del routing REST (compatibile con jwt-auth).
function mycar_handle_preflight() {
	if ( isset( $_SERVER['REQUEST_METHOD'] ) && 'OPTIONS' === $_SERVER['REQUEST_METHOD'] && false !== strpos( isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : '', '/wp-json/' ) ) { // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
		mycar_send_cors_headers( null );
		status_header( 204 );
		exit;
	}
}
add_action( 'init', 'mycar_handle_preflight', 1 );

register_activation_hook( __FILE__, function () {
	mycar_register_content_types();
	flush_rewrite_rules();
} );
register_deactivation_hook( __FILE__, 'flush_rewrite_rules' );
