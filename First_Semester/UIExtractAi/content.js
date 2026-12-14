// content.js - High-accuracy DOM scanner, delta-slice full-page capture & interactive inspector toggle
(() => {
  if (window.__UI_EXTRACT_AI_INITIALIZED__) return;
  window.__UI_EXTRACT_AI_INITIALIZED__ = true;

  // --- Color & Luminance Math ---
  let sharedColorCtx = null;
  function getColorCanvasCtx() {
    if (!sharedColorCtx && typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      sharedColorCtx = canvas.getContext('2d', { willReadFrequently: true });
    }
    return sharedColorCtx;
  }

  function parseColorToHex(colorStr) {
    if (!colorStr || typeof colorStr !== 'string') return null;
    const trimmed = colorStr.trim().toLowerCase();
    if (!trimmed || trimmed === 'transparent' || trimmed.startsWith('rgba(0, 0, 0, 0)')) return null;

    // Fast path for rgb/rgba computed styles
    const rgbMatch = trimmed.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?\s*\)$/);
    if (rgbMatch) {
      if (rgbMatch[4] !== undefined && parseFloat(rgbMatch[4]) === 0) return null;
      const r = Math.min(255, Math.max(0, parseInt(rgbMatch[1], 10)));
      const g = Math.min(255, Math.max(0, parseInt(rgbMatch[2], 10)));
      const b = Math.min(255, Math.max(0, parseInt(rgbMatch[3], 10)));
      const toHex = (n) => n.toString(16).padStart(2, '0');
      return ('#' + toHex(r) + toHex(g) + toHex(b)).toUpperCase();
    }

    try {
      const ctx = getColorCanvasCtx();
      if (!ctx) return null;
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = trimmed;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      if (a === 0) return null;
      const toHex = (n) => n.toString(16).padStart(2, '0');
      return ('#' + toHex(r) + toHex(g) + toHex(b)).toUpperCase();
    } catch {
      return null;
    }
  }

  function getLuminance(hex) {
    if (!hex) return 0.5;
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const toLinear = (c) => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  }

  function getSaturation(hex) {
    if (!hex || hex.length < 7) return 0;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return (max - min) / 255;
  }

  // --- Safe CSS Variable Scanner ---
  function extractCSSVariables() {
    const vars = {};
    Array.from(document.styleSheets).forEach(sheet => {
      try {
        const rules = sheet.cssRules || sheet.rules;
        if (!rules) return;
        Array.from(rules).forEach(rule => {
          if (rule.style && (rule.selectorText === ':root' || rule.selectorText === 'html' || rule.selectorText === 'body')) {
            for (let i = 0; i < rule.style.length; i++) {
              const prop = rule.style[i];
              if (prop && prop.startsWith('--')) {
                vars[prop] = rule.style.getPropertyValue(prop).trim();
              }
            }
          }
        });
      } catch (e) {
        // Cross-origin stylesheet - safe skip
      }
    });

    try {
      const rootStyles = window.getComputedStyle(document.documentElement);
      for (let i = 0; i < rootStyles.length; i++) {
        const prop = rootStyles[i];
        if (prop && prop.startsWith('--') && !vars[prop]) {
          vars[prop] = rootStyles.getPropertyValue(prop).trim();
        }
      }
    } catch {}

    return vars;
  }

  // --- Google Fonts Discovery ---
  function extractGoogleFonts() {
    const links = [];
    document.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
      const href = link.getAttribute('href') || '';
      if (href.includes('fonts.googleapis.com') || href.includes('fonts.cdnfonts.com') || href.includes('typekit.net')) {
        links.push(href);
      }
    });
    return links;
  }

  // --- Inline SVG & Vector Icon Harvester ---
  function extractPageSvgs() {
    const svgs = [];
    const seenHashes = new Set();
    try {
      const svgNodes = document.querySelectorAll('svg');
      for (let i = 0; i < svgNodes.length; i++) {
        if (svgs.length >= 12) break;
        const svgEl = svgNodes[i];
        if (!svgEl || (svgEl.id && svgEl.id.startsWith('ui-extract-'))) continue;
        if (svgEl.closest && svgEl.closest('[id^="ui-extract-"]')) continue;

        const rect = svgEl.getBoundingClientRect();
        if (rect.width < 8 || rect.height < 8 || rect.width > 320 || rect.height > 320) continue;

        const rawOuter = svgEl.outerHTML || '';
        if (rawOuter.length < 30 || rawOuter.length > 12000) continue;

        // Deduplicate by inner path signature
        const pathSig = rawOuter.replace(/\s+/g, ' ').slice(0, 240);
        if (seenHashes.has(pathSig)) continue;
        seenHashes.add(pathSig);

        const ariaLabel = svgEl.getAttribute('aria-label') ||
                          svgEl.getAttribute('data-testid') ||
                          svgEl.querySelector('title')?.textContent ||
                          svgEl.closest('a, button')?.getAttribute('aria-label') ||
                          `Icon ${svgs.length + 1}`;
        const viewBox = svgEl.getAttribute('viewBox') || `0 0 ${Math.round(rect.width) || 24} ${Math.round(rect.height) || 24}`;

        svgs.push({
          name: String(ariaLabel).trim().slice(0, 24) || `Icon ${svgs.length + 1}`,
          viewBox,
          width: Math.round(rect.width) || 24,
          height: Math.round(rect.height) || 24,
          svgHtml: rawOuter
        });
      }
    } catch {}
    return svgs;
  }

  // --- Motion & Animation Token Extractor ---
  function extractMotionTokens() {
    const transitions = new Set();
    const easings = new Set();
    const keyframes = new Set();

    // Sample keyframes from accessible stylesheets
    Array.from(document.styleSheets).forEach(sheet => {
      try {
        const rules = sheet.cssRules || sheet.rules;
        if (!rules) return;
        Array.from(rules).forEach(rule => {
          if (rule.type === CSSRule.KEYFRAMES_RULE && rule.name) {
            keyframes.add(rule.name);
          }
        });
      } catch {}
    });

    // Sample interactive elements for transition durations & easing curves
    try {
      const interactiveEls = document.querySelectorAll('button, a, [role="button"], input, [class*="card" i], [class*="btn" i]');
      for (let i = 0; i < Math.min(interactiveEls.length, 60); i++) {
        const style = window.getComputedStyle(interactiveEls[i]);
        const dur = style.transitionDuration;
        const timing = style.transitionTimingFunction;
        if (dur && dur !== '0s' && !dur.startsWith('0s,')) {
          transitions.add(dur.split(',')[0].trim());
        }
        if (timing && timing !== 'ease' && !timing.startsWith('ease,')) {
          easings.add(timing.split(/\),\s*/)[0] + (timing.includes('cubic-bezier') && !timing.endsWith(')') ? ')' : ''));
        }
      }
    } catch {}

    return {
      durations: Array.from(transitions).slice(0, 4).length ? Array.from(transitions).slice(0, 4) : ['150ms', '200ms', '300ms'],
      easings: Array.from(easings).slice(0, 3).length ? Array.from(easings).slice(0, 3) : ['cubic-bezier(0.16, 1, 0.3, 1)'],
      keyframes: Array.from(keyframes).slice(0, 6)
    };
  }

  // --- Macro-Architecture Extractor ---
  function extractMacroComponents() {
    // 1. Headers / Navbars
    const navCandidates = document.querySelectorAll('header, nav, [role="banner"], [role="navigation"], .navbar, [class*="nav-"], [class*="header"]');
    const navbars = [];
    const processedNavEls = [];
    navCandidates.forEach(navEl => {
      if (navbars.length >= 2) return;
      if (navEl.id && navEl.id.startsWith('ui-extract-')) return;
      // Avoid capturing both header and the nav inside it
      if (processedNavEls.some(p => p.contains(navEl) || navEl.contains(p))) return;
      const rect = navEl.getBoundingClientRect();
      if (rect.width < 250 || rect.height < 30 || rect.height > 250) return;

      const style = window.getComputedStyle(navEl);
      const links = Array.from(navEl.querySelectorAll('a'))
        .map(a => (a.innerText || a.textContent || '').trim())
        .filter(t => t.length > 0 && t.length < 30)
        .slice(0, 8);

      const ctaBtn = navEl.querySelector('button, [role="button"], a.btn, a[class*="button"], a[class*="cta"]');
      const ctaText = ctaBtn ? (ctaBtn.innerText || ctaBtn.textContent || '').trim().slice(0, 25) : '';

      const logoEl = navEl.querySelector('img, svg, [class*="logo"]');
      const brandText = logoEl ? (logoEl.getAttribute('alt') || (navEl.querySelector('a')?.innerText || '').trim().slice(0, 20)) : '';

      processedNavEls.push(navEl);
      navbars.push({
        tag: navEl.tagName.toLowerCase(),
        brandText: brandText || 'Brand',
        links: links.length ? links : ['Home', 'Features', 'Pricing', 'Docs'],
        hasCta: !!ctaText,
        ctaText: ctaText || 'Get Started',
        bg: parseColorToHex(style.backgroundColor) || 'transparent',
        border: `${style.borderBottomWidth} ${style.borderBottomStyle} ${parseColorToHex(style.borderBottomColor) || '#27272a'}`,
        position: style.position || 'static',
        height: `${Math.round(rect.height)}px`
      });
    });

    // 2. Hero Sections
    const heroCandidates = document.querySelectorAll('main > section:first-child, header + section, section[class*="hero"], div[class*="hero"], section:first-of-type, [id*="hero"]');
    const heroes = [];
    heroCandidates.forEach(heroEl => {
      if (heroes.length >= 1) return;
      if (heroEl.id && heroEl.id.startsWith('ui-extract-')) return;
      const rect = heroEl.getBoundingClientRect();
      if (rect.width < 300 || rect.height < 150) return;

      const h1 = heroEl.querySelector('h1, h2, [class*="headline"], [class*="title"]');
      const headline = h1 ? (h1.innerText || h1.textContent || '').trim().slice(0, 100) : '';
      if (!headline) return;

      const p = heroEl.querySelector('p, [class*="subtitle"], [class*="description"]');
      const subheadline = p ? (p.innerText || p.textContent || '').trim().slice(0, 200) : '';

      const badgeEl = heroEl.querySelector('[class*="badge"], [class*="pill"], [class*="tag"], [class*="announcement"]');
      const badge = badgeEl ? (badgeEl.innerText || badgeEl.textContent || '').trim().slice(0, 40) : '';

      const buttons = Array.from(heroEl.querySelectorAll('button, a[role="button"], a[class*="btn"], a[class*="button"]'))
        .map(b => (b.innerText || b.textContent || '').trim().slice(0, 25))
        .filter(Boolean)
        .slice(0, 2);

      const style = window.getComputedStyle(heroEl);

      heroes.push({
        headline,
        subheadline,
        badge,
        primaryCta: buttons[0] || 'Start Free Trial',
        secondaryCta: buttons[1] || 'Live Demo',
        hasMedia: !!heroEl.querySelector('img, video, canvas, svg'),
        bg: parseColorToHex(style.backgroundColor) || 'transparent',
        align: style.textAlign || 'center'
      });
    });

    // 3. Pricing Grids
    let pricingCandidates = [];
    try {
      pricingCandidates = Array.from(document.querySelectorAll('section[id*="pricing"], section[class*="pricing"], div[id*="pricing"], div[class*="pricing"], section:has([class*="plan"])'));
    } catch {
      pricingCandidates = Array.from(document.querySelectorAll('section[id*="pricing"], section[class*="pricing"], div[id*="pricing"], div[class*="pricing"]'));
    }
    const pricing = [];
    pricingCandidates.forEach(priceSection => {
      if (pricing.length >= 1) return;
      if (priceSection.id && priceSection.id.startsWith('ui-extract-')) return;
      const cards = priceSection.querySelectorAll('[class*="card"], [class*="tier"], [class*="plan"], [class*="col"]');
      const tiers = [];
      cards.forEach(card => {
        if (tiers.length >= 4) return;
        const nameEl = card.querySelector('h3, h4, [class*="name"], [class*="title"]');
        const priceEl = card.querySelector('[class*="price"], [class*="amount"], strong, b');
        if (!nameEl && !priceEl) return;

        const name = nameEl ? (nameEl.innerText || nameEl.textContent || '').trim().slice(0, 30) : 'Standard';
        const price = priceEl ? (priceEl.innerText || priceEl.textContent || '').trim().slice(0, 20) : '$29/mo';
        const ctaBtn = card.querySelector('button, a');
        const cta = ctaBtn ? (ctaBtn.innerText || ctaBtn.textContent || '').trim().slice(0, 25) : 'Get Started';

        const features = Array.from(card.querySelectorAll('li'))
          .map(li => (li.innerText || li.textContent || '').trim().slice(0, 60))
          .filter(Boolean)
          .slice(0, 5);

        const cardClass = typeof card.className === 'string' ? card.className : (card.className?.baseVal || '');
        tiers.push({
          name,
          price,
          cta,
          features: features.length ? features : ['All Core Features', 'Unlimited Projects', 'Priority Support'],
          isHighlighted: cardClass.includes('popular') || cardClass.includes('pro') || cardClass.includes('featured')
        });
      });

      if (tiers.length > 0) {
        pricing.push({
          sectionTitle: (priceSection.querySelector('h2, h3')?.innerText || 'Flexible Pricing').trim().slice(0, 60),
          tiers
        });
      }
    });

    // 4. Footers
    const footerEl = document.querySelector('footer, [role="contentinfo"], [class*="footer"]');
    const footers = [];
    if (footerEl && !(footerEl.id && footerEl.id.startsWith('ui-extract-'))) {
      const rect = footerEl.getBoundingClientRect();
      if (rect.height > 40) {
        const style = window.getComputedStyle(footerEl);
        const colHeadings = Array.from(footerEl.querySelectorAll('h3, h4, h5, [class*="title"], strong'))
          .map(h => (h.innerText || h.textContent || '').trim().slice(0, 30))
          .filter(Boolean)
          .slice(0, 6);

        const copyrightMatch = (footerEl.innerText || footerEl.textContent || '').match(/(?:©|\(c\)|copyright)\s*\d{4}[^.\n]+/i);
        const copyright = copyrightMatch ? copyrightMatch[0].trim().slice(0, 60) : `© ${new Date().getFullYear()} All rights reserved.`;

        footers.push({
          copyright,
          columns: colHeadings.length ? colHeadings : ['Product', 'Solutions', 'Resources', 'Company'],
          bg: parseColorToHex(style.backgroundColor) || '#09090b',
          border: `${style.borderTopWidth} ${style.borderTopStyle} ${parseColorToHex(style.borderTopColor) || '#27272a'}`
        });
      }
    }

    return {
      navbars,
      heroes,
      pricing,
      footers
    };
  }

  // --- Main Full-Page Scanner ---
  function scanPage() {
    const cssVars = extractCSSVariables();
    const googleFontLinks = extractGoogleFonts();

    const chromaticColors = {};
    const textColors = {};
    const bgColors = {};
    const borderColors = {};

    const fontFamilies = new Set();
    const fontSizes = new Set();
    const fontWeights = new Set();
    const lineHeights = new Set();
    const borderRadii = new Set();
    const shadows = new Set();
    const spacingValues = new Set();
    const components = { buttons: [], cards: [], inputs: [] };

    const rootEl = document.body || document.documentElement;
    let surfaceColor = (document.body ? parseColorToHex(window.getComputedStyle(document.body).backgroundColor) : null) ||
                       (document.documentElement ? parseColorToHex(window.getComputedStyle(document.documentElement).backgroundColor) : null) ||
                       '#000000';

    const walker = rootEl ? document.createTreeWalker(rootEl, NodeFilter.SHOW_ELEMENT, null) : null;
    let currentNode = walker ? walker.nextNode() : null;
    let nodeCount = 0;

    while (currentNode && nodeCount < 2500) {
      nodeCount++;
      const el = currentNode;

      if (el.id && el.id.startsWith('ui-extract-')) {
        currentNode = walker.nextNode();
        continue;
      }

      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const style = window.getComputedStyle(el);
        const tagName = el.tagName.toLowerCase();
        const elClassStr = typeof el.className === 'string' ? el.className : (el.className?.baseVal || '');

        const bgHex = parseColorToHex(style.backgroundColor);
        const textColorHex = parseColorToHex(style.color);
        const borderHex = parseColorToHex(style.borderColor);

        // A. Background Surface Weighting
        if (bgHex) {
          const area = rect.width * rect.height;
          bgColors[bgHex] = (bgColors[bgHex] || 0) + area;

          const sat = getSaturation(bgHex);
          if (sat > 0.15) {
            let boost = 10;
            if (tagName === 'button' || el.getAttribute('role') === 'button' || el.classList.contains('btn') || elClassStr.includes('btn') || elClassStr.includes('button')) {
              boost = 1000;
            } else if (rect.width < 300 && rect.height < 80) {
              boost = 150;
            }
            chromaticColors[bgHex] = (chromaticColors[bgHex] || 0) + boost;
          }
        }

        // B. Direct Text Nodes
        const hasDirectText = Array.from(el.childNodes).some(n => n.nodeType === Node.TEXT_NODE && n.nodeValue.trim().length > 0);
        if (hasDirectText && textColorHex) {
          const textLen = (el.innerText || el.textContent || '').trim().length;
          if (textLen > 0) {
            const fSize = parseFloat(style.fontSize) || 14;
            textColors[textColorHex] = (textColors[textColorHex] || 0) + (fSize * Math.min(textLen, 40));

            const sat = getSaturation(textColorHex);
            if (sat > 0.18) {
              const isHeading = tagName.startsWith('h') || parseFloat(style.fontSize) >= 20 || parseFloat(style.fontWeight) >= 600;
              const boost = isHeading ? 600 : 80;
              chromaticColors[textColorHex] = (chromaticColors[textColorHex] || 0) + boost;
            }
          }
        }

        // C. Border Colors
        if (borderHex && style.borderWidth !== '0px') {
          borderColors[borderHex] = (borderColors[borderHex] || 0) + 1;
        }

        // D. Typography
        const font = style.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
        if (font && font !== 'inherit' && font !== 'sans-serif' && font !== 'serif' && font !== 'monospace') {
          fontFamilies.add(font);
        } else if (fontFamilies.size === 0 && font) {
          fontFamilies.add(font);
        }

        if (style.fontSize) fontSizes.add(style.fontSize);
        if (style.fontWeight) fontWeights.add(style.fontWeight);
        if (style.lineHeight && style.lineHeight !== 'normal') lineHeights.add(style.lineHeight);

        // E. Radii & Shadows
        const rVal = parseFloat(style.borderRadius);
        if (rVal > 0 && rVal <= 32) borderRadii.add(style.borderRadius);
        if (style.boxShadow && style.boxShadow !== 'none') shadows.add(style.boxShadow);

        // F. Spacing
        if (style.paddingTop && style.paddingTop !== '0px') spacingValues.add(style.paddingTop);
        if (style.gap && style.gap !== 'normal' && style.gap !== '0px') spacingValues.add(style.gap);

        // G. Components
        const isButton = tagName === 'button' || el.getAttribute('role') === 'button' || el.classList.contains('btn') || elClassStr.includes('btn') || elClassStr.includes('button');
        const isInput = tagName === 'input' || tagName === 'textarea' || tagName === 'select';
        const isCard = (rect.width > 200 && rect.height > 100 && (style.boxShadow !== 'none' || (style.borderWidth !== '0px' && style.borderRadius !== '0px')));

        if (isButton && components.buttons.length < 3) {
          const btnText = (el.innerText || el.textContent || '').trim().slice(0, 30);
          if (btnText && !components.buttons.some(b => b.text === btnText)) {
            components.buttons.push({
              text: btnText,
              bg: bgHex || '',
              color: textColorHex || '#000000',
              borderRadius: style.borderRadius || '8px',
              padding: `${style.paddingTop} ${style.paddingRight}`,
              fontWeight: style.fontWeight || '600',
              fontSize: style.fontSize || '14px'
            });
          }
        }

        if (isInput && components.inputs.length < 2) {
          components.inputs.push({
            placeholder: el.placeholder || 'email@...',
            bg: bgHex || '#000000',
            border: `${style.borderWidth} ${style.borderStyle} ${borderHex || '#27272a'}`,
            borderRadius: style.borderRadius || '8px',
            padding: `${style.paddingTop} ${style.paddingRight}`
          });
        }

        if (isCard && components.cards.length < 3) {
          const titleEl = el.querySelector('h2, h3, h4, [class*="title" i], [class*="heading" i], strong');
          const cardTitle = titleEl ? (titleEl.innerText || titleEl.textContent || '').trim().slice(0, 40) : '';
          const cardText = (el.innerText || el.textContent || '').trim().slice(0, 80);
          components.cards.push({
            title: cardTitle || 'Feature Card',
            text: cardText || 'Feature Item',
            bg: bgHex || '#111827',
            border: `${style.borderWidth} ${style.borderStyle} ${borderHex || '#27272a'}`,
            borderRadius: style.borderRadius || '12px',
            boxShadow: style.boxShadow,
            padding: `${style.paddingTop} ${style.paddingRight}`
          });
        }
      }
      currentNode = walker.nextNode();
    }

    const sortedBgs = Object.entries(bgColors).sort((a, b) => b[1] - a[1]);
    if (sortedBgs.length > 0) {
      surfaceColor = sortedBgs[0][0];
    }
    const isDarkSurface = getLuminance(surfaceColor) < 0.3;

    const sortedAccents = Object.entries(chromaticColors).sort((a, b) => b[1] - a[1]).map(e => e[0]);
    let primaryColor = sortedAccents[0] || (isDarkSurface ? '#FFFFFF' : '#000000');
    let accentColor = sortedAccents[1] || (isDarkSurface ? '#71717A' : '#94A3B8');

    // Fill button bg with actual detected primary if transparent
    components.buttons.forEach(btn => {
      if (!btn.bg) {
        btn.bg = primaryColor !== '#FFFFFF' && primaryColor !== '#000000' ? primaryColor : (isDarkSurface ? '#27272a' : '#f4f4f5');
      }
    });

    const sortedTexts = Object.entries(textColors).sort((a, b) => b[1] - a[1]).map(e => e[0]);
    let mainTextColor = isDarkSurface ? '#FFFFFF' : '#000000';
    let mutedTextColor = isDarkSurface ? '#949494' : '#71717A';

    sortedTexts.forEach(hex => {
      const lum = getLuminance(hex);
      if (isDarkSurface) {
        if (lum > 0.75 && mainTextColor === '#FFFFFF') mainTextColor = hex;
        if (lum >= 0.3 && lum <= 0.65 && mutedTextColor === '#949494') mutedTextColor = hex;
      } else {
        if (lum < 0.25 && mainTextColor === '#000000') mainTextColor = hex;
        if (lum >= 0.35 && lum <= 0.7 && mutedTextColor === '#71717A') mutedTextColor = hex;
      }
    });

    const sortedSizes = Array.from(fontSizes).sort((a, b) => parseFloat(a) - parseFloat(b));
    const typeScale = sortedSizes.slice(-5);

    const radiusList = Array.from(borderRadii);
    if (radiusList.length === 0) radiusList.push('8px', '12px');

    const spacingList = Array.from(spacingValues).sort((a, b) => parseFloat(a) - parseFloat(b)).slice(0, 8);
    if (spacingList.length === 0) spacingList.push('4px', '8px', '12px', '16px', '24px', '32px', '48px');

    const macro = extractMacroComponents();
    components.navbars = macro.navbars;
    components.heroes = macro.heroes;
    components.pricing = macro.pricing;
    components.footers = macro.footers;

    const svgs = extractPageSvgs();
    const motion = extractMotionTokens();

    return {
      title: document.title || 'Page Scan',
      url: window.location.href,
      domain: window.location.hostname,
      colors: {
        accents: [
          { hex: primaryColor },
          { hex: accentColor }
        ],
        backgrounds: [
          { hex: surfaceColor }
        ],
        text: [
          { hex: mainTextColor },
          { hex: mutedTextColor }
        ],
        borders: Object.keys(borderColors).map(hex => ({ hex }))
      },
      typography: {
        families: Array.from(fontFamilies).length ? Array.from(fontFamilies) : ['Inter', 'sans-serif'],
        sizes: typeScale.length ? typeScale : ['12px', '14px', '16px', '24px', '48px'],
        weights: Array.from(fontWeights).sort((a, b) => parseInt(a) - parseInt(b)),
        lineHeights: Array.from(lineHeights).slice(0, 3),
        googleFontLinks
      },
      radius: radiusList,
      shadows: Array.from(shadows).slice(0, 3),
      spacing: spacingList,
      motion,
      svgs,
      cssVariables: cssVars,
      components
    };
  }

  // --- Sticky / Fixed Element Suppression during scrolling capture ---
  function findFixedAndStickyElements() {
    const suppressed = [];
    try {
      const candidates = document.querySelectorAll(
        'header, nav, aside, dialog, [role="banner"], [role="navigation"], ' +
        '[class*="fixed" i], [class*="sticky" i], [class*="nav" i], [class*="header" i], [class*="banner" i], ' +
        '[class*="top" i], [class*="bottom" i], [class*="pin" i], [class*="bar" i], ' +
        '[style*="fixed"], [style*="sticky"], body > *'
      );
      const seen = new Set();
      for (let i = 0; i < candidates.length; i++) {
        const el = candidates[i];
        if (!el || seen.has(el)) continue;
        seen.add(el);
        if (el.id && el.id.startsWith('ui-extract-')) continue;
        const style = window.getComputedStyle(el);
        const pos = style.position;
        if (pos === 'fixed' || pos === 'sticky') {
          suppressed.push({
            el,
            prevVisibility: el.style.visibility,
            prevOpacity: el.style.opacity
          });
        }
      }
    } catch (err) {}
    return suppressed;
  }

  function suppressElements(list) {
    list.forEach(item => {
      item.el.style.visibility = 'hidden';
    });
  }

  function restoreElements(list) {
    list.forEach(item => {
      item.el.style.visibility = item.prevVisibility;
      item.el.style.opacity = item.prevOpacity;
    });
  }

  // --- Delta-Slice Full-Page Capture Engine ---
  function findScrollTarget() {
    const docEl = document.documentElement;
    const body = document.body;
    const docScroll = document.scrollingElement || docEl || body;

    const docHeight = Math.max(
      docScroll ? docScroll.scrollHeight : 0,
      docEl ? docEl.scrollHeight : 0,
      body ? body.scrollHeight : 0,
      docEl ? docEl.offsetHeight : 0,
      body ? body.offsetHeight : 0
    );

    const winHeight = window.innerHeight || 800;

    // Check if the window/document itself has significant scrollable overflow
    if (docHeight > winHeight + 30) {
      return {
        type: 'window',
        element: docScroll,
        totalHeight: docHeight,
        viewportHeight: winHeight,
        viewportWidth: window.innerWidth || 1280
      };
    }

    // If window doesn't have scrollable height, search for an internal container (SPAs, modern frameworks)
    const candidateSelectors = ['#root', '#__next', 'main', '#app', '.app', '[data-app]', '[role="main"]'];
    for (const sel of candidateSelectors) {
      try {
        const el = document.querySelector(sel);
        if (el && el.scrollHeight > winHeight + 30) {
          return {
            type: 'element',
            element: el,
            totalHeight: el.scrollHeight,
            viewportHeight: el.clientHeight || winHeight,
            viewportWidth: el.clientWidth || window.innerWidth || 1280
          };
        }
      } catch (e) {}
    }

    // Deep search among visible scrollable containers
    try {
      const allDivs = document.querySelectorAll('div, section, article');
      let bestEl = null;
      let maxH = 0;
      for (let i = 0; i < allDivs.length; i++) {
        const el = allDivs[i];
        if (el && el.clientHeight >= 250 && el.scrollHeight > winHeight + 30) {
          const style = window.getComputedStyle(el);
          if (style.overflowY === 'auto' || style.overflowY === 'scroll') {
            if (el.scrollHeight > maxH) {
              maxH = el.scrollHeight;
              bestEl = el;
            }
          }
        }
      }

      if (bestEl) {
        return {
          type: 'element',
          element: bestEl,
          totalHeight: bestEl.scrollHeight,
          viewportHeight: bestEl.clientHeight || winHeight,
          viewportWidth: bestEl.clientWidth || window.innerWidth || 1280
        };
      }
    } catch (e) {}

    return {
      type: 'window',
      element: docScroll,
      totalHeight: docHeight,
      viewportHeight: winHeight,
      viewportWidth: window.innerWidth || 1280
    };
  }

  function performScroll(target, y) {
    try {
      window.scrollTo({
        top: y,
        left: 0,
        behavior: 'instant'
      });
    } catch {
      window.scrollTo(0, y);
    }

    if (target && target.element) {
      try {
        if (typeof target.element.scrollTo === 'function') {
          target.element.scrollTo({
            top: y,
            left: 0,
            behavior: 'instant'
          });
        }
      } catch {}
      target.element.scrollTop = y;
    }

    if (document.documentElement) document.documentElement.scrollTop = y;
    if (document.body) document.body.scrollTop = y;

    window.dispatchEvent(new Event('scroll'));
  }

  function getActualScrollY(target) {
    const winY = window.scrollY || window.pageYOffset || 0;
    const docY = document.documentElement ? document.documentElement.scrollTop : 0;
    const bodyY = document.body ? document.body.scrollTop : 0;
    const elY = (target && target.element) ? target.element.scrollTop : 0;
    return Math.max(winY, docY, bodyY, elY);
  }

  let activeFullPagePromise = null;

  function captureFullPageStrips() {
    if (activeFullPagePromise) {
      return activeFullPagePromise;
    }
    activeFullPagePromise = runFullPageCapture().finally(() => {
      activeFullPagePromise = null;
    });
    return activeFullPagePromise;
  }

  async function runFullPageCapture() {
    const origX = window.scrollX || 0;
    const origY = window.scrollY || 0;

    const target = findScrollTarget();
    const origElScrollTop = target.element ? target.element.scrollTop : 0;

    let totalScrollHeight = target.totalHeight;
    const viewportHeight = target.viewportHeight;
    const viewportWidth = target.viewportWidth;
    
    let maxScroll = Math.max(0, totalScrollHeight - viewportHeight);
    const strips = [];
    let suppressedSticky = [];
    let userInterruptedScroll = false;

    const onUserScrollIntent = () => {
      userInterruptedScroll = true;
    };
    window.addEventListener('wheel', onUserScrollIntent, { passive: true, capture: true });
    window.addEventListener('touchmove', onUserScrollIntent, { passive: true, capture: true });

    // Temporarily disable smooth scroll and animations so window/element scrolls jump instantly without blur
    const disableSmoothStyle = document.createElement('style');
    disableSmoothStyle.id = 'ui-extract-no-smooth-scroll';
    disableSmoothStyle.textContent = `
      html, body, * {
        scroll-behavior: auto !important;
        transition-duration: 0s !important;
        animation-duration: 0s !important;
      }
    `;
    (document.head || document.documentElement).appendChild(disableSmoothStyle);

    try {
      // 1. Scroll to very top if not already there
      const initialActualY = getActualScrollY(target);
      if (initialActualY > 2) {
        performScroll(target, 0);
        await new Promise(r => setTimeout(r, 520));
      } else {
        await new Promise(r => setTimeout(r, 60));
      }

      const topStrip = await requestStrip();
      if (topStrip) {
        strips.push({
          actualY: 0,
          delta: viewportHeight,
          isFirst: true,
          dataUrl: topStrip
        });
      }

      // Suppress fixed/sticky elements during scrolling slices > 0 so they don't duplicate on every slice
      suppressedSticky = findFixedAndStickyElements();
      if (maxScroll > 0 && suppressedSticky.length > 0 && !userInterruptedScroll) {
        suppressElements(suppressedSticky);
      }

      // 2. Step downwards unless user manually scrolled
      let currentY = 0;
      let prevActualY = 0;
      const stepSize = Math.max(250, Math.floor(viewportHeight * 0.82));
      let sliceCount = 0;
      const maxSlices = 30; // Safety cap to avoid infinite loops on infinite scrolling pages

      while (currentY < maxScroll && sliceCount < maxSlices && !userInterruptedScroll) {
        currentY = Math.min(currentY + stepSize, maxScroll);
        performScroll(target, currentY);

        // Wait >= 500ms to stay strictly within Chrome's 2 calls/second rate limit
        await new Promise(r => setTimeout(r, 550));
        if (userInterruptedScroll) break;

        const actualY = getActualScrollY(target) || currentY;
        const delta = actualY - prevActualY;

        if (delta > 15) {
          const stripData = await requestStrip();
          if (stripData) {
            strips.push({
              actualY: actualY,
              delta: delta,
              isFirst: false,
              dataUrl: stripData
            });
            prevActualY = actualY;
            sliceCount++;
          }
        }

        // Re-check target height dynamically in case lazy loaded content expanded the page
        const updatedTarget = findScrollTarget();
        if (updatedTarget.totalHeight > totalScrollHeight) {
          totalScrollHeight = updatedTarget.totalHeight;
          maxScroll = Math.max(0, totalScrollHeight - viewportHeight);
        }

        if (actualY >= maxScroll) break;
      }
    } finally {
      window.removeEventListener('wheel', onUserScrollIntent, { capture: true });
      window.removeEventListener('touchmove', onUserScrollIntent, { capture: true });

      // Clean up temporary smooth-scroll suppression style
      disableSmoothStyle.remove();

      // Always restore fixed/sticky elements and scroll position (unless user took over scrolling)
      restoreElements(suppressedSticky);
      if (!userInterruptedScroll) {
        performScroll(target, origElScrollTop || origY);
        try {
          window.scrollTo(origX, origY);
        } catch {}
      }
    }

    return {
      viewportWidth,
      viewportHeight,
      totalHeight: strips.length > 1 ? (strips[strips.length - 1].actualY + viewportHeight) : viewportHeight,
      strips
    };
  }

  function requestStrip(retries = 2) {
    return new Promise(resolve => {
      function attempt(attemptsLeft) {
        if (!chrome.runtime?.id) return resolve(null);
        chrome.runtime.sendMessage({ action: 'CAPTURE_STRIP' }, res => {
          if (chrome.runtime.lastError || !res || !res.stripUrl) {
            if (attemptsLeft > 0) {
              setTimeout(() => attempt(attemptsLeft - 1), 650);
            } else {
              resolve(null);
            }
          } else {
            resolve(res.stripUrl);
          }
        });
      }
      attempt(retries);
    });
  }

  // --- Interactive Element Inspector (On / Off Toggle State) ---
  let isPickerActive = false;
  let pickerOverlay = null;
  let pickerBadge = null;
  let pickerToolbar = null;
  let hoveredElement = null;

  function startPicker() {
    if (pickerOverlay) stopPicker();
    isPickerActive = true;

    pickerOverlay = document.createElement('div');
    pickerOverlay.id = 'ui-extract-picker-overlay';

    pickerBadge = document.createElement('div');
    pickerBadge.id = 'ui-extract-picker-badge';
    pickerOverlay.appendChild(pickerBadge);

    pickerToolbar = document.createElement('div');
    pickerToolbar.id = 'ui-extract-picker-toolbar';
    pickerToolbar.innerHTML = `
      <span>🎯 <strong>Inspect Mode ON</strong>: Hover & Click any element to measure</span>
      <button id="ui-extract-cancel-btn">Exit (Esc)</button>
    `;

    const mountEl = document.body || document.documentElement;
    if (mountEl) {
      mountEl.appendChild(pickerOverlay);
      mountEl.appendChild(pickerToolbar);
    }

    document.getElementById('ui-extract-cancel-btn').addEventListener('click', stopPicker);
    document.addEventListener('mousemove', onPickerMouseMove, true);
    document.addEventListener('click', onPickerClick, true);
    document.addEventListener('keydown', onPickerKeyDown, true);
    document.addEventListener('contextmenu', onPickerContextMenu, true);

    if (chrome.runtime?.id) {
      chrome.runtime.sendMessage({ action: 'PICK_STATUS_UPDATE', isActive: true }, () => {
        if (chrome.runtime.lastError) {}
      });
    }
  }

  function onPickerMouseMove(e) {
    if (!pickerOverlay || !pickerBadge) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el || el === pickerOverlay || el === pickerToolbar || (pickerToolbar && pickerToolbar.contains(el))) return;

    hoveredElement = el;
    const rect = el.getBoundingClientRect();
    pickerOverlay.style.top = rect.top + 'px';
    pickerOverlay.style.left = rect.left + 'px';
    pickerOverlay.style.width = rect.width + 'px';
    pickerOverlay.style.height = rect.height + 'px';
    pickerOverlay.style.display = 'block';

    const tag = el.tagName.toLowerCase();
    const className = typeof el.className === 'string' && el.className ? '.' + el.className.split(' ')[0].slice(0, 15) : '';
    pickerBadge.innerText = `<${tag}${className}> ${Math.round(rect.width)}x${Math.round(rect.height)}`;
  }

  function cropElementFromDataUrl(dataUrl, rect) {
    return new Promise(resolve => {
      if (!dataUrl || !rect || rect.width <= 0 || rect.height <= 0) return resolve(null);
      const img = new Image();
      img.onload = () => {
        try {
          const vw = window.innerWidth || 1280;
          const dpr = img.width / vw || window.devicePixelRatio || 1;
          const sx = Math.max(0, Math.round(rect.left * dpr));
          const sy = Math.max(0, Math.round(rect.top * dpr));
          const sw = Math.min(img.width - sx, Math.round(rect.width * dpr));
          const sh = Math.min(img.height - sy, Math.round(rect.height * dpr));
          if (sw <= 2 || sh <= 2) return resolve(null);
          const canvas = document.createElement('canvas');
          canvas.width = sw;
          canvas.height = sh;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(null);
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    });
  }

  async function onPickerClick(e) {
    if (pickerToolbar && pickerToolbar.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();

    const el = hoveredElement;
    const rect = el ? el.getBoundingClientRect() : null;

    // Hide overlay and toolbar before capturing clean cropped element screenshot
    if (pickerOverlay) pickerOverlay.style.display = 'none';
    if (pickerToolbar) pickerToolbar.style.display = 'none';
    stopPicker();

    if (el && rect) {
      const style = window.getComputedStyle(el);

      // Wait 1 frame so overlay removal paints cleanly before captureVisibleTab
      await new Promise(r => requestAnimationFrame(() => setTimeout(r, 35)));
      const rawViewportShot = await requestStrip(1);
      const croppedDataUrl = rawViewportShot ? await cropElementFromDataUrl(rawViewportShot, rect) : null;

      const pickedData = {
        tagName: el.tagName.toLowerCase(),
        classes: typeof el.className === 'string' ? el.className : (el.className?.baseVal || ''),
        text: (el.innerText || el.textContent || '').trim().slice(0, 150),
        outerHTML: (el.outerHTML || '').slice(0, 5000),
        innerHTML: (el.innerHTML || '').slice(0, 5000),
        croppedScreenshot: croppedDataUrl,
        rect: {
          x: Math.round(rect.left),
          y: Math.round(rect.top),
          width: Math.round(rect.width),
          height: Math.round(rect.height)
        },
        styles: {
          bg: parseColorToHex(style.backgroundColor) || 'transparent',
          color: parseColorToHex(style.color) || '#000000',
          fontFamily: style.fontFamily,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          padding: `${style.paddingTop} ${style.paddingRight} ${style.paddingBottom} ${style.paddingLeft}`,
          margin: `${style.marginTop} ${style.marginRight} ${style.marginBottom} ${style.marginLeft}`,
          borderRadius: style.borderRadius,
          border: `${style.borderWidth} ${style.borderStyle} ${parseColorToHex(style.borderColor) || 'transparent'}`,
          boxShadow: style.boxShadow,
          transition: style.transition !== 'all 0s ease 0s' ? style.transition : '150ms cubic-bezier(0.16, 1, 0.3, 1)',
          display: style.display,
          width: `${Math.round(rect.width)}px`,
          height: `${Math.round(rect.height)}px`
        }
      };

      if (chrome.runtime?.id) {
        chrome.runtime.sendMessage({ action: 'PICK_RESULT', data: pickedData }, () => {
          if (chrome.runtime.lastError) {}
        });
      }
    }
  }

  function onPickerKeyDown(e) {
    if (e.key === 'Escape') {
      stopPicker();
    }
  }

  function onPickerContextMenu(e) {
    e.preventDefault();
    stopPicker();
  }

  function stopPicker() {
    isPickerActive = false;
    if (pickerOverlay) { pickerOverlay.remove(); pickerOverlay = null; }
    if (pickerToolbar) { pickerToolbar.remove(); pickerToolbar = null; }
    document.removeEventListener('mousemove', onPickerMouseMove, true);
    document.removeEventListener('click', onPickerClick, true);
    document.removeEventListener('keydown', onPickerKeyDown, true);
    document.removeEventListener('contextmenu', onPickerContextMenu, true);

    if (chrome.runtime?.id) {
      chrome.runtime.sendMessage({ action: 'PICK_STATUS_UPDATE', isActive: false }, () => {
        if (chrome.runtime.lastError) {}
      });
    }
  }

  // --- Message Listener ---
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (!request || typeof request !== 'object') return false;
    if (request.action === 'SCAN_PAGE') {
      try {
        const data = scanPage();
        sendResponse({ success: true, data });
      } catch (err) {
        sendResponse({ success: false, error: err.message });
      }
    } else if (request.action === 'CAPTURE_FULL_PAGE') {
      captureFullPageStrips().then(captureData => {
        sendResponse({ success: true, captureData });
      }).catch(err => {
        sendResponse({ success: false, error: err.message });
      });
      return true;
    } else if (request.action === 'PICK_START') {
      startPicker();
      sendResponse({ success: true, isPickerActive: true });
    } else if (request.action === 'PICK_STOP') {
      stopPicker();
      sendResponse({ success: true, isPickerActive: false });
    } else if (request.action === 'PICK_TOGGLE') {
      if (isPickerActive) {
        stopPicker();
      } else {
        startPicker();
      }
      sendResponse({ success: true, isPickerActive });
    } else if (request.action === 'PICK_STATUS') {
      sendResponse({ success: true, isPickerActive });
    }
    return false;
  });

  window.addEventListener('popstate', () => {
    try {
      chrome.runtime.sendMessage({ action: 'PAGE_NAVIGATED', url: window.location.href }, () => {
        if (chrome.runtime.lastError) { /* Context invalidated or listener missing */ }
      });
    } catch {}
  });
})();
