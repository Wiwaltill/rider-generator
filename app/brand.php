<?php
$design=$brand;
function ink(string $hex): string {
    $rgb=array_map(static function($pair){
        $n=hexdec($pair)/255;
        return $n<=0.04045?$n/12.92:(($n+0.055)/1.055)**2.4;
    },str_split(substr($hex,1),2));
    $luminance=0.2126*$rgb[0]+0.7152*$rgb[1]+0.0722*$rgb[2];
    return 1.05/($luminance+.05)>=4.5?'#ffffff':'#111111';
}
$header=$design['header_color'];
$primary=$design['primary_color'];
if(!preg_match('/^#[a-f0-9]{6}$/D',$header) || !preg_match('/^#[a-f0-9]{6}$/D',$primary)) return;
?>
<style nonce="<?= h($styleNonce) ?>">
:root {
    --header:<?= $header ?>;
    --header-ink:<?= ink($header) ?>;
    --brand:<?= $primary ?>;
    --brand-ink:<?= ink($primary) ?>;
    --brand-rgb:<?= implode(',',array_map('hexdec',str_split(substr($primary,1),2))) ?>;
}
header.bg-primary {background:var(--header)!important;color:var(--header-ink)!important}
.nav-pills .nav-link.active {background-color:var(--brand);color:var(--brand-ink)}
</style>
