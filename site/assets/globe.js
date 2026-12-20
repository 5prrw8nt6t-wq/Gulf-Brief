/* The hero globe.
   A vector globe — country outlines and graticules over a dark sphere — rather than a
   photographic texture: nothing is loaded from a third party at runtime, and the three
   validated category hues keep their contrast against a flat navy surface.

   Markers are real DOM buttons on the htmlElements layer, so each one is clickable,
   focusable and carries its headline as an accessible name. Shape, not a fourth hue,
   carries the Economy category: a hollow ring instead of a solid dot.               */

window.BriefGlobe = (function () {
  const CAT_COLOUR = {
    middle_east: '#e76624',
    world: '#338ced',
    oman: '#00a888',
    economy: '#338ced',
  };

  const HOME = { lat: 25, lng: 52, altitude: 1.85 };   // opens on the Middle East
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let globe = null;
  let mount = null;
  let onSelect = () => {};
  let interacted = false;
  let stories = [];
  let activeId = null;

  function markerEl(story) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `mk mk-${story.category}` + (story.category === 'economy' ? ' mk-ring' : '');
    btn.style.setProperty('--mk', CAT_COLOUR[story.category] || CAT_COLOUR.world);
    btn.dataset.storyId = story.id;
    btn.setAttribute('aria-label', story.headline.en || story.headline.ar || 'story');
    btn.title = (story.place && (story.place.en || story.place.ar)) || '';
    btn.innerHTML = '<span class="mk-dot"></span><span class="mk-pulse"></span>';
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      flyTo(story);
      onSelect(story.id);
    });
    return btn;
  }

  function flyTo(story) {
    if (!globe) return;
    interacted = true;
    globe.controls().autoRotate = false;
    globe.pointOfView({ lat: story.lat, lng: story.lng, altitude: 1.25 }, reduceMotion ? 0 : 1100);
  }

  function setActive(id) {
    activeId = id;
    if (!mount) return;
    mount.querySelectorAll('.mk').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.storyId === id);
    });
  }

  async function init(mountEl, opts) {
    mount = mountEl;
    onSelect = (opts && opts.onSelect) || onSelect;

    if (typeof window.Globe !== 'function') throw new Error('globe library not loaded');
    // A WebGL context is required; some locked-down browsers and VMs have none.
    const probe = document.createElement('canvas');
    if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('no WebGL context');

    let countries = { features: [] };
    try {
      const res = await fetch('vendor/countries-110m.geo.json');
      if (res.ok) countries = await res.json();
    } catch { /* outlines are decoration — the globe still works without them */ }

    globe = window.Globe()(mountEl)
      .backgroundColor('rgba(0,0,0,0)')
      .showGlobe(true)
      .showAtmosphere(true)
      .atmosphereColor('#5aa9ff')
      .atmosphereAltitude(0.17)
      .showGraticules(true)
      .polygonsData(countries.features)
      .polygonAltitude(0.006)
      .polygonCapColor(() => 'rgba(26, 38, 80, 0.72)')
      .polygonSideColor(() => 'rgba(0,0,0,0)')
      .polygonStrokeColor(() => 'rgba(122, 160, 220, 0.42)')
      .htmlElementVisibilityModifier((el, isVisible) => {
        el.style.opacity = isVisible ? '1' : '0';
        el.style.pointerEvents = isVisible ? 'auto' : 'none';
      })
      .htmlLat((d) => d.lat)
      .htmlLng((d) => d.lng)
      .htmlAltitude(0.012)
      .htmlElement(markerEl);

    const mat = globe.globeMaterial();
    mat.color = new (mat.color.constructor)('#0b1430');
    mat.emissive = new (mat.emissive.constructor)('#071024');
    mat.emissiveIntensity = 0.5;
    mat.shininess = 0.1;

    const controls = globe.controls();
    controls.enableZoom = true;
    controls.minDistance = 160;
    controls.maxDistance = 600;
    controls.autoRotate = !reduceMotion;
    controls.autoRotateSpeed = 0.28;
    controls.addEventListener('start', () => {
      interacted = true;
      controls.autoRotate = false;
    });

    globe.pointOfView(HOME, 0);
    resize();
    window.addEventListener('resize', resize, { passive: true });

    // Give the reader a moment to see it turning, then settle on the region.
    if (!reduceMotion) {
      setTimeout(() => { if (!interacted) controls.autoRotate = false; }, 14000);
    }
    return globe;
  }

  function resize() {
    if (!globe || !mount) return;
    const r = mount.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) globe.width(r.width).height(r.height);
  }

  function setStories(list) {
    stories = list || [];
    if (!globe) return;
    globe.htmlElementsData(stories.filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lng)));
    setActive(activeId);
  }

  function recentre() {
    if (!globe) return;
    globe.pointOfView(HOME, reduceMotion ? 0 : 900);
  }

  return { init, setStories, setActive, flyTo, recentre, CAT_COLOUR };
})();
