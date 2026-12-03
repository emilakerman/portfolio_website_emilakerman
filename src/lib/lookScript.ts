/*
 * Runs before the page first paints and decides how the site looks for this
 * visit, so nothing flashes in the wrong colours.
 *
 * It reads the visitor's saved choice from local storage ("random" unless
 * they picked one in the footer) and writes two attributes on <html>:
 *   data-look-choice  random | aurora | dystopia   what they chose
 *   data-look         aurora | dystopia            what this visit shows
 * "random" is a coin flip on every page load. Adding ?look=dystopia or
 * ?look=aurora to the address overrides the look for that one load.
 *
 * No hooks or browser-only imports here: the server renders this string.
 */
export const LOOK_STORAGE_KEY = 'look';

export const LOOK_SCRIPT = `(function(){var d=document.documentElement,c='random',l;try{var s=localStorage.getItem('${LOOK_STORAGE_KEY}');if(s==='aurora'||s==='dystopia')c=s;var q=new URLSearchParams(location.search).get('look');if(q==='aurora'||q==='dystopia')l=q}catch(e){}d.dataset.lookChoice=c;d.dataset.look=l||(c==='random'?(Math.random()<0.5?'dystopia':'aurora'):c)})()`;
