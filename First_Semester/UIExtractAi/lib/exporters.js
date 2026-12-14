// lib/exporters.js - Exporters for AI Prompts, System Markdown, Tailwind v3/v4, Shadcn/UI and W3C Design Tokens

/**
 * Safely extracts a HEX color string from string or object ({ hex, color, value }) representation
 */
export function getColorHex(item, fallback) {
  if (!item) return fallback;
  if (Array.isArray(item)) {
    return item.length > 0 ? getColorHex(item[0], fallback) : fallback;
  }
  if (typeof item === 'string') return item.trim() || fallback;
  if (typeof item === 'object') {
    const val = item.hex || item.color || item.value;
    return typeof val === 'string' && val.trim() ? val.trim() : fallback;
  }
  return fallback;
}

/**
 * Safely extracts font family from string, array, or object
 */
export function getFontFamily(item, fallback = 'Inter') {
  if (!item) return fallback;
  if (Array.isArray(item)) {
    if (item.length === 0) return fallback;
    const resolved = item
      .map(f => {
        if (!f) return null;
        if (typeof f === 'string') return f.trim();
        if (typeof f === 'object') return (f.family || f.name || f.value || '').trim();
        return null;
      })
      .filter(Boolean);
    return resolved.length > 0 ? resolved[0] : fallback;
  }
  if (typeof item === 'string') return item.trim() || fallback;
  if (typeof item === 'object') {
    const val = item.family || item.name || item.value;
    return typeof val === 'string' && val.trim() ? val.trim() : fallback;
  }
  return fallback;
}

/**
 * Safely extracts border radius from string, array, number, or object
 */
export function getRadius(item, index = 0, fallback = '8px') {
  if (item == null) return fallback;
  if (typeof item === 'number') return `${item}px`;
  if (Array.isArray(item)) {
    if (item.length === 0) return fallback;
    const target = item[index] != null ? item[index] : item[0];
    if (target == null) return fallback;
    if (typeof target === 'number') return `${target}px`;
    if (typeof target === 'string') return target.trim() || fallback;
    if (typeof target === 'object') {
      const val = target.radius || target.value || target.default;
      return typeof val === 'string' && val.trim() ? val.trim() : fallback;
    }
    return fallback;
  }
  if (typeof item === 'string') {
    const trimmed = item.trim();
    if (!trimmed) return fallback;
    if (trimmed.includes(',')) {
      const parts = trimmed.split(',').map(s => s.trim()).filter(Boolean);
      return parts[index] || parts[0] || fallback;
    }
    return trimmed;
  }
  if (typeof item === 'object') {
    const val = item.radius || item.value || item.default;
    return typeof val === 'string' && val.trim() ? val.trim() : fallback;
  }
  return fallback;
}

/**
 * Safely extracts a comma-separated list of HEX colors from array, string, or object
 */
export function extractHexList(input, defaultVal) {
  if (!input) return defaultVal;
  if (typeof input === 'string') return input.trim() || defaultVal;
  if (Array.isArray(input)) {
    const items = input
      .map(c => getColorHex(c, null))
      .filter(Boolean);
    return items.length > 0 ? items.join(', ') : defaultVal;
  }
  if (typeof input === 'object') {
    const hex = getColorHex(input, null);
    return hex || defaultVal;
  }
  return defaultVal;
}

/**
 * Safely extracts a comma-separated list of strings from array, string, number, or object
 */
export function extractStringList(input, defaultVal) {
  if (input == null) return defaultVal;
  if (typeof input === 'number') return `${input}px`;
  if (typeof input === 'string') return input.trim() || defaultVal;
  if (Array.isArray(input)) {
    const items = input
      .map(s => {
        if (s == null) return '';
        if (typeof s === 'string') return s.trim();
        if (typeof s === 'number') return String(s);
        if (typeof s === 'object') return (s.family || s.name || s.value || s.text || '').trim();
        return '';
      })
      .filter(Boolean);
    return items.length > 0 ? items.join(', ') : defaultVal;
  }
  if (typeof input === 'object') {
    const val = input.family || input.name || input.value || input.text;
    return typeof val === 'string' && val.trim() ? val.trim() : defaultVal;
  }
  return defaultVal;
}

/**
 * Generates tailored instructions for specific AI models/tools
 */
