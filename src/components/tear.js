/**
 * Interactive Perforation & Tear Component for Keepsake
 *
 * Provides realistic paper tearing physics, jittered perforation SVGs,
 * progressive jagged-edge clip reveals, snap-back (<40%) / drop-away (>=40%) separation,
 * and Web Audio sound feedback.
 */

import { sound } from '../audio/audio.js';
import { esc } from './safety.js';

/**
 * Generates an organic jagged SVG path string for realistic torn paper fibers.
 * @param {number} length - Total length of the tear in pixels
 * @param {'horizontal'|'vertical'} orientation
 * @param {number} [segmentSize=8] - Distance between fiber peaks
 * @param {number} [jitter=3] - Amplitude of fiber jaggedness
 * @returns {string} - SVG path 'd' attribute string
 */
export function generateJaggedPath(length, orientation = 'horizontal', segmentSize = 7, jitter = 2.5) {
  const steps = Math.ceil(length / segmentSize);
  let path = 'M 0 0 ';

  for (let i = 1; i <= steps; i++) {
    const pos = Math.min(i * segmentSize, length);
    // Pseudorandom organic fiber offset
    const offset = (Math.sin(i * 1.8) * 0.4 + (Math.random() - 0.5)) * jitter * 2;

    if (orientation === 'horizontal') {
      path += `L ${pos.toFixed(1)} ${offset.toFixed(1)} `;
    } else {
      path += `L ${offset.toFixed(1)} ${pos.toFixed(1)} `;
    }
  }

  return path.trim();
}

/**
 * Creates a jittered dotted perforation SVG line.
 * @param {number} length
 * @param {'horizontal'|'vertical'} orientation
 * @returns {SVGElement}
 */
export function createPerforationSvg(length, orientation = 'horizontal') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', `perforation-svg perforation--${orientation}`);
  
  if (orientation === 'horizontal') {
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '12');
    svg.setAttribute('viewBox', `0 -6 ${length} 12`);
    svg.style.overflow = 'visible';

    // Jittered dashed line
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    let d = 'M 0 0 ';
    for (let x = 0; x <= length; x += 10) {
      const yOffset = (Math.sin(x * 0.5) * 0.5 + (Math.random() - 0.5) * 0.75).toFixed(1);
      d += `L ${x} ${yOffset} `;
    }
    path.setAttribute('d', d);
    path.setAttribute('stroke', 'rgba(24, 24, 27, 0.45)');
    path.setAttribute('stroke-width', '1.5');
    path.setAttribute('stroke-dasharray', '4 5');
    path.setAttribute('fill', 'none');
    svg.appendChild(path);
  } else {
    svg.setAttribute('width', '12');
    svg.setAttribute('height', '100%');
    svg.setAttribute('viewBox', `-6 0 12 ${length}`);
    svg.style.overflow = 'visible';

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    let d = 'M 0 0 ';
    for (let y = 0; y <= length; y += 10) {
      const xOffset = (Math.sin(y * 0.5) * 0.5 + (Math.random() - 0.5) * 0.75).toFixed(1);
      d += `L ${xOffset} ${y} `;
    }
    path.setAttribute('d', d);
    path.setAttribute('stroke', 'rgba(24, 24, 27, 0.45)');
    path.setAttribute('stroke-width', '1.5');
    path.setAttribute('stroke-dasharray', '4 5');
    path.setAttribute('fill', 'none');
    svg.appendChild(path);
  }

  return svg;
}

/**
 * Creates an interactive Tearable Paper container.
 *
 * @param {Object} options
 * @param {'receipt'|'ticket'|'telegram'} [options.variant='receipt'] - Base paper variant style
 * @param {'horizontal'|'vertical'} [options.orientation='horizontal'] - Perforation direction
 * @param {string} [options.position='68%'] - Perforation split position (CSS percentage or px)
 * @param {string|HTMLElement} [options.primaryContent=''] - Content for main base piece
 * @param {string|HTMLElement} [options.tearContent=''] - Content for the tearable stub / coupon piece
 * @param {Function} [options.onTornComplete] - Callback fired on successful separation
 * @param {string} [options.tearLabel='TEAR HERE'] - Hint label shown along perforation
 * @param {boolean} [options.showGrip=true] - Whether to display the interactive scissors tear-tab
 * @returns {HTMLDivElement} - The interactive container element
 */
