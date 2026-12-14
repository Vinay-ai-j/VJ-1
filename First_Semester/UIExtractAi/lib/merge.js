// lib/merge.js - Design Merge & Multi-Site Synthesis Engine
import { getColorHex, getFontFamily, getRadius } from './exporters.js';

/**
 * Merges multiple design systems from the user's library into a unified, namespaced blueprint
 * with conflict detection and unified AI prompt generation.
 */
export function mergeDesignSystems(snaps = [], selectedIds = []) {
  if (!Array.isArray(snaps) || snaps.length === 0) return null;
  const validSnaps = snaps.filter(s => s && typeof s === 'object');
  if (validSnaps.length === 0) return null;
  const selectedSnaps = Array.isArray(selectedIds) && selectedIds.length > 0
    ? validSnaps.filter(s => selectedIds.includes(s.id))
    : validSnaps;
  if (selectedSnaps.length === 0) return null;

  const namespacedTokens = {};
  const conflicts = [];
  const primaryColors = [];
  const fonts = [];
  const allComponents = [];

  selectedSnaps.forEach((snap, idx) => {
    const slug = (snap.title || `site_${idx + 1}`).toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 12);
    const primColor = getColorHex(snap.colors?.accents?.[0] || snap.colors?.accents, getColorHex(snap.colors?.text?.[0] || snap.colors?.text, '#3b82f6'));
    const snapFont = getFontFamily(snap.typography?.families, 'Inter');
    const snapRadius = getRadius(snap.radius, 0, '8px');
    namespacedTokens[slug] = {
      title: snap.title,
      url: snap.url,
      primaryColor: primColor,
      font: snapFont,
      radius: snapRadius,
      components: snap.components || {}
    };

    primaryColors.push({ slug, site: snap.title, color: primColor });
    fonts.push({ slug, site: snap.title, font: snapFont });
    
    if (Array.isArray(snap.components?.buttons)) {
      snap.components.buttons.filter(b => b && typeof b === 'object').forEach(b => allComponents.push({ ...b, sourceSite: snap.title || 'Site', type: 'Button' }));
    }
    if (Array.isArray(snap.components?.cards)) {
      snap.components.cards.filter(c => c && typeof c === 'object').forEach(c => allComponents.push({ ...c, sourceSite: snap.title || 'Site', type: 'Card' }));
    }
  });

  // Detect conflicts if sites have different primary colors or fonts
  const uniqueColors = new Set(primaryColors.map(p => p.color));
  if (uniqueColors.size > 1) {
    conflicts.push({
      type: 'color',
      message: 'Different primary brand colors detected across sources',
      options: primaryColors
    });
  }

  const uniqueFonts = new Set(fonts.map(f => f.font));
  if (uniqueFonts.size > 1) {
    conflicts.push({
      type: 'font',
      message: 'Multiple primary font families detected',
      options: fonts
    });
  }

  // Generate Merged Prompt
  const mergedPrompt = `# Merged Design System Specification (Multi-Site Synthesis)
Synthesized from ${selectedSnaps.length} source references:
${selectedSnaps.map((s, i) => `${i + 1}. **${s.title}** (${s.url})`).join('\n')}

## 🎯 Architecture & Synthesis Goal
Combine the most effective aesthetic components and tokens from each source site into a cohesive, balanced, unified web application interface using React + Tailwind CSS.

## 🏛️ Source Token Contributions:
${Object.entries(namespacedTokens).map(([slug, s]) => `
### Source: ${s.title} (${slug})
- **Accent Color**: \`${s.primaryColor}\`
- **Primary Typography**: \`${s.font}\`
- **Border Radius**: \`${s.radius}\`
`).join('\n')}

## 🧩 Curated Component Blueprint
${allComponents.slice(0, 5).map((c, i) => `
- **${c.text || c.title || 'Component'}** (from ${c.sourceSite || 'Site'}):
  - Style: Background \`${c.bg || '#27272a'}\`, Text \`${c.color || '#ffffff'}\`, Radius \`${c.borderRadius || '8px'}\`
`).join('\n')}

