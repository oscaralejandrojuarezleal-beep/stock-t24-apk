
(function(){
if(t24DTInstalarControl_())return;
var intentos=0;
var intervalo=setInterval(function(){
intentos++;
if(t24DTInstalarControl_()||intentos>=30){
clearInterval(intervalo);
}
},500);
})();

;