export function createTearablePaper(options = {}) {
  const {
    variant = 'receipt',
    orientation = 'horizontal',
    position = orientation === 'horizontal' ? '68%' : '72%',
    primaryContent = '',
    tearContent = '',
    onTornComplete = null,
    tearLabel = 'TEAR HERE',
    showGrip = true
  } = options;

  const container = document.createElement('div');
  container.className = `tearable-paper-container tearable--${orientation} paper paper--${variant}`;
  container.dataset.torn = 'false';

  // Inner wrapper
  const wrapper = document.createElement('div');
  wrapper.className = 'tearable-inner-wrapper';

  // Piece A (Main / Stationary Piece)
  const pieceA = document.createElement('div');
  pieceA.className = 'tear-piece tear-piece--primary';
  const pieceAContent = document.createElement('div');
  pieceAContent.className = 'paper-content';
  if (typeof primaryContent === 'string') {
    pieceAContent.innerHTML = primaryContent;
  } else if (primaryContent instanceof HTMLElement) {
    pieceAContent.appendChild(primaryContent);
  }
  pieceA.appendChild(pieceAContent);

  // Perforation Boundary & Interaction Track
  const perfLine = document.createElement('div');
  perfLine.className = `perforation-boundary perforation-boundary--${orientation}`;

  // Interactive tear grip / tab
  const grip = document.createElement('div');
  grip.className = `tear-grip tear-grip--${orientation}`;
  grip.tabIndex = 0;
  grip.setAttribute('role', 'button');
  grip.innerHTML = `
    <span class="grip-arrow">✂</span>
    <span class="grip-label mono">${esc(tearLabel)}</span>
  `;
  
  if (!showGrip) {
    grip.style.display = 'none';
  }

  perfLine.appendChild(grip);

  // Piece B (Detachable / Torn Stub Piece)
  const pieceB = document.createElement('div');
  pieceB.className = 'tear-piece tear-piece--detachable';
  const pieceBContent = document.createElement('div');
  pieceBContent.className = 'paper-content';
  if (typeof tearContent === 'string') {
    pieceBContent.innerHTML = tearContent;
  } else if (tearContent instanceof HTMLElement) {
    pieceBContent.appendChild(tearContent);
  }
  pieceB.appendChild(pieceBContent);

  // Jagged edge overlays
  const jaggedEdge = document.createElement('div');
  jaggedEdge.className = `jagged-tear-edge jagged--${orientation}`;

  // Assemble
  wrapper.appendChild(pieceA);
  wrapper.appendChild(perfLine);
  wrapper.appendChild(pieceB);
  wrapper.appendChild(jaggedEdge);
  container.appendChild(wrapper);

  // Layout sizing based on position
  if (orientation === 'horizontal') {
    pieceA.style.flex = `0 0 ${position}`;
    pieceB.style.flex = '1 1 auto';
  } else {
    pieceA.style.flex = `0 0 ${position}`;
    pieceB.style.flex = '1 1 auto';
  }

  // Interaction State
  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let currentProgress = 0;
  let isTorn = false;

  const getTrackLength = () => {
    return orientation === 'horizontal' ? container.clientWidth : container.clientHeight;
  };

  const updateTearVisuals = (progress) => {
    currentProgress = Math.max(0, Math.min(1, progress));

    if (orientation === 'horizontal') {
      const rot = currentProgress * 7;
      const translateY = currentProgress * 24;
      const translateX = currentProgress * 6;
      const shadowIntensity = 0.2 + currentProgress * 0.3;

      pieceB.style.transform = `translate3d(${translateX}px, ${translateY}px, 0) rotate(${rot}deg)`;
      pieceB.style.transformOrigin = 'left top';
      pieceB.style.boxShadow = currentProgress > 0.05 
        ? `0 ${8 + currentProgress * 12}px ${16 + currentProgress * 10}px rgba(0,0,0,${shadowIntensity.toFixed(2)})`
        : '';
    } else {
      const rot = currentProgress * 6;
      const translateX = currentProgress * 28;
      const translateY = currentProgress * 8;
      const shadowIntensity = 0.2 + currentProgress * 0.3;

      pieceB.style.transform = `translate3d(${translateX}px, ${translateY}px, 0) rotate(${rot}deg)`;
      pieceB.style.transformOrigin = 'top left';
      pieceB.style.boxShadow = currentProgress > 0.05 
        ? `${8 + currentProgress * 12}px 8px ${16 + currentProgress * 10}px rgba(0,0,0,${shadowIntensity.toFixed(2)})`
        : '';
    }

    // Adjust grip opacity/indicator
    if (showGrip) {
      grip.style.opacity = (1 - currentProgress * 1.5).toString();
    }
  };

  const onPointerDown = (e) => {
    if (isTorn || !showGrip) return;
    isDragging = true;
    startX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
    startY = e.clientY || (e.touches && e.touches[0].clientY) || 0;

    pieceB.style.transition = 'none';
    grip.style.transition = 'none';

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('touchmove', onPointerMove);
    window.addEventListener('touchend', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('touchcancel', onPointerCancel);
  };

  const onPointerMove = (e) => {
    if (!isDragging || isTorn || !showGrip) return;
    const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
    const clientY = e.clientY || (e.touches && e.touches[0].clientY) || 0;

    const deltaX = clientX - startX;
    const deltaY = clientY - startY;
    const trackLen = getTrackLength() || 300;

    const dragDelta = orientation === 'horizontal' 
      ? Math.max(deltaX * 0.7, deltaY * 1.2)
      : Math.max(deltaY * 0.7, deltaX * 1.2);

    const progress = Math.max(0, dragDelta / (trackLen * 0.45));
    updateTearVisuals(progress);
  };

  const stopDragging = () => {
    isDragging = false;
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('touchmove', onPointerMove);
    window.removeEventListener('touchend', onPointerUp);
    window.removeEventListener('pointercancel', onPointerCancel);
    window.removeEventListener('touchcancel', onPointerCancel);
  };

  // The browser took over the gesture: put the stub back
  const onPointerCancel = () => {
    if (!isDragging) return;
    stopDragging();
    snapBack();
  };

  const onPointerUp = () => {
    if (!isDragging) return;
    stopDragging();

    pieceB.style.transition = 'transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.2), box-shadow 0.35s ease';
    grip.style.transition = 'opacity 0.25s ease';

    if (currentProgress >= 0.40) {
      // Complete Tear (>40% threshold)
      completeTear();
    } else {
      // Snap Back (<40% threshold)
      snapBack();
    }
  };

  const snapBack = () => {
    currentProgress = 0;
    pieceB.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';
    pieceB.style.boxShadow = '';
    if (showGrip) grip.style.opacity = '1';
  };

  const completeTear = () => {
    isTorn = true;
    container.dataset.torn = 'true';
    container.classList.add('is-torn');

    // Synthesize Tear Audio
    sound.playTear(0.35, 1.1);

    if (orientation === 'horizontal') {
      pieceB.style.transform = 'translate3d(14px, 48px, 0) rotate(8.5deg)';
      pieceB.style.boxShadow = '0 16px 28px rgba(0,0,0,0.38)';
    } else {
      pieceB.style.transform = 'translate3d(48px, 16px, 0) rotate(7.5deg)';
      pieceB.style.boxShadow = '16px 12px 28px rgba(0,0,0,0.38)';
    }

    grip.style.display = 'none';

    const eventPayload = {
      container,
      pieceA,
      pieceB,
      orientation,
      variant
    };

    if (typeof onTornComplete === 'function') {
      onTornComplete(eventPayload);
    }

    container.dispatchEvent(new CustomEvent('paper:torn', {
      bubbles: true,
      detail: eventPayload
    }));
  };

  // Reset method
  container.resetTear = () => {
    isTorn = false;
    currentProgress = 0;
    container.dataset.torn = 'false';
    container.classList.remove('is-torn');
    pieceB.style.transition = 'transform 0.3s ease, box-shadow 0.3s ease';
    pieceB.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';
    pieceB.style.boxShadow = '';
    if (showGrip) {
      grip.style.display = 'flex';
      grip.style.opacity = '1';
    }
  };

  // Attach pointer events to grip & detachable piece
  if (showGrip) {
    grip.addEventListener('pointerdown', onPointerDown);
    grip.addEventListener('keydown', (e) => {
      if (isTorn || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      pieceB.style.transition = 'transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.2), box-shadow 0.35s ease';
      completeTear();
    });
    pieceB.addEventListener('pointerdown', onPointerDown);
  }

  return container;
}

// Global browser window fallback
if (typeof window !== 'undefined') {
  window.createTearablePaper = createTearablePaper;
  window.Keepsake = window.Keepsake || {};
  window.Keepsake.createTearablePaper = createTearablePaper;
}