## 💡 AI Synthesis Directives:
1. Harmonize colors by using the strongest primary accent as the brand color and secondary accents for tags/badges.
2. Maintain standard typographic hierarchy (using ${fonts[0]?.font || 'Inter'} as primary sans).
3. Ensure uniform button padding and border-radii across the unified UI.
4. Output clean, self-contained React + Tailwind code.
`;

  return {
    namespacedTokens,
    conflicts,
    mergedPrompt: mergedPrompt.trim()
  };
}

/**
 * Visual Design Slot Mixer
 * Combines specific macro components (Navbar, Hero, Cards, and Footer)
 * from up to 4 different saved site snaps into a unified, harmonized master blueprint.
 */
export function mixDesignSlots({ navbarSnap, heroSnap, cardsSnap, footerSnap } = {}) {
  if (!navbarSnap && !heroSnap && !cardsSnap && !footerSnap) {
    return null;
  }

  // 1. Harmonize Tokens
  // Pick primary brand color from Hero > Navbar > Cards > Footer
  const primaryBrand = getColorHex(heroSnap?.colors?.accents?.[0] || heroSnap?.colors?.accents,
                       getColorHex(navbarSnap?.colors?.accents?.[0] || navbarSnap?.colors?.accents,
                       getColorHex(cardsSnap?.colors?.accents?.[0] || cardsSnap?.colors?.accents,
                       getColorHex(footerSnap?.colors?.accents?.[0] || footerSnap?.colors?.accents,
                       '#3b82f6'))));

  const secondaryAccent = getColorHex(heroSnap?.colors?.accents?.[1],
                          getColorHex(navbarSnap?.colors?.accents?.[1],
                          getColorHex(cardsSnap?.colors?.accents?.[1],
                          getColorHex(footerSnap?.colors?.accents?.[1],
                          '#71717a'))));

  const surfaceBg = getColorHex(heroSnap?.colors?.backgrounds?.[0] || heroSnap?.colors?.backgrounds,
                    getColorHex(navbarSnap?.colors?.backgrounds?.[0] || navbarSnap?.colors?.backgrounds,
                    getColorHex(cardsSnap?.colors?.backgrounds?.[0] || cardsSnap?.colors?.backgrounds,
                    getColorHex(footerSnap?.colors?.backgrounds?.[0] || footerSnap?.colors?.backgrounds,
                    '#09090b'))));

  const textColor = getColorHex(heroSnap?.colors?.text?.[0] || heroSnap?.colors?.text,
                    getColorHex(navbarSnap?.colors?.text?.[0] || navbarSnap?.colors?.text,
                    getColorHex(cardsSnap?.colors?.text?.[0] || cardsSnap?.colors?.text,
                    getColorHex(footerSnap?.colors?.text?.[0] || footerSnap?.colors?.text,
                    '#ffffff'))));

  const primaryFont = getFontFamily(heroSnap?.typography?.families,
                      getFontFamily(navbarSnap?.typography?.families,
                      getFontFamily(cardsSnap?.typography?.families,
                      getFontFamily(footerSnap?.typography?.families,
                      'Inter'))));

  const unifiedRadius = getRadius(heroSnap?.radius, 0,
                        getRadius(navbarSnap?.radius, 0,
                        getRadius(cardsSnap?.radius, 0,
                        getRadius(footerSnap?.radius, 0,
                        '8px'))));

  // 2. Extract Slot Components
  const navbarsRaw = Array.isArray(navbarSnap?.components?.navbars) ? navbarSnap.components.navbars.filter(n => n && typeof n === 'object') : [];
  const navbar = navbarsRaw[0] || {
    brandText: navbarSnap?.domain || 'Brand',
    links: ['Features', 'Solutions', 'Pricing', 'Docs'],
    ctaText: 'Get Started',
    position: 'sticky',
    bg: surfaceBg
  };

  const heroesRaw = Array.isArray(heroSnap?.components?.heroes) ? heroSnap.components.heroes.filter(h => h && typeof h === 'object') : [];
  const hero = heroesRaw[0] || {
    headline: heroSnap ? `Next-Gen UI Experience from ${heroSnap.domain || 'Site'}` : 'Build Better Products Faster',
    subheadline: 'Crafted with precision design tokens, seamless animations, and instant component fidelity.',
    badge: '✨ New Release',
    primaryCta: 'Start Free Trial',
    secondaryCta: 'View Documentation',
    align: 'center'
  };

  const cardsRaw = Array.isArray(cardsSnap?.components?.cards) ? cardsSnap.components.cards.filter(c => c && typeof c === 'object') : [];
  const cards = cardsRaw.length ? cardsRaw : [
    { title: 'Lightning Fast', text: 'Lightning Fast', desc: 'Optimized rendering performance with 0ms overhead.', badge: 'Fast' },
    { title: 'Pixel Perfect', text: 'Pixel Perfect', desc: 'Exact design system token reproduction down to 1px.', badge: 'Precision' },
    { title: 'Developer First', text: 'Developer First', desc: 'Pre-configured React, Tailwind and TypeScript primitives.', badge: 'Clean' }
  ];

  const footersRaw = Array.isArray(footerSnap?.components?.footers) ? footerSnap.components.footers.filter(f => f && typeof f === 'object') : [];
  const footer = footersRaw[0] || {
    copyright: `© ${new Date().getFullYear()} ${footerSnap?.domain || 'UIExtract'}. All rights reserved.`,
    columns: ['Product', 'Developers', 'Company', 'Legal']
  };

  // 3. Build Unified Master Blueprint Prompt
  const masterPrompt = `# Master Blueprint: Synthesized Multi-Site Layout
