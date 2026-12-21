/* Completion Code v2 (Google Classroom era, 12-21-2026).
   Look: SHA-7KRR072M4P-X9TB  (name letters - 10 mixed characters - 4-character check)
   Teacher rule: in the long middle part, find the DOUBLE LETTER. The 3 digits right after it are the score.
   The last 4 characters are a secret check, so changing any character makes the code fail in Grade Tracker. */
window.makeCodeV2=function(name,score,key){
  var SECRET='tc-chem-2026-k7Q2';
  var L='ABCDEFGHJKLMNPQRSTUVWXYZ',D='23456789',M=L+D,i;
  var seed=String(name).toLowerCase()+'|'+score+'|'+key,x=0;
  for(i=0;i<seed.length;i++)x=(x*31+seed.charCodeAt(i))>>>0;
  if(!x)x=1;
  var r=function(){x^=x<<13;x>>>=0;x^=x>>17;x^=x<<5;x>>>=0;return x/4294967296;};
  var pick=function(s){return s.charAt(Math.floor(r()*s.length));};
  var s1=(String(name).toUpperCase().replace(/[^A-Z]/g,'')+'XXX').slice(0,3);
  var sc=('00'+Math.max(0,Math.min(999,Math.round(score)))).slice(-3);
  var p=Math.floor(r()*6),dbl=pick(L),mid=[];
  mid[p]=dbl;mid[p+1]=dbl;for(i=0;i<3;i++)mid[p+2+i]=sc.charAt(i);
  for(i=0;i<10;i++){if(mid[i]!==undefined)continue;var c;
    do{c=pick(M);}while((i>0&&mid[i-1]===c)||(i<9&&mid[i+1]===c));mid[i]=c;}
  var body=s1+'-'+mid.join('');
  return body+'-'+window.codeCheckV2(body);
};
window.codeCheckV2=function(body){
  var M='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',s=body+'|tc-chem-2026-k7Q2',h=2166136261,i,out='';
  for(i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}
  for(i=0;i<4;i++){out+=M.charAt(h&31);h=(h>>>5)|((h&31)<<27);h>>>=0;}
  return out;
};
