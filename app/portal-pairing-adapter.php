<?php
declare(strict_types=1);
require_once __DIR__.'/portal-pairing/Wizard.php';

$pairOld=$config;
PortalSuitePairing\Wizard::handle([
 'admin'=>$isAdmin,'actor'=>(string)($user['id']??''),'csrf'=>$_SESSION['csrf'],'csrf_name'=>'csrf',
 'application'=>'rider-generator','name'=>'Rider Generator','start'=>$base.'/','callback'=>$callback,
 'return'=>'./?page=system#portal','return_absolute'=>$base.'/index.php?page=system','team'=>'./?page=team','script'=>'portal-pairing.js',
 'current'=>$pairOld?['issuer'=>$pairOld['issuer'],'client_id'=>$pairOld['client'],'key'=>$pairOld['secret']]:null,
 'save'=>static function(array $c)use($db,$callback):void{
  $portal=new Portal($c['issuer'],$c['client_id'],$c['key']);$brand=portalBrand($portal,$callback,true);
  savePortalConnection($db,$c['issuer'],$c['client_id'],$c['key'],$brand,$portal->accounts(),false);
 }
]);