Generated via UIExtract AI Visual Design Slot Mixer

## 🏛️ Slot Attribution:
- **Navbar Slot**: ${navbarSnap?.title || navbarSnap?.domain || 'Default'} (${navbarSnap?.url || 'preset'})
- **Hero Section Slot**: ${heroSnap?.title || heroSnap?.domain || 'Default'} (${heroSnap?.url || 'preset'})
- **Cards & Features Slot**: ${cardsSnap?.title || cardsSnap?.domain || 'Default'} (${cardsSnap?.url || 'preset'})
- **Footer Slot**: ${footerSnap?.title || footerSnap?.domain || 'Default'} (${footerSnap?.url || 'preset'})

---

## 🎨 Unified Design System Tokens:
- **Primary Brand Color**: \`${primaryBrand}\`
- **Secondary Accent**: \`${secondaryAccent}\`
- **Surface / Background**: \`${surfaceBg}\`
- **Text Color**: \`${textColor}\`
- **Primary Typography**: \`${primaryFont}\`, sans-serif
- **Universal Radius**: \`${unifiedRadius}\`

---

## 🧩 1. Navbar Slot (Source: ${navbarSnap?.domain || 'Nav'})
- **Brand Identity**: "${navbar.brandText || 'Nav'}"
- **Navigation Links**: ${Array.isArray(navbar.links) ? (navbar.links.filter(Boolean).join(', ') || 'Home') : (navbar.links || 'Home')}
- **CTA**: "${navbar.ctaText || 'Get Started'}"
- **Navbar Styling**: \`${navbar.position || 'sticky'}\` header, subtle bottom border \`${secondaryAccent}33\`

## 🚀 2. Hero Section Slot (Source: ${heroSnap?.domain || 'Hero'})
- **Headline**: "${hero.headline || 'Hero Title'}"
- **Subheadline**: "${hero.subheadline || 'Hero Subtitle'}"
- **Badge Pill**: "${hero.badge || '✨ Live'}"
- **Primary CTA**: "${hero.primaryCta || 'Get Started'}"
- **Secondary CTA**: "${hero.secondaryCta || 'Learn More'}"
- **Layout Alignment**: ${hero.align || 'center'}

## 🗂️ 3. Cards & Feature Grid Slot (Source: ${cardsSnap?.domain || 'Cards'})
- **Layout**: 3-column responsive grid (\`grid-cols-1 md:grid-cols-3\`)
- **Card Styling**: Background \`${surfaceBg}\`, border \`1px solid #27272a\`, radius \`${unifiedRadius}\`
- **Items**:
${cards.slice(0, 3).map((c, i) => `  ${i + 1}. **Card ${i + 1}**: ${c?.text || c?.title || 'Feature Item'} (radius: \`${unifiedRadius}\`)`).join('\n')}

## 📜 4. Footer Slot (Source: ${footerSnap?.domain || 'Footer'})
- **Columns**: ${Array.isArray(footer.columns) ? (footer.columns.filter(Boolean).join(', ') || 'Links') : (footer.columns || 'Links')}
- **Copyright Notice**: "${footer.copyright || '© All rights reserved'}"

---

## 💻 AI Implementation Directives:
1. Generate a complete, single-file React component (\`Page.tsx\`) with Tailwind CSS.
2. Ensure consistent typography, colors, and border radius across all 4 slots.
3. Include smooth hover animations on all CTAs and cards (\`hover:-translate-y-1 hover:shadow-lg transition-all\`).
4. Output fully typed TypeScript code with Lucide React icons.
`.trim();

  return {
    masterPrompt,
    harmonizedTokens: {
      primaryBrand,
      secondaryAccent,
      surfaceBg,
      textColor,
      primaryFont,
      unifiedRadius
    },
    slots: {
      navbar: navbarSnap?.title || navbarSnap?.domain || 'Default',
      hero: heroSnap?.title || heroSnap?.domain || 'Default',
      cards: cardsSnap?.title || cardsSnap?.domain || 'Default',
      footer: footerSnap?.title || footerSnap?.domain || 'Default'
    }
  };
}
