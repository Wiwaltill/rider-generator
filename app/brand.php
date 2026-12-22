<?php
if(!$enabled) return;
$design=json_decode($config['brand'],true);
function ink(string $hex): string {
    $rgb=array_map(static function($pair){
        $n=hexdec($pair)/255;
        return $n<=0.04045?$n/12.92:(($n+0.055)/1.055)**2.4;
    },str_split(substr($hex,1),2));
    return (0.2126*$rgb[0]+0.7152*$rgb[1]+0.0722*$rgb[2])>0.179?'#000':'#fff';
}
$header=$design['header_color'];
$primary=$design['primary_color'];
if(!preg_match('/^#[a-f0-9]{6}$/D',$header) || !preg_match('/^#[a-f0-9]{6}$/D',$primary)) return;
?>
<style>
.navbar.bg-primary,header.bg-primary {background:<?= $header ?>!important}
.navbar .text-white,.navbar-brand,header.text-white {color:<?= ink($header) ?>!important}
.btn-primary,.nav-pills .nav-link.active,.dropdown-item.active {background-color:<?= $primary ?>;border-color:<?= $primary ?>;color:<?= ink($primary) ?>}
.btn-primary:hover{filter:brightness(.92)}
</style>
