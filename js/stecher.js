// Hintergrundprozess: sticht die Motive, damit die Oberfläche flüssig bleibt
import {stechen} from './stich.js';
onmessage=async({data:{id,motiv,arg}})=>{try{postMessage({id,bild:await stechen(motiv,arg)})}catch(e){postMessage({id,fehler:String(e)})}};
