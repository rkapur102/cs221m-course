/**
 * The screen's height with the browser's toolbars showing (100svh): it stays the same while a phone's
 * toolbar collapses or reappears during a swipe, so plots sized to it do not resize as the page moves.
 * Falls back to the window's height where svh is not supported.
 */
let probe: HTMLDivElement | undefined;
export function screenHeight(): number {
	if (typeof CSS === 'undefined' || !CSS.supports('height', '100svh')) return window.innerHeight;
	if (!probe || !probe.isConnected) {
		probe = document.createElement('div');
		probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
		document.body.appendChild(probe);
	}
	return probe.getBoundingClientRect().height || window.innerHeight;
}
