/* Completion Code v2 (Google Classroom era, 12-21-2026).
   Look: SHA-58KK0723961-4072  (name letters - 11 mostly-digit characters - 4-digit check)
   Teacher rule: in the long middle part, find the DOUBLE LETTER. The 3 digits right after it are the score.
   The last 4 digits are a secret check that also includes WHICH activity made the code (window.CODE_ACT,
   e.g. '4-1/v2/modeling3'), so a code copied from another activity, or changed by hand, fails in Grade Tracker. */
window.makeCodeV2=function(name,score,key){
  var SECRET='tc-chem-2026-k7Q2';
  var L='ABCDEFGHJKLMNPQRSTUVWXYZ',D='0123456789',i;
  var seed=String(name).toLowerCase()+'|'+score+'|'+key,x=0;
  for(i=0;i<seed.length;i++)x=(x*31+seed.charCodeAt(i))>>>0;
  if(!x)x=1;
  var r=function(){x^=x<<13;x>>>=0;x^=x>>17;x^=x<<5;x>>>=0;return x/4294967296;};
  var pick=function(s){return s.charAt(Math.floor(r()*s.length));};
  var s1=(String(name).toUpperCase().replace(/[^A-Z]/g,'')+'XXX').slice(0,3);
  var sc=('00'+Math.max(0,Math.min(999,Math.round(score)))).slice(-3);
  var N=11,p=Math.floor(r()*7),dbl=pick(L),mid=[];
  mid[p]=dbl;mid[p+1]=dbl;for(i=0;i<3;i++)mid[p+2+i]=sc.charAt(i);
  for(i=0;i<N;i++){if(mid[i]!==undefined)continue;var c;
    do{c=r()<0.85?pick(D):pick(L);}while(/[A-Z]/.test(c)&&((i>0&&mid[i-1]===c)||(i<N-1&&mid[i+1]===c)));mid[i]=c;}
  var body=s1+'-'+mid.join('');
  return body+'-'+window.codeCheckV2(body,window.CODE_ACT||'');
};
window.codeCheckV2=function(body,act){
  var s=body+'|'+(act||'')+'|tc-chem-2026-k7Q2',h=2166136261,i;
  for(i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}
  return ('000'+(h%10000)).slice(-4);
};