function getModelInstructions(targetTool, designTokens) {
  const tool = typeof targetTool === 'string' && targetTool.trim() ? targetTool.trim() : 'Claude';
  const lower = tool.toLowerCase();
  const tokens = designTokens || {};
  const primaryToken = tokens.primary || '#FFFFFF';
  const surfaceToken = tokens.surface || '#000000';
  const radiusToken = tokens.radius || '8px';

  if (lower.includes('aistudio') || lower.includes('ai studio')) {
    return `## 💻 Model-Specific Tuning: Google AI Studio (Gemini 2.5 Pro / 3.x)
1. **Multimodal Spatial Grounding**: Use the attached high-resolution screenshot as your **Primary Visual & Spatial Ground Truth**—inspect layout coordinates, flex/grid columns, padding rhythm, and visual hierarchy directly from the image.
2. **Precision Token Application**: Apply the extracted hex colors, typography families/weights, border radii, and motion easing tokens directly so the rendered UI matches the source design 1:1.
3. **Top-to-Bottom Section Completeness**: Reconstruct every visible section from top to bottom (Navbar, Hero, Feature/Bento Grids, Cards, Testimonials, CTA, Footer) with zero omissions.
4. **Production React + Tailwind Architecture**: Emit clean, self-contained or modular React (TypeScript/TSX) + Tailwind CSS code with \`lucide-react\` icons and interactive state hooks (\`useState\`).
5. **Strict Anti-Lazy Output**: Write every single card, list item, and section in full—never use placeholder loops or comments like \`<!-- repeat items -->\`.`;
  }

  if (lower.includes('gemini') || lower.includes('deepmind')) {
    return `## 💻 Model-Specific Tuning: Gemini (Google DeepMind)
1. **Multimodal Visual Grounding**: Cross-reference the attached screenshot as your primary spatial ground truth. Inspect coordinates, visual weights, padding rhythm, and hierarchy directly from the image.
2. **Precision Token Lookup**: Apply the extracted hex codes, font families, and border radii as exact styling enhancers—never invent or guess arbitrary hex codes.
3. **Top-to-Bottom Section Completeness**: Systematically reconstruct all sections visible in the screenshot (Navigation, Hero, Grids/Cards, Testimonials, Footer) with zero truncation.
4. **Icons & Components**: Use \`lucide-react\` icons matching the visual iconography seen in the screenshot.
5. **Anti-Lazy Output**: Write all code explicitly; never use placeholder loops or comments like \`<!-- repeat items -->\`.`;
  }

  if (lower.includes('cursor')) {
    return `## 💻 Model-Specific Tuning: Cursor (.cursorrules Alignment)
1. **Cursor Rules Compliance**: Follow modern Next.js (App Router) + React 19 + TypeScript + Tailwind CSS architectural standards.
2. **Visual Ground Truth**: Treat the attached screenshot as the primary spatial reference. Scaffold the layout sequentially: Header/Navbar -> Hero -> Content Grid -> Testimonials -> Footer.
3. **Design System Adherence**: Map the extracted design tokens into Tailwind classes (e.g. primary color \`${primaryToken}\`, surface \`${surfaceToken}\`, radius \`${radiusToken}\`).
4. **Interactive States & Micro-interactions**: Implement smooth transitions (\`transition-all duration-150\`), accessible focus rings (\`focus-visible:ring-2\`), and tactile active states (\`active:scale-[0.98]\`).
5. **Production Completeness**: Emit complete, modular TypeScript components without placeholder comments or partial implementations.`;
  }

  if (lower.includes('chatgpt') || lower.includes('gpt') || lower.includes('openai')) {
    return `## 💻 Model-Specific Tuning: ChatGPT / GPT-4o (OpenAI)
1. **Vision-First Spatial Alignment**: Anchor on the attached screenshot for page structure, visual hierarchy, alignment, and whitespace rhythm.
2. **Production React & Tailwind**: Write modern React functional components with clean Tailwind CSS utility classes and Lucide icons (\`lucide-react\`).
3. **Interactive State Handling**: Wire up interactive state using React hooks (\`useState\`) for mobile menus, dropdowns, and toggles observed in the interface.
4. **Exact Token Lookup**: Never guess colors; reference the exact hex palette and typography provided above.
5. **Zero-Placeholder Guarantee**: Implement all cards, items, and sections in full without comments like \`<!-- repeat items -->\` or shorthand omissions.`;
  }

  if (lower.includes('lovable')) {
    return `## 💻 Model-Specific Tuning: Lovable (Lovable.dev)
1. **Lovable Ecosystem Architecture**: Generate clean React + Tailwind CSS code structured for Vite and shadcn-ui component primitives.
2. **Visual Fidelity to Screenshot**: Replicate the exact layout, section order, and visual density shown in the screenshot for 1-click preview fidelity.
3. **Token Precision**: Use the exact extracted colors, fonts, and radii so the generated UI matches the inspected site's identity.
4. **Interactive Component Readiness**: Implement full working component state (e.g. mobile nav toggle, active tabs) and \`lucide-react\` icons.
5. **No Placeholders**: Render every card, testimonial, and footer link completely with realistic copy matching the screenshot.`;
  }

  if (lower.includes('v0')) {
    return `## 💻 Model-Specific Tuning: v0 by Vercel (v0.dev)
1. **v0 & shadcn/ui Component Architecture**: Generate production-grade Next.js (App Router) + React 19 + TypeScript + Tailwind CSS code using standard shadcn/ui primitives.
2. **Visual & Spatial Ground Truth**: Mirror the layout rhythm, component spacing, and visual density shown in the attached screenshot.
3. **Exact Token Matching**: Apply the extracted hex colors, typography scale, and border radius directly to the Tailwind utility classes.
4. **Interactive Fidelity**: Fully implement state hooks (e.g. active tabs, dialogs, accordions, mobile navigation) and Lucide React icons (\`lucide-react\`).
5. **Zero-Placeholder Guarantee**: Implement all cards, list items, and sections completely without placeholder loops or shorthand omissions.`;
  }

  if (lower.includes('bolt')) {
    return `## 💻 Model-Specific Tuning: Bolt.new (StackBlitz WebContainer)
1. **Full-Stack Vite + React + Tailwind Architecture**: Generate a complete, runnable Vite + React + TypeScript + Tailwind CSS application with \`lucide-react\` icons.
2. **Visual & Spatial Ground Truth**: Use the attached screenshot as your primary layout blueprint—replicate every section, navbar, hero, bento grid, and footer from top to bottom.
3. **Exact Design Token Application**: Apply the extracted hex colors, font families, border radii, and motion easing tokens directly so the preview matches the target site with 1:1 fidelity.
4. **Interactive Micro-Interactions**: Implement working interactive states (mobile nav drawer, tabs, hover elevations, and smooth transitions).
5. **Zero-Placeholder Guarantee**: Write every component and card in full—never truncate with comments like \`<!-- repeat items -->\`.`;
  }

  if (lower.includes('manus')) {
    return `## 💻 Model-Specific Tuning: Manus (Manus.im)
1. **Autonomous Full-Stack Execution**: Build a complete, production-ready React + Tailwind CSS web interface matching the visual screenshot.
2. **Spatial Ground Truth**: Derive layout dimensions, grid columns, and component positioning directly from the attached screenshot.
3. **Design Token Faithfulness**: Apply the exact hex palette, font scale, and corner radii extracted from the source page.
4. **Zero Placeholder Code**: Write out all sections and interactive elements in full without truncation or TODO comments.`;
  }

  // Claude (Anthropic) - Default / Standard
  return `## 💻 Model-Specific Tuning: Claude (Anthropic)
1. **Visual & Spatial Grounding**: Treat the attached screenshot as your **Primary Visual & Spatial Ground Truth** for full-page layout, spacing rhythm, and visual hierarchy.
2. **Precision Token Lookup**: Apply the extracted design tokens (hex colors, fonts, radii) as precision styling enhancers—never guess hex values.
3. **Top-to-Bottom Layout Reconstruction**: Implement all sections observed in the screenshot in full (Navigation, Hero, Grids/Cards, Testimonials, Footer).
4. **React & Tailwind Mastery**: Produce clean, idiomatic React (TypeScript/TSX preferred) with modern Tailwind CSS utilities and Lucide icons (\`lucide-react\`).
5. **Strict Anti-Lazy Execution**: DO NOT use placeholder comments like \`<!-- repeat items -->\` or \`/* rest of code */\`. Output the complete, fully realized code in a single comprehensive artifact.`;
}

export function generateAIPrompt(data, targetTool = 'Claude') {
  if (!data) return '';
  const safeData = data || {};
  const title = safeData.title || safeData.domain || 'Website';
  const url = safeData.url || safeData.domain || '';
  const colors = safeData.colors || {};
  const typography = safeData.typography || {};
  const components = safeData.components || {};

  const bgList = extractHexList(colors.backgrounds, '#000000');
  const textList = extractHexList(colors.text, '#FFFFFF');
  const textDefault = getColorHex(colors.text?.[0] || colors.text, '#FFFFFF');
  const accentList = extractHexList(colors.accents, textDefault);
  const borderList = extractHexList(colors.borders, '#27272A');

  const fontFam = extractStringList(typography.families, 'Inter, sans-serif');
  const fontSizes = extractStringList(typography.sizes, '12px, 14px, 16px, 20px, 24px, 32px, 48px');
  const weightsList = extractStringList(typography.weights, '400, 500, 600, 700');
  const lineHeightsList = extractStringList(typography.lineHeights, '1.2, 1.5, 1.6');
  const radiusList = extractStringList(safeData.radius, '8px, 12px, 16px');
  const spacingList = extractStringList(safeData.spacing, '4, 8, 12, 16, 20, 24, 28, 32, 40, 48');

  let googleFontsStr = '';
  if (Array.isArray(typography.googleFontLinks) && typography.googleFontLinks.length > 0) {
    const validLinks = typography.googleFontLinks.filter(Boolean);
    if (validLinks.length > 0) {
      googleFontsStr = `\n- **Google Fonts Import**:\n` + validLinks.map(l => `  \`<link rel="stylesheet" href="${l}">\``).join('\n');
    }
  }

  const rawShadows = Array.isArray(safeData.shadows) ? safeData.shadows.filter(Boolean) : [];
  const shadowsStr = rawShadows.length > 0
    ? rawShadows.map(s => `  - \`${s}\``).join('\n')
    : '  - `0 1px 3px rgba(0,0,0,0.1), 0 10px 15px -3px rgba(0,0,0,0.1)`';

  const motion = safeData.motion || {};
  const motionDurations = extractStringList(motion.durations, '150ms, 200ms, 300ms');
  const motionEasings = extractStringList(motion.easings, 'cubic-bezier(0.16, 1, 0.3, 1)');
  const motionKeyframes = Array.isArray(motion.keyframes) && motion.keyframes.filter(Boolean).length > 0
    ? `\n- **Detected Keyframe Animations**: \`${motion.keyframes.filter(Boolean).join(', ')}\``
    : '';

  let prompt = `# Vision-First UI Reconstruction: ${title}
Source: ${url || 'Live Webpage'}

---

## 👁️ 1. Primary Visual & Spatial Ground Truth (Attached Screenshot)
The attached full-page screenshot is your **Primary Visual & Spatial Ground Truth** for this implementation.
- **Visual Precedence**: Treat the attached screenshot as the primary source of truth for full-page layout, visual hierarchy, structural rhythm, alignment, and whitespace density.
- **Top-to-Bottom Flow**: Inspect the image from top to bottom and reconstruct every visible section in exact sequence.
- **Copy & Content Fidelity**: Faithfully reproduce the actual headings, labels, badges, body text, and button labels shown in the screenshot. Do not invent replacement copy.
- **Iconography & Visual Elements**: Match icons using Lucide React (\`lucide-react\`) corresponding to the iconography depicted in the screenshot.

---

## 🎨 2. Precision Design Tokens (Styling Reference & Lookup)
Use these extracted design tokens as **precision styling lookup enhancers** so you never have to guess exact hex codes, fonts, or corner radii. Apply these values faithfully to match the elements observed in the screenshot:

### Exact Color Palette
- **Primary / Brand Accents**: ${accentList}
- **Backgrounds & Surfaces**: ${bgList}
- **Text & Foregrounds**: ${textList}
- **Borders & Dividers**: ${borderList}

### Typography Scale
- **Primary Font Family**: \`${fontFam}\`
- **Detected Type Scale**: \`${fontSizes}\`
- **Font Weights**: ${weightsList}
- **Line Heights**: ${lineHeightsList}${googleFontsStr}

### Spatial & Elevation Tokens
- **Border Radii**: \`${radiusList}\`
- **Box Shadows**: 
${shadowsStr}
- **Spacing / Padding Scale**: \`${spacingList}\`

### Motion & Micro-Interaction Choreography
- **Transition Durations**: \`${motionDurations}\`
- **Easing Curves**: \`${motionEasings}\`${motionKeyframes}

---

## 📐 3. Layout-First Visual Decomposition
Deconstruct and implement the full interface seen in the screenshot sequentially from top to bottom:
1. **Top Navigation (Navbar)**: Brand logo/identity, nav links, status pill, search/actions, and primary CTA button.
2. **Hero Section**: Eyebrow badge/pill, high-impact headline, descriptive subheadline, primary/secondary CTA buttons, and featured visual/mockup.
3. **Feature Grids & Cards**: Multi-column responsive layout, feature cards, icons, metrics, and container borders/shadows matching the design tokens.
4. **Social Proof & Testimonials**: Customer quotes, testimonial cards, client logos, star ratings, or pricing tiers as visually presented.
5. **Footer Architecture**: Multi-column footer links, brand mission, social links, legal info, and copyright notice.

---

## 🚫 4. Strict Anti-Lazy & Anti-Placeholder Directives
- **DO NOT use placeholder comments like \`<!-- repeat items -->\`**, \`// Add remaining cards here\`, \`/* TODO */\`, or \`{/* ... */}\`.
- **Implement every section, card, and element in full**: Replicate all visible items completely without truncation or ellipses.
- **Use real observed content**: Reproduce all text headings, descriptions, and labels visible in the screenshot—never fall back to repetitive "Lorem ipsum" unless visible in the original.
- **Produce complete, runnable code**: Provide a fully functional, self-contained implementation with all imports, state handlers, and Tailwind CSS utility styling.
`;

  // Extracted Component Blueprints (DOM Reference)
  const hasComponents = (
    (Array.isArray(components.navbars) && components.navbars.some(n => n && typeof n === 'object')) ||
    (Array.isArray(components.heroes) && components.heroes.some(h => h && typeof h === 'object')) ||
    (Array.isArray(components.buttons) && components.buttons.some(b => b && typeof b === 'object')) ||
    (Array.isArray(components.cards) && components.cards.some(c => c && typeof c === 'object')) ||
    (Array.isArray(components.pricing) && components.pricing.some(p => p && typeof p === 'object')) ||
    (Array.isArray(components.footers) && components.footers.some(f => f && typeof f === 'object'))
  );

  if (hasComponents) {
    prompt += `\n---\n\n## 🧩 5. Extracted Component Architecture (DOM Reference)\n` +
      `The following structural specs were detected in the page DOM to cross-reference element measurements:\n`;

    if (Array.isArray(components.navbars) && components.navbars.some(n => n && typeof n === 'object')) {
      prompt += `\n### Navbar Architecture\n`;
      components.navbars.filter(n => n && typeof n === 'object').forEach((n, i) => {
        const linksStr = (Array.isArray(n.links) ? n.links.filter(Boolean) : []).map(l => `"${l}"`).join(', ') || '"Home"';
        prompt += `${i + 1}. **Navbar** (${n.brandText || 'Nav'}):\n` +
          `   - Background: \`${n.bg || 'transparent'}\`\n` +
          `   - Links: ${linksStr}\n` +
          `   - CTA Button: "${n.ctaText || 'Get Started'}"\n` +
          `   - Position: \`${n.position || 'static'}\` | Height: \`${n.height || '60px'}\`\n`;
      });
    }

    if (Array.isArray(components.heroes) && components.heroes.some(h => h && typeof h === 'object')) {
      prompt += `\n### Hero Section Architecture\n`;
      components.heroes.filter(h => h && typeof h === 'object').forEach((h, i) => {
        prompt += `${i + 1}. **Hero Section**:\n` +
          `   - Headline: "${h.headline || 'Hero Title'}"\n` +
          `   - Subheadline: "${h.subheadline || 'Hero Subtitle'}"\n` +
          (h.badge ? `   - Badge Pill: "${h.badge}"\n` : '') +
          `   - Primary CTA: "${h.primaryCta || 'Get Started'}"\n` +
          `   - Secondary CTA: "${h.secondaryCta || 'Learn More'}"\n` +
          `   - Alignment: \`${h.align || 'center'}\`\n`;
      });
    }

    if (Array.isArray(components.cards) && components.cards.some(c => c && typeof c === 'object')) {
      prompt += `\n### Cards & Containers\n`;
      components.cards.filter(c => c && typeof c === 'object').forEach((c, i) => {
        prompt += `${i + 1}. **Card ${i + 1}**:\n` +
          `   - Background: \`${c.bg || '#111827'}\`\n` +
          `   - Border: \`${c.border || '1px solid #27272a'}\`\n` +
          `   - Radius: \`${c.borderRadius || '12px'}\`\n` +
          `   - Shadow: \`${c.boxShadow || 'none'}\`\n` +
          `   - Padding: \`${c.padding || '20px'}\`\n`;
      });
    }

    if (Array.isArray(components.buttons) && components.buttons.some(b => b && typeof b === 'object')) {
      prompt += `\n### Buttons & CTAs\n`;
      components.buttons.filter(b => b && typeof b === 'object').forEach((b, i) => {
        prompt += `${i + 1}. **"${b.text || 'Action Button'}"**:\n` +
          `   - Background: \`${b.bg || '#27272a'}\`\n` +
          `   - Text Color: \`${b.color || '#ffffff'}\`\n` +
          `   - Padding: \`${b.padding || '8px 16px'}\`\n` +
          `   - Radius: \`${b.borderRadius || '8px'}\`\n` +
          `   - Weight / Size: \`${b.fontWeight || '600'}\` / \`${b.fontSize || '14px'}\`\n`;
      });
    }

    if (Array.isArray(components.pricing) && components.pricing.some(p => p && typeof p === 'object')) {
      prompt += `\n### Pricing Section & Tier Architecture\n`;
      components.pricing.filter(p => p && typeof p === 'object').forEach((p) => {
        prompt += `Section: "${p.sectionTitle || 'Pricing'}"\n`;
        if (Array.isArray(p.tiers)) {
          p.tiers.filter(t => t && typeof t === 'object').forEach(t => {
            const feats = (Array.isArray(t.features) ? t.features.filter(Boolean).join(', ') : '') || 'All Core Features';
            prompt += `   - Plan "${t.name || 'Plan'}": \`${t.price || 'Free'}\` -> CTA: "${t.cta || 'Select'}" | Features: ${feats}\n`;
          });
        }
      });
    }

    if (Array.isArray(components.footers) && components.footers.some(f => f && typeof f === 'object')) {
      prompt += `\n### Footer Architecture\n`;
      components.footers.filter(f => f && typeof f === 'object').forEach(f => {
        const cols = (Array.isArray(f.columns) ? f.columns.filter(Boolean).join(', ') : '') || 'Links';
        prompt += `- Columns: ${cols}\n- Copyright: "${f.copyright || '© All rights reserved'}"\n`;
      });
    }
  }

  // Model-specific tuning instructions
  const designTokenSummary = {
    primary: getColorHex(colors.accents?.[0] || colors.accents, getColorHex(colors.text?.[0] || colors.text, accentList.split(',')[0].trim() || '#FFFFFF')),
    surface: getColorHex(colors.backgrounds?.[0] || colors.backgrounds, bgList.split(',')[0].trim() || '#000000'),
    radius: getRadius(safeData.radius, 0, radiusList.split(',')[0].trim() || '8px'),
    font: getFontFamily(typography.families, fontFam.split(',')[0].trim() || 'Inter')
  };
  prompt += `\n---\n\n` + getModelInstructions(targetTool, designTokenSummary) + '\n';

  return prompt.trim();
}

/**
 * Generates a clean system.md markdown design token schema
 */
export function generateSystemMarkdown(data) {
  if (!data) return '';
  const safeData = data || {};
  const title = safeData.title || 'Website';
  const url = safeData.url || '';
  const colors = safeData.colors || {};
  const typography = safeData.typography || {};
  const radius = extractStringList(safeData.radius, '8px, 12px');
  const spacing = extractStringList(safeData.spacing, '4, 8, 12, 16, 20, 24, 32, 48');
  const components = safeData.components || {};

  const primary = getColorHex(colors.accents?.[0] || colors.accents, getColorHex(colors.text?.[0] || colors.text, '#FFFFFF'));
  const accent = getColorHex(colors.accents?.[1], getColorHex(colors.text?.[1], '#71717A'));
  const surface = getColorHex(colors.backgrounds?.[0] || colors.backgrounds, '#000000');
  const text = getColorHex(colors.text?.[0] || colors.text, '#FFFFFF');
  const muted = getColorHex(colors.text?.[1], '#949494');

  const heading = getFontFamily(typography.families, 'SF Pro / Inter');
  const body = getFontFamily(Array.isArray(typography.families) && typography.families.length > 1 ? typography.families.slice(1) : typography.families, 'Inter');
  const scale = Array.isArray(typography.sizes) ? (typography.sizes.slice(-4).join(' / ') || '32px / 24px / 16px / 12px') : (typeof typography.sizes === 'string' && typography.sizes.trim() ? typography.sizes.trim() : '32px / 24px / 16px / 12px');

  let md = `# ${title} - Design System Tokens
Source: ${url}

## Colors
| Role | HEX | Sample |
| :--- | :--- | :--- |
| Primary | ${primary} | ■ |
| Accent | ${accent} | ■ |
| Surface | ${surface} | ■ |
| Text | ${text} | ■ |
| Muted | ${muted} | ■ |

## Typography
- **Heading**: ${heading} (Weight: 700)
- **Body**: ${body} (Weight: 400)
- **Scale**: ${scale}

## Spacing & Radius
- **Border Radius**: ${radius}
- **Spacing Scale**: ${spacing}

## Components Blueprint
${(Array.isArray(components.buttons) ? components.buttons.filter(b => b && typeof b === 'object') : []).map(b => `- Button: bg: ${b.bg || '#27272a'}, color: ${b.color || '#ffffff'}, radius: ${b.borderRadius || '8px'}`).join('\n')}`;

  const contrastPairs = Array.isArray(safeData.contrastPairs) ? safeData.contrastPairs.filter(cp => cp && typeof cp === 'object') : [];
  if (contrastPairs.length > 0) {
    md += `\n\n## WCAG 2.1 Contrast Ratings\n` +
      contrastPairs.map(cp => `- Text \`${cp.fg || '#fff'}\` on \`${cp.bg || '#000'}\`: **${cp.ratio || 1}:1** (${cp.scoreBadge || 'N/A'})`).join('\n');
  }

  const cssVariables = safeData.cssVariables || {};
  if (cssVariables && typeof cssVariables === 'object' && Object.keys(cssVariables).length > 0) {
    md += `\n\n## CSS Variables (:root)\n\`\`\`css\n:root {\n` +
      Object.entries(cssVariables).slice(0, 30).map(([k, v]) => `  ${k}: ${v};`).join('\n') +
      `\n}\n\`\`\``;
  }

  return md.trim();
}

export function generateTailwindV3(data) {
  if (!data) return '';
  const primary = getColorHex(data.colors?.accents?.[0] || data.colors?.accents, getColorHex(data.colors?.text?.[0] || data.colors?.text, '#FFFFFF'));
  const accent = getColorHex(data.colors?.accents?.[1], getColorHex(data.colors?.text?.[1], '#71717A'));
  const bg = getColorHex(data.colors?.backgrounds?.[0] || data.colors?.backgrounds, '#000000');
  const text = getColorHex(data.colors?.text?.[0] || data.colors?.text, '#FFFFFF');
  const muted = getColorHex(data.colors?.text?.[1], '#949494');
  const font = getFontFamily(data.typography?.families, 'Inter');

  return `/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '${primary}',
          accent: '${accent}',
          surface: '${bg}',
          foreground: '${text}',
          muted: '${muted}'
        }
      },
      fontFamily: {
        sans: ['"${font}"', 'sans-serif']
      },
      borderRadius: {
        DEFAULT: '${getRadius(data.radius, 0, "8px")}',
        md: '${getRadius(data.radius, 1, "12px")}'
      }
    }
  }
};`;
}

export function generateTailwindV4(data) {
  if (!data) return '';
  const primary = getColorHex(data.colors?.accents?.[0] || data.colors?.accents, getColorHex(data.colors?.text?.[0] || data.colors?.text, '#FFFFFF'));
  const accent = getColorHex(data.colors?.accents?.[1], getColorHex(data.colors?.text?.[1], '#71717A'));
  const bg = getColorHex(data.colors?.backgrounds?.[0] || data.colors?.backgrounds, '#000000');
  const text = getColorHex(data.colors?.text?.[0] || data.colors?.text, '#FFFFFF');
  const muted = getColorHex(data.colors?.text?.[1], '#949494');
  const font = getFontFamily(data.typography?.families, 'Inter');

  return `@import "tailwindcss";

@theme {
  --color-primary: ${primary};
  --color-accent: ${accent};
  --color-surface: ${bg};
  --color-foreground: ${text};
  --color-muted: ${muted};
  --font-sans: "${font}", sans-serif;
  --radius: ${getRadius(data.radius, 0, "8px")};
}`;
}

export function generateShadcnTheme(data) {
  if (!data) return '';
  const primary = getColorHex(data.colors?.accents?.[0] || data.colors?.accents, getColorHex(data.colors?.text?.[0] || data.colors?.text, '#FFFFFF'));
  const bg = getColorHex(data.colors?.backgrounds?.[0] || data.colors?.backgrounds, '#000000');
  const text = getColorHex(data.colors?.text?.[0] || data.colors?.text, '#FFFFFF');
  const muted = getColorHex(data.colors?.text?.[1], '#949494');
  const border = getColorHex(data.colors?.borders?.[0] || data.colors?.borders, '#27272A');

  return `@layer base {
  :root {
    --background: ${bg};
    --foreground: ${text};
    --card: ${bg};
    --card-foreground: ${text};
    --primary: ${primary};
    --primary-foreground: #000000;
    --muted: #18181b;
    --muted-foreground: ${muted};
    --border: ${border};
    --radius: ${getRadius(data.radius, 0, "0.5rem")};
  }
}`;
}

export function generateDesignTokensJSON(data) {
  if (!data) return '{}';
  const primary = getColorHex(data.colors?.accents?.[0] || data.colors?.accents, getColorHex(data.colors?.text?.[0] || data.colors?.text, '#FFFFFF'));
  const surface = getColorHex(data.colors?.backgrounds?.[0] || data.colors?.backgrounds, '#000000');
  const text = getColorHex(data.colors?.text?.[0] || data.colors?.text, '#FFFFFF');
  const muted = getColorHex(data.colors?.text?.[1], '#949494');

  const headingFont = getFontFamily(data.typography?.families, "Inter");
  const bodyFont = getFontFamily(Array.isArray(data.typography?.families) && data.typography.families.length > 1 ? data.typography.families.slice(1) : data?.typography?.families, headingFont);

  const tokens = {
    $schema: "https://design-tokens.github.io/community-group/format/",
    name: data.title || "Design System Tokens",
    color: {
      primary: { $value: primary, $type: "color" },
      surface: { $value: surface, $type: "color" },
      text: { $value: text, $type: "color" },
      muted: { $value: muted, $type: "color" }
    },
    typography: {
      fontFamily: {
        heading: { $value: headingFont, $type: "fontFamily" },
        body: { $value: bodyFont, $type: "fontFamily" }
      }
    },
    borderRadius: {
      default: { $value: getRadius(data.radius, 0, "8px"), $type: "dimension" }
    }
  };

  return JSON.stringify(tokens, null, 2);
}

const VOID_ELEMENTS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

const SVG_ATTR_MAP = {
  'stroke-width': 'strokeWidth',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'stroke-miterlimit': 'strokeMiterlimit',
  'stroke-dasharray': 'strokeDasharray',
  'stroke-dashoffset': 'strokeDashoffset',
  'stroke-opacity': 'strokeOpacity',
  'fill-rule': 'fillRule',
  'fill-opacity': 'fillOpacity',
  'clip-rule': 'clipRule',
  'clip-path': 'clipPath',
  'viewbox': 'viewBox',
  'stop-color': 'stopColor',
  'stop-opacity': 'stopOpacity',
  'font-family': 'fontFamily',
  'font-size': 'fontSize',
  'font-weight': 'fontWeight',
  'text-anchor': 'textAnchor',
  'dominant-baseline': 'dominantBaseline'
};

/**
 * Helper to convert inline CSS style strings into React JSX style objects
 */
function convertStyleToJsx(cssString) {
  if (!cssString || typeof cssString !== 'string') return '';
  const entries = cssString.split(';')
    .map(rule => rule.trim())
    .filter(Boolean)
    .map(rule => {
      const colonIdx = rule.indexOf(':');
      if (colonIdx === -1) return null;
      const rawProp = rule.slice(0, colonIdx).trim();
      const rawVal = rule.slice(colonIdx + 1).trim();
      if (!rawProp || !rawVal) return null;
      const camelProp = rawProp.replace(/^-ms-/, 'ms-').replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      const safeVal = rawVal.replace(/'/g, "\\'");
      return `${camelProp}: '${safeVal}'`;
    })
    .filter(Boolean);
  if (entries.length === 0) return '';
  return `style={{ ${entries.join(', ')} }}`;
}

/**
 * Transforms raw HTML string into clean React JSX children with proper JSX attributes,
 * self-closing void elements, and safe character escaping.
 */
export function cleanHtmlToJsx(htmlStr, indentLevel = 3) {
  if (!htmlStr || typeof htmlStr !== 'string') return '';
  const indent = '  '.repeat(indentLevel);

  // 1. Strip comments, scripts, styles, and extension IDs
  let clean = htmlStr
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/\s*id=["']ui-extract-[^"']*["']/gi, '')
    .trim();

  if (!clean) return '';

  // 2. Convert standard HTML attributes to React JSX attributes
  clean = clean.replace(/\bclass=["']([^"']*)["']/gi, 'className="$1"');
  clean = clean.replace(/\bfor=["']([^"']*)["']/gi, 'htmlFor="$1"');
  clean = clean.replace(/\btabindex=["']([^"']*)["']/gi, 'tabIndex="$1"');
  clean = clean.replace(/\bautocomplete=["']([^"']*)["']/gi, 'autoComplete="$1"');
  clean = clean.replace(/\bautofocus=["']([^"']*)["']/gi, 'autoFocus="$1"');
  clean = clean.replace(/(?<=\s)readonly(?=\s*(?:=|\/|>|$))(?=(?:[^"']*["'][^"']*["'])*[^"']*$)/gi, 'readOnly');
  clean = clean.replace(/\bmaxlength=["']([^"']*)["']/gi, 'maxLength="$1"');
  clean = clean.replace(/\bminlength=["']([^"']*)["']/gi, 'minLength="$1"');
  clean = clean.replace(/\bsrcset=["']([^"']*)["']/gi, 'srcSet="$1"');
  clean = clean.replace(/\bcolspan=["']([^"']*)["']/gi, 'colSpan="$1"');
  clean = clean.replace(/\browspan=["']([^"']*)["']/gi, 'rowSpan="$1"');
  clean = clean.replace(/\bspellcheck=["']([^"']*)["']/gi, 'spellCheck="$1"');

  // 3. Convert inline style="..." strings to JSX style={{ ... }} objects
  clean = clean.replace(/\bstyle=(["'])([\s\S]*?)\1/gi, (_, q, cssStr) => convertStyleToJsx(cssStr));

  // 4. Convert SVG kebab-case attributes to JSX camelCase
  for (const [kebab, camel] of Object.entries(SVG_ATTR_MAP)) {
    const re = new RegExp(`\\b${kebab}=["']([^"']*)["']`, 'gi');
    clean = clean.replace(re, `${camel}="$1"`);
  }

  // 5. Ensure void elements are properly self-closing: <img ...> -> <img ... />
  for (const voidTag of VOID_ELEMENTS) {
    const voidRegex = new RegExp(`<(${voidTag})((?:[^>"']|"[^"]*"|'[^']*')*?)(?:\\s*\\/\\s*|\\s*)>`, 'gi');
    clean = clean.replace(voidRegex, '<$1$2 />');
  }

  // 6. Escape raw braces in text outside tags
  clean = clean.split(/(<[^>]+>)/g).map((part, idx) => {
    if (idx % 2 === 0) {
      return part.replace(/\{/g, '&#123;').replace(/\}/g, '&#125;');
    }
    return part;
  }).join('');

  // 7. Indent lines cleanly
  const lines = clean.split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .map(l => indent + l);

  return lines.join('\n');
}

/**
 * 1-Click HTML-to-Clean-JSX Decompiler
 * Converts an inspected DOM element and its measured styles into clean React JSX
 * with Tailwind CSS utility classes and decompiled inner component children.
 */
export function decompileHtmlToCleanJsx(pickedData) {
  if (!pickedData) return '// No element inspected';

  const tag = (pickedData.tagName || 'div').toLowerCase();
  const styles = pickedData.styles || {};
  const text = (pickedData.text || '').trim();
  const safeAttrText = text.replace(/"/g, '&quot;');
  const safeBodyText = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\{/g, '&#123;')
    .replace(/\}/g, '&#125;');

  // Convert computed styles to Tailwind CSS classes
  const classes = [];

  // Display & layout
  if (styles.display === 'flex') {
    classes.push('flex', 'items-center', 'justify-center');
  } else if (styles.display === 'inline-flex') {
    classes.push('inline-flex', 'items-center', 'justify-center');
  } else if (styles.display === 'grid') {
    classes.push('grid');
  } else if (styles.display === 'inline-block') {
    classes.push('inline-block');
  }

  // Dimensions
  const wNum = parseInt(styles.width, 10);
  const hNum = parseInt(styles.height, 10);
  if (wNum > 0 && wNum < 500) {
    classes.push(`w-[${styles.width}]`);
  }
  if (hNum > 0 && hNum < 300) {
    classes.push(`h-[${styles.height}]`);
  }

  // Padding
  if (styles.padding && styles.padding !== '0px' && styles.padding !== '0px 0px 0px 0px') {
    const parts = styles.padding.split(/\s+/).filter(Boolean);
    const toTw = (val, prefix) => {
      const num = parseInt(val, 10);
      if (isNaN(num) || num <= 0) return null;
      return num % 4 === 0 && num <= 48 ? `${prefix}-${num / 4}` : `${prefix}-[${val}]`;
    };

    if (parts.length === 1) {
      const cls = toTw(parts[0], 'p');
      if (cls) classes.push(cls);
    } else if (parts.length === 2) {
      const cy = toTw(parts[0], 'py');
      const cx = toTw(parts[1], 'px');
      if (cx) classes.push(cx);
      if (cy) classes.push(cy);
    } else if (parts.length === 4) {
      const [pt, pr, pb, pl] = parts;
      if (pt === pr && pr === pb && pb === pl) {
        const cls = toTw(pt, 'p');
        if (cls) classes.push(cls);
      } else if (pt === pb && pr === pl) {
        const cx = toTw(pr, 'px');
        const cy = toTw(pt, 'py');
        if (cx) classes.push(cx);
        if (cy) classes.push(cy);
      } else {
        const cpt = toTw(pt, 'pt');
        const cpr = toTw(pr, 'pr');
        const cpb = toTw(pb, 'pb');
        const cpl = toTw(pl, 'pl');
        if (cpt) classes.push(cpt);
        if (cpr) classes.push(cpr);
        if (cpb) classes.push(cpb);
        if (cpl) classes.push(cpl);
      }
    }
  }

  // Background
  if (styles.bg && styles.bg !== 'transparent') {
    if (styles.bg === '#000000' || styles.bg === '#000') classes.push('bg-black');
    else if (styles.bg === '#FFFFFF' || styles.bg === '#FFF') classes.push('bg-white');
    else classes.push(`bg-[${styles.bg}]`);
  }

  // Text Color
  if (styles.color && styles.color !== 'transparent') {
    if (styles.color === '#FFFFFF' || styles.color === '#FFF') classes.push('text-white');
    else if (styles.color === '#000000' || styles.color === '#000') classes.push('text-black');
    else classes.push(`text-[${styles.color}]`);
  }

  // Font Size
  const fSize = parseFloat(styles.fontSize);
  if (!isNaN(fSize)) {
    if (fSize <= 12) classes.push('text-xs');
    else if (fSize <= 14) classes.push('text-sm');
    else if (fSize <= 16) classes.push('text-base');
    else if (fSize <= 18) classes.push('text-lg');
    else if (fSize <= 20) classes.push('text-xl');
    else if (fSize <= 24) classes.push('text-2xl');
    else if (fSize > 24) classes.push('text-3xl');
  }

  // Font Weight
  let fWeight = parseInt(styles.fontWeight, 10);
  if (isNaN(fWeight)) {
    if (styles.fontWeight === 'bold') fWeight = 700;
    else if (styles.fontWeight === 'bolder') fWeight = 800;
    else if (styles.fontWeight === 'lighter') fWeight = 300;
    else fWeight = 400;
  }
  if (fWeight >= 700) classes.push('font-bold');
  else if (fWeight >= 600) classes.push('font-semibold');
  else if (fWeight >= 500) classes.push('font-medium');

  // Border Radius
  const rVal = parseFloat(styles.borderRadius);
  if (!isNaN(rVal)) {
    if (rVal === 0) classes.push('rounded-none');
    else if (rVal <= 4) classes.push('rounded-sm');
    else if (rVal <= 6) classes.push('rounded');
    else if (rVal <= 8) classes.push('rounded-md');
    else if (rVal <= 12) classes.push('rounded-lg');
    else if (rVal <= 16) classes.push('rounded-xl');
    else if (rVal <= 24) classes.push('rounded-2xl');
    else if (rVal > 24) classes.push('rounded-full');
  }

  // Border
  if (styles.border && !styles.border.startsWith('0px') && !styles.border.includes('transparent')) {
    classes.push('border border-zinc-700/60');
  }

  // Shadow
  if (styles.boxShadow && styles.boxShadow !== 'none') {
    classes.push('shadow-md');
  }

  // Transitions / Micro-interactions
  classes.push('transition-all duration-150 hover:opacity-95 active:scale-[0.98]');

  const classNameStr = classes.join(' ');
  const componentName = `${tag.charAt(0).toUpperCase() + tag.slice(1)}Component`;

  // Check for child HTML elements in innerHTML
  const hasChildTags = pickedData.innerHTML && /<[a-z][\s\S]*>/i.test(pickedData.innerHTML);
  if (hasChildTags && !VOID_ELEMENTS.has(tag)) {
    const childrenJsx = cleanHtmlToJsx(pickedData.innerHTML, 3);
    if (childrenJsx) {
      return `import React from 'react';

export function ${componentName}() {
  return (
    <${tag} className="${classNameStr}">
${childrenJsx}
    </${tag}>
  );
}`;
    }
  }

  // Void Elements
  if (tag === 'input') {
    return `import React from 'react';

export function ${componentName}() {
  return (
    <input
      type="text"
      placeholder="${safeAttrText || 'Enter text...'}"
      className="${classNameStr}"
    />
  );
}`;
  }

  if (tag === 'img') {
    return `import React from 'react';

export function ${componentName}() {
  return (
    <img
      src="/placeholder.png"
      alt="${safeAttrText || 'Inspected image'}"
      className="${classNameStr}"
    />
  );
}`;
  }

  if (VOID_ELEMENTS.has(tag)) {
    return `import React from 'react';

export function ${componentName}() {
  return <${tag} className="${classNameStr}" />;
}`;
  }

  if (tag === 'button') {
    return `import React from 'react';

export function ${componentName}() {
  return (
    <button className="${classNameStr}">
      ${safeBodyText || 'Action Button'}
    </button>
  );
}`;
  }

  return `import React from 'react';

export function ${componentName}() {
  return (
    <${tag} className="${classNameStr}">
      <span>${safeBodyText || 'Element Content'}</span>
    </${tag}>
  );
}`;
}

/**
 * Generates an AI prompt focused on recreating the inspected component
 */
export function generateComponentAIPrompt(pickedData) {
  if (!pickedData) return '';
  const cleanJsx = decompileHtmlToCleanJsx(pickedData);
  const tag = pickedData.tagName || 'div';
  const hasCrop = !!pickedData.croppedScreenshot;
  return `# Recreate Inspected UI Component: <${tag}>
Source: Live Web Page Element Inspection via UIExtract AI
${hasCrop ? '\n> **👁️ Visual Ground Truth**: The attached cropped screenshot shows the exact isolated component. Replicate its visual layout, padding rhythm, typography, and iconography 1:1.\n' : ''}
## 📐 Measured Specs & Computed Tokens:
- **Element Tag**: \`<${tag}>\`
- **Dimensions**: \`${pickedData.styles?.width || 'auto'} x ${pickedData.styles?.height || 'auto'}\`
- **Background**: \`${pickedData.styles?.bg || 'transparent'}\`
- **Text Color**: \`${pickedData.styles?.color || 'inherit'}\`
- **Typography**: \`${pickedData.styles?.fontFamily || 'inherit'}\` (${pickedData.styles?.fontSize || 'inherit'}, weight: ${pickedData.styles?.fontWeight || '400'})
- **Border Radius**: \`${pickedData.styles?.borderRadius || '0px'}\`
- **Border**: \`${pickedData.styles?.border || 'none'}\`
- **Shadow**: \`${pickedData.styles?.boxShadow || 'none'}\`
- **Transition / Motion**: \`${pickedData.styles?.transition || '150ms cubic-bezier(0.16, 1, 0.3, 1)'}\`

## ⚛️ Clean Decompiled React + Tailwind JSX:
\`\`\`tsx
${cleanJsx}
\`\`\`

## 🛠️ Directives for AI:
1. Implement this component in React with full accessibility (ARIA roles, keyboard nav).
2. Ensure hover, focus-visible, and active states are silky smooth using \`${pickedData.styles?.transition || 'transition-all duration-150'}\`.
3. Keep the styling 100% faithful to the inspected design tokens and cropped visual reference above.
`.trim();
}

/**
 * Converts a raw inline <svg> string into a clean, reusable React TSX Icon component
 */
export function convertSvgToReactComponent(svgItem, index = 0) {
  if (!svgItem || !svgItem.svgHtml) return '// No SVG content';
  const rawName = (svgItem.name || `Icon${index + 1}`)
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('');
  const compName = /^[A-Z]/.test(rawName) ? `${rawName}Icon` : `ExtractedIcon${index + 1}`;
  const jsxSvg = cleanHtmlToJsx(svgItem.svgHtml, 2)
    .replace(/<svg\b([^>]*)>/i, '<svg$1 {...props}>');

  return `import React from 'react';

export function ${compName}(props: React.SVGProps<SVGSVGElement>) {
  return (
${jsxSvg}
  );
}`;
}

/**
 * Generates downloadable .cursorrules file content from extracted design system
 */
export function generateCursorRules(data) {
  if (!data) return '';
  const primary = getColorHex(data?.colors?.accents?.[0] || data?.colors?.accents, getColorHex(data?.colors?.text?.[0] || data?.colors?.text, '#ffffff'));
  const accent = getColorHex(data?.colors?.accents?.[1], getColorHex(data?.colors?.text?.[1], '#71717a'));
  const surface = getColorHex(data?.colors?.backgrounds?.[0] || data?.colors?.backgrounds, '#000000');
  const text = getColorHex(data?.colors?.text?.[0] || data?.colors?.text, '#ffffff');
  const muted = getColorHex(data?.colors?.text?.[1], '#a1a1aa');
  const font = getFontFamily(data?.typography?.families, 'Inter, sans-serif');
  const radius = getRadius(data?.radius, 0, '8px');

  return `# .cursorrules - Project Design System & Architecture Guidelines
# Extracted by UIExtract AI for ${data?.domain || data?.title || 'Project'}

You are a senior full-stack engineer and UI designer. When creating or modifying components, pages, and stylesheets in this project, strictly adhere to the following design system rules:

## 🎨 Design System Tokens
- Primary Brand Color: \`${primary}\`
- Secondary Accent: \`${accent}\`
- Background / Surface: \`${surface}\`
- Text Primary: \`${text}\`
- Text Muted: \`${muted}\`
- Primary Font Family: \`${font}\`
- Base Border Radius: \`${radius}\`

## 🛠️ Tech Stack & Standards
1. Framework: Next.js (App Router), React 19, TypeScript.
2. Styling: Tailwind CSS with utility-first classes matching the tokens above.
3. Icons: Lucide React (\`lucide-react\`).
4. Accessibility: Ensure WCAG AA compliance, proper ARIA attributes, semantic HTML elements, and high-contrast text ratios.
5. Micro-interactions: Include fluid hover transitions, focus rings (\`focus-visible:ring-2\`), and tactile active states (\`active:scale-[0.98]\`).
`.trim();
}

/**
 * Generates Cursor Composer Prompt for 1-click page rebuilding
 */
export function generateCursorComposerPrompt(data) {
  if (!data) return '';
  const primary = getColorHex(data?.colors?.accents?.[0] || data?.colors?.accents, getColorHex(data?.colors?.text?.[0] || data?.colors?.text, '#ffffff'));
  const surface = getColorHex(data?.colors?.backgrounds?.[0] || data?.colors?.backgrounds, '#000000');
  const font = getFontFamily(data?.typography?.families, 'Inter');

  return `Recreate the user interface for "${data?.title || data?.domain || 'Webpage'}" as a production-ready Next.js App Router application.

Follow the project .cursorrules:
- Primary Color: ${primary}
- Surface Color: ${surface}
- Typography: ${font}

Build out the full responsive layout:
1. Navigation Bar with logo, links, and high-contrast CTA.
2. Hero Section with bold typography, pill badge, and dual CTA buttons.
3. Feature Cards / Bento Grid showcasing core capabilities.
4. Clean, multi-column Footer with copyright.

Ensure all components have interactive hover/focus states, clean TypeScript types, and Tailwind CSS styling.`;
}

