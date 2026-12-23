<?php
namespace Daymark;
if ( ! on( 'homepage' ) && ! is_home() ) { get_template_part( 'page' ); return; }
get_template_part( 'home' );