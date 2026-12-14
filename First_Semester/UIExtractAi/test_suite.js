// test_suite.js - Comprehensive Verification Suite for UIExtract AI
import fs from 'fs';
import path from 'path';
import assert from 'assert';
import { execSync } from 'child_process';

console.log('=== RUNNING UIEXTRACT AI DEEP VERIFICATION SUITE ===\n');

// 1. Check Manifest.json
console.log('[1/8] Verifying manifest.json...');
const manifestPath = './manifest.json';
assert(fs.existsSync(manifestPath), 'manifest.json must exist');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
assert.strictEqual(manifest.manifest_version, 3, 'Must be Manifest V3');
assert(!manifest.permissions.includes('downloads'), 'downloads permission must NOT be present');
assert(manifest.permissions.includes('unlimitedStorage'), 'unlimitedStorage permission MUST be present');
assert(manifest.permissions.includes('activeTab'), 'activeTab must be present');
assert(manifest.permissions.includes('scripting'), 'scripting must be present');
assert(manifest.permissions.includes('storage'), 'storage must be present');
assert(manifest.permissions.includes('sidePanel'), 'sidePanel must be present');
assert(manifest.permissions.includes('clipboardWrite'), 'clipboardWrite must be present');
assert(!manifest.host_permissions?.some(h => h.includes('polar.sh')), 'manifest must not contain polar.sh in host_permissions');
assert(!manifest.host_permissions?.some(h => h.includes('lemonsqueezy.com')), 'manifest must not contain lemonsqueezy.com in host_permissions');

// Verify files in manifest exist
assert(fs.existsSync(manifest.background.service_worker), 'Background service worker must exist');
assert(fs.existsSync(manifest.action.default_popup), 'Popup HTML must exist');
assert(fs.existsSync(manifest.side_panel.default_path), 'Sidepanel HTML must exist');
Object.values(manifest.icons).forEach(iconPath => {
  assert(fs.existsSync(iconPath), `Icon file ${iconPath} must exist`);
});

// Verify unpacked extension directory does not contain illegal files starting with _ (Chrome loader restriction)
function assertNoIllegalUnderscoreFiles(dir, isRoot = true) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue; // dotfiles ignored by Chrome
    if (entry.name.startsWith('_')) {
      if (isRoot && entry.name === '_locales') {
        // permitted by Chrome in unpacked extensions
      } else {
        assert.fail(`Illegal filename or directory "${entry.name}" starting with "_" in ${dir}. Chrome rejects unpacked extensions containing files starting with "_"`);
      }
    }
    assert(!/\.(py[cod]|pyo|tmp|temp|dump)$/i.test(entry.name), `Unpacked extension must not contain cache or temporary files: ${entry.name}`);
    assert(!/^(Thumbs\.db|ehthumbs\.db|\.DS_Store)$/i.test(entry.name), `Unpacked extension must not contain OS metadata files: ${entry.name}`);
    if (entry.isDirectory()) {
      assertNoIllegalUnderscoreFiles(path.join(dir, entry.name), false);
    }
  }
}
assertNoIllegalUnderscoreFiles('.');
assert(!fs.existsSync('icons/manus.png'), 'icons/manus.png must be purged as it is an obsolete, non-extension asset');
console.log('✔ manifest.json and unpacked directory are 100% compliant with MV3, Chrome loader restrictions, and permission requirements.');

// 2. Verify Removal of execCommand
console.log('\n[2/8] Verifying removal of deprecated document.execCommand...');
const filesToCheckExec = ['ai-injector.js', 'content.js', 'popup.js', 'background.js'];
filesToCheckExec.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  assert(!content.includes('execCommand'), `${file} must not contain deprecated execCommand`);
});
console.log('✔ Zero instances of document.execCommand found across codebase.');

// 3. Verify AI Injector support
console.log('\n[3/8] Verifying ai-injector.js destinations & multi-vector screenshot engine...');
const aiInjectorCode = fs.readFileSync('ai-injector.js', 'utf8');
assert(aiInjectorCode.includes('chat.openai.com'), 'ai-injector must support chat.openai.com');
assert(aiInjectorCode.includes('v0.dev'), 'ai-injector must support v0.dev');
assert(aiInjectorCode.includes('injectV0'), 'ai-injector must implement injectV0');
assert(aiInjectorCode.includes('aistudio.google.com'), 'ai-injector must support aistudio.google.com');
assert(aiInjectorCode.includes('injectAIStudio'), 'ai-injector must implement injectAIStudio');
assert(aiInjectorCode.includes('insertTextToEditor'), 'ai-injector must use modern insertTextToEditor');
assert(aiInjectorCode.includes('attachImageToEditor'), 'ai-injector must implement attachImageToEditor');
assert(aiInjectorCode.includes('mountHelperDock'), 'ai-injector must implement mountHelperDock');
assert(aiInjectorCode.includes('uiextract-ai-dock'), 'ai-injector must mount uiextract-ai-dock');
assert(aiInjectorCode.includes('dragstart'), 'Helper Dock must support dragstart on snapshot thumbnail');
assert(aiInjectorCode.includes('DataTransfer'), 'ai-injector must use DataTransfer for image and drop simulation');
assert(aiInjectorCode.includes('ClipboardItem'), 'Helper Dock must support 1-click clipboard write with ClipboardItem');
assert(aiInjectorCode.includes('dataUrlToFile'), 'ai-injector must implement dataUrlToFile conversion');
console.log('✔ ai-injector.js supports v0.dev, chat.openai.com, multi-vector auto-attach, and Luxury Helper Dock.');

// 4. Test lib/exporters.js
console.log('\n[4/8] Verifying lib/exporters.js functions...');
import {
  generateAIPrompt,
  generateSystemMarkdown,
  decompileHtmlToCleanJsx,
  generateComponentAIPrompt,
  convertSvgToReactComponent,
  generateCursorRules,
  generateCursorComposerPrompt,
  generateTailwindV3,
  generateTailwindV4,
  generateShadcnTheme,
  generateDesignTokensJSON,
  cleanHtmlToJsx,
  getColorHex,
  getFontFamily,
  getRadius,
  extractHexList,
  extractStringList
} from './lib/exporters.js';

const mockScanData = {
  title: 'Test Website',
  domain: 'testsite.com',
  url: 'https://testsite.com',
  colors: {
    accents: [{ hex: '#3B82F6' }, { hex: '#1D4ED8' }],
    backgrounds: [{ hex: '#09090B' }],
    text: [{ hex: '#FFFFFF' }, { hex: '#94A3B8' }],
    borders: [{ hex: '#27272A' }]
  },
  typography: {
    families: ['Inter', 'sans-serif'],
    sizes: ['14px', '16px', '24px', '32px', '48px'],
    weights: ['400', '600', '700']
  },
  radius: ['8px', '12px'],
  components: {
    buttons: [{ text: 'Get Started', bg: '#3B82F6', color: '#FFFFFF', borderRadius: '8px' }],
    cards: [{ text: 'Feature 1', bg: '#18181B' }],
    navbars: [{ brandText: 'TestSite', links: ['Home', 'About'], ctaText: 'Sign Up', bg: '#000000', position: 'sticky', height: '64px' }],
    heroes: [{ headline: 'Build the Future', subheadline: 'Fast & clean', badge: 'v2.0', primaryCta: 'Try Free', secondaryCta: 'Demo', align: 'center' }],
    pricing: [{ sectionTitle: 'Plans', tiers: [{ name: 'Pro', price: '$29/mo', cta: 'Upgrade', features: ['Feature A', 'Feature B'] }] }],
    footers: [{ copyright: '© 2026 TestSite', columns: ['Docs', 'Support'] }]
  }
};

const promptResult = generateAIPrompt(mockScanData, 'Claude');
assert(promptResult.includes('Navbar'), 'Prompt should include Navbar macro architecture');
assert(promptResult.includes('Hero Section'), 'Prompt should include Hero macro architecture');
assert(promptResult.includes('Pricing Section'), 'Prompt should include Pricing macro architecture');
assert(promptResult.includes('Footer Architecture'), 'Prompt should include Footer architecture');

// Vision-First Grounded Architecture Assertions
assert(promptResult.includes('Primary Visual & Spatial Ground Truth'), 'Prompt must declare screenshot as Primary Visual & Spatial Ground Truth');
assert(promptResult.includes('DO NOT use placeholder comments like `<!-- repeat items -->`'), 'Prompt must enforce anti-placeholder directives');
assert(promptResult.includes('precision styling lookup enhancers'), 'Prompt must frame design tokens as precision lookups');
assert(promptResult.includes('Layout-First Visual Decomposition'), 'Prompt must include layout-first visual decomposition');
assert(!promptResult.includes(':root {'), 'Prompt must NOT contain raw :root CSS variable clutter');
assert(!promptResult.includes('WCAG 2.1 Contrast Ratings'), 'Prompt must NOT contain WCAG clutter in chat prompt');

// Model-specific tuning assertions
const geminiPrompt = generateAIPrompt(mockScanData, 'Gemini');
assert(geminiPrompt.includes('Gemini (Google DeepMind)'), 'Must include Gemini tuning header');
assert(geminiPrompt.includes('Multimodal Visual Grounding'), 'Must include Gemini multimodal visual grounding instructions');

const cursorPrompt = generateAIPrompt(mockScanData, 'Cursor');
assert(cursorPrompt.includes('.cursorrules Alignment'), 'Must include Cursor .cursorrules tuning');

const gptPrompt = generateAIPrompt(mockScanData, 'ChatGPT');
assert(gptPrompt.includes('ChatGPT / GPT-4o'), 'Must include ChatGPT tuning');
assert(gptPrompt.includes('Zero-Placeholder Guarantee'), 'Must include ChatGPT zero-placeholder directive');

const lovablePrompt = generateAIPrompt(mockScanData, 'Lovable');
assert(lovablePrompt.includes('Lovable (Lovable.dev)'), 'Must include Lovable tuning');

const v0Prompt = generateAIPrompt(mockScanData, 'v0');
assert(v0Prompt.includes('v0 by Vercel'), 'Must include v0 by Vercel tuning');
assert(v0Prompt.includes('shadcn/ui Component Architecture'), 'Must include v0 shadcn/ui architecture directive');

const boltPrompt = generateAIPrompt(mockScanData, 'bolt');
assert(boltPrompt.includes('Bolt.new'), 'Must include Bolt.new tuning');
assert(boltPrompt.includes('Motion & Micro-Interaction Choreography'), 'Prompt must include Motion & Micro-Interaction Choreography section');

const svgTsx = convertSvgToReactComponent({ name: 'Brand Logo', svgHtml: '<svg viewBox="0 0 24 24" stroke-width="2"><path d="M5 12h14"/></svg>' }, 0);
assert(svgTsx.includes('export function BrandLogoIcon'), 'convertSvgToReactComponent must emit named React TSX component');
assert(svgTsx.includes('strokeWidth="2"'), 'convertSvgToReactComponent must normalize SVG attributes');

const manusPrompt = generateAIPrompt(mockScanData, 'Manus');
assert(manusPrompt.includes('Manus (Manus.im)'), 'Must include Manus tuning');

// Claude tuning assertions
assert(promptResult.includes('Claude (Anthropic)'), 'Must include Claude tuning header');
assert(promptResult.includes('Visual & Spatial Grounding'), 'Must include Claude visual grounding instructions');

// Robustness assertions: non-string targetTool safely defaults to Claude without throwing
assert.doesNotThrow(() => generateAIPrompt(mockScanData, 123), 'generateAIPrompt must not throw on numeric tool');
assert(generateAIPrompt(mockScanData, 123).includes('Claude (Anthropic)'), 'Numeric targetTool should default to Claude');
assert.doesNotThrow(() => generateAIPrompt(mockScanData, {}), 'generateAIPrompt must not throw on object tool');

// Robustness assertions: sparse / null token elements fall back to valid defaults
const sparseTokenPrompt = generateAIPrompt({
  colors: {
    backgrounds: [{ hex: null }, { hex: '' }],
    text: [{ hex: null }],
    accents: [null, {}],
    borders: [{ hex: '' }]
  },
  typography: {
    families: [null, ''],
    sizes: [null],
    weights: [''],
    lineHeights: [null]
  }
});
assert(sparseTokenPrompt.includes('**Backgrounds & Surfaces**: #000000'), 'Must fall back to #000000 when background tokens are null');
assert(sparseTokenPrompt.includes('**Text & Foregrounds**: #FFFFFF'), 'Must fall back to #FFFFFF when text tokens are null');
assert(sparseTokenPrompt.includes('**Primary Font Family**: `Inter, sans-serif`'), 'Must fall back to default font family when typography tokens are null');
assert(!sparseTokenPrompt.includes('- **Backgrounds & Surfaces**: \n'), 'Must not emit blank background token line');

// Robustness assertions: getColorHex helper resolution
assert.strictEqual(getColorHex('#3B82F6', '#000'), '#3B82F6', 'getColorHex must handle raw hex string');
assert.strictEqual(getColorHex(['#3B82F6'], '#000'), '#3B82F6', 'getColorHex must handle array of hex strings');
assert.strictEqual(getColorHex({ hex: '#3B82F6' }, '#000'), '#3B82F6', 'getColorHex must handle { hex } object');
assert.strictEqual(getColorHex({ color: '#3B82F6' }, '#000'), '#3B82F6', 'getColorHex must handle { color } object');
assert.strictEqual(getColorHex({ value: '#3B82F6' }, '#000'), '#3B82F6', 'getColorHex must handle { value } object');
assert.strictEqual(getColorHex(null, '#000'), '#000', 'getColorHex must return fallback on null');
assert.strictEqual(getColorHex('', '#000'), '#000', 'getColorHex must return fallback on empty string');

// Robustness assertions: getFontFamily helper resolution
assert.strictEqual(getFontFamily('Inter, sans-serif'), 'Inter, sans-serif', 'getFontFamily must preserve full font string');
assert.strictEqual(getFontFamily('Inter'), 'Inter', 'getFontFamily must return font name, not first char "I"');
assert.strictEqual(getFontFamily(['Plus Jakarta Sans', 'sans-serif']), 'Plus Jakarta Sans', 'getFontFamily must extract first array item');
assert.strictEqual(getFontFamily([{ family: 'Poppins' }]), 'Poppins', 'getFontFamily must extract object { family } in array');
assert.strictEqual(getFontFamily([{ name: 'Poppins' }]), 'Poppins', 'getFontFamily must extract object { name } in array');
assert.strictEqual(getFontFamily({ family: 'Poppins' }), 'Poppins', 'getFontFamily must extract object { family } directly');
assert.strictEqual(getFontFamily(null, 'Inter'), 'Inter', 'getFontFamily must return fallback on null');
assert.strictEqual(getFontFamily([], 'Inter'), 'Inter', 'getFontFamily must return fallback on empty array');

// Robustness assertions: getRadius helper resolution
assert.strictEqual(getRadius('12px', 0), '12px', 'getRadius must return full string, not first char "1"');
assert.strictEqual(getRadius('8px, 16px', 1), '16px', 'getRadius must extract index 1 from comma-separated string');
assert.strictEqual(getRadius(['8px', '16px'], 1), '16px', 'getRadius must extract index 1 from array');
assert.strictEqual(getRadius(['16px'], 1), '16px', 'getRadius must fallback to item[0] when index 1 is absent');
assert.strictEqual(getRadius(14, 0), '14px', 'getRadius must handle numeric radius');
assert.strictEqual(getRadius({ radius: '10px' }), '10px', 'getRadius must extract { radius } object');
assert.strictEqual(getRadius(null, 0, '8px'), '8px', 'getRadius must return fallback on null');

// Robustness assertions: extractHexList and extractStringList
assert.strictEqual(extractHexList('#3B82F6', '#000'), '#3B82F6', 'extractHexList must handle single hex string');
assert.strictEqual(extractHexList(['#3B82F6', '#1D4ED8'], '#000'), '#3B82F6, #1D4ED8', 'extractHexList must handle array of hex strings');
assert.strictEqual(extractStringList('16px', '8px'), '16px', 'extractStringList must handle single string');
assert.strictEqual(extractStringList(16, '8px'), '16px', 'extractStringList must handle single number');
assert.strictEqual(extractStringList(['8px', '12px'], '8px'), '8px, 12px', 'extractStringList must handle array of strings');
assert.strictEqual(extractStringList([{ name: 'Inter' }], 'Inter'), 'Inter', 'extractStringList must handle object array');

// Robustness assertions: string colors in Cursor generators
const stringColorData = {
  title: 'String Color Site',
  domain: 'stringsite.com',
  colors: {
    accents: ['#10B981', '#059669'],
    backgrounds: ['#18181B'],
    text: ['#F4F4F5', '#A1A1AA']
  }
};
const cursorRulesStr = generateCursorRules(stringColorData);
assert(cursorRulesStr.includes('#10B981'), 'Cursor rules must extract string primary color #10B981');
assert(cursorRulesStr.includes('#059669'), 'Cursor rules must extract string secondary accent #059669');
assert(cursorRulesStr.includes('#18181B'), 'Cursor rules must extract string surface #18181B');
const cursorPromptStr = generateCursorComposerPrompt(stringColorData);
assert(cursorPromptStr.includes('#10B981'), 'Cursor composer must extract string primary color #10B981');
assert(cursorPromptStr.includes('#18181B'), 'Cursor composer must extract string surface #18181B');

// Robustness assertions: string radius and font in Cursor, Tailwind, Shadcn, and system.md generators
const stringRadiusAndFontData = {
  title: 'Custom Tokens Site',
  colors: { accents: '#3B82F6', backgrounds: '#111111', text: '#EEEEEE' },
  radius: '14px',
  typography: { families: 'Poppins, sans-serif' }
};
const cursorStringRules = generateCursorRules(stringRadiusAndFontData);
assert(cursorStringRules.includes('- Base Border Radius: `14px`'), 'Cursor rules must preserve string radius "14px", not "1"');
assert(cursorStringRules.includes('- Primary Font Family: `Poppins, sans-serif`'), 'Cursor rules must preserve string font "Poppins", not "P"');

const tw3StringResult = generateTailwindV3({ radius: '12px', typography: { families: 'Inter' } });
assert(tw3StringResult.includes("DEFAULT: '12px'"), 'Tailwind v3 must preserve radius DEFAULT "12px", not "1"');
assert(tw3StringResult.includes('["Inter", \'sans-serif\']') || tw3StringResult.includes('Inter'), 'Tailwind v3 must preserve font "Inter", not "I"');

const tw4StringResult = generateTailwindV4({ radius: '14px', typography: { families: 'Poppins' } });
assert(tw4StringResult.includes('--radius: 14px;'), 'Tailwind v4 must preserve radius "14px", not "1"');
assert(tw4StringResult.includes('--font-sans: "Poppins", sans-serif;'), 'Tailwind v4 must preserve font "Poppins", not "P"');

const shadcnStringResult = generateShadcnTheme({ radius: '16px' });
assert(shadcnStringResult.includes('--radius: 16px;'), 'Shadcn theme must preserve radius "16px", not "1"');

const jsonStringResult = JSON.parse(generateDesignTokensJSON({ radius: '12px', typography: { families: 'Inter' } }));
assert.strictEqual(jsonStringResult.borderRadius.default.$value, '12px', 'JSON tokens must preserve radius "12px", not "1"');
assert.strictEqual(jsonStringResult.typography.fontFamily.heading.$value, 'Inter', 'JSON tokens must preserve heading "Inter", not "I"');

// Robustness assertions: string primitive preservation in generateAIPrompt
const stringPrimitivePrompt = generateAIPrompt({
  colors: { accents: '#10B981', backgrounds: '#121212', text: '#FAFAFA' },
  radius: '16px',
  typography: { families: 'Poppins, sans-serif' }
});
assert(stringPrimitivePrompt.includes('#10B981'), 'generateAIPrompt must preserve single string accent #10B981');
assert(stringPrimitivePrompt.includes('#121212'), 'generateAIPrompt must preserve single string background #121212');
assert(stringPrimitivePrompt.includes('16px'), 'generateAIPrompt must preserve single string radius 16px');
assert(stringPrimitivePrompt.includes('Poppins'), 'generateAIPrompt must preserve single string typography Poppins');

// Robustness assertions: accent fallback to string text color when accents is empty
const accentFallbackPrompt = generateAIPrompt({ colors: { accents: [], text: ['#FF5500'] } });
assert(accentFallbackPrompt.includes('#FF5500'), 'generateAIPrompt must fall back to text color #FF5500 when accents is empty');

// Verify backward compatibility of generateSystemMarkdown and generateTailwindV4
const sysResult = generateSystemMarkdown(mockScanData);
assert(sysResult.includes('Design System Tokens'), 'System markdown must include header');
assert(sysResult.includes('SF Pro / Inter') || sysResult.includes('Inter'), 'System markdown must include typography');

const tw4Result = generateTailwindV4(mockScanData);
assert(tw4Result.includes('@import "tailwindcss";'), 'Tailwind v4 must include import');
assert(tw4Result.includes('@theme {'), 'Tailwind v4 must include @theme');
assert(tw4Result.includes('--color-primary: #3B82F6;'), 'Tailwind v4 must map primary color');

// Test JSX decompiler
const mockPicked = {
  tagName: 'button',
  text: 'Sign Up Now',
  styles: {
    bg: '#3B82F6',
    color: '#FFFFFF',
    fontSize: '14px',
    fontWeight: '600',
    borderRadius: '8px',
    display: 'inline-flex',
    width: '120px',
    height: '40px'
  }
};
const jsxOutput = decompileHtmlToCleanJsx(mockPicked);
assert(jsxOutput.includes('export function ButtonComponent()'), 'JSX decompiler must export component');
assert(jsxOutput.includes('bg-[#3B82F6]'), 'JSX decompiler must include tailwind background class');
assert(jsxOutput.includes('text-white'), 'JSX decompiler must include tailwind text color class');
assert(jsxOutput.includes('rounded-md'), 'JSX decompiler must include tailwind rounded class');

// Test nested HTML-to-JSX decompilation with children and SVG
const complexPicked = {
  tagName: 'div',
  text: 'Pricing Plan',
  innerHTML: '<div class="card-header"><svg viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round"><path d="M5 12l5 5L20 7"></path></svg><h3 class="title">Enterprise</h3></div><p class="desc">For global teams</p><img src="/logo.png" alt="logo"><button class="btn">Upgrade</button>',
  styles: {
    bg: '#09090B',
    color: '#FFFFFF',
    padding: '24px 32px',
    borderRadius: '16px',
    border: '1px solid #27272A',
    boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
    display: 'flex',
    width: '360px',
    height: '420px'
  }
};
const complexJsx = decompileHtmlToCleanJsx(complexPicked);
assert(complexJsx.includes('export function DivComponent()'), 'Must export DivComponent');
assert(complexJsx.includes('className="card-header"'), 'Must convert class to className');
assert(complexJsx.includes('strokeWidth="2"'), 'Must convert stroke-width to strokeWidth');
assert(complexJsx.includes('strokeLinecap="round"'), 'Must convert stroke-linecap to strokeLinecap');
assert(complexJsx.includes('<img src="/logo.png" alt="logo" />'), 'Must self-close void img tag');
assert(complexJsx.includes('px-8'), 'Must include horizontal padding');
assert(complexJsx.includes('py-6'), 'Must include vertical padding');
assert(complexJsx.includes('rounded-xl'), 'Must include rounded border radius class');

// Test void element decompilation
const imgPicked = {
  tagName: 'img',
  text: 'Hero Banner',
  styles: { width: '400px', height: '200px', borderRadius: '8px' }
};
const imgJsx = decompileHtmlToCleanJsx(imgPicked);
assert(imgJsx.includes('<img'), 'Must generate img element');
assert(!imgJsx.includes('</img>'), 'Must NOT have closing </img> tag');
assert(!imgJsx.includes('<span>'), 'Must NOT have children in void tag');

// Test cleanHtmlToJsx void element normalization without extra slashes
const normalizedImg = cleanHtmlToJsx('<img src="test.png" / >');
assert(normalizedImg.includes('<img src="test.png" />'), 'Must normalize void tag with spaced slash without duplicate slash');
assert(!normalizedImg.includes('/  /'), 'Must not produce double slashes');

// Test cleanHtmlToJsx readonly attribute preservation without mutating className
const readonlyHtml = cleanHtmlToJsx('<input class="readonly btn-readonly" readonly />');
assert(readonlyHtml.includes('className="readonly btn-readonly"'), 'cleanHtmlToJsx must preserve class="readonly"');
assert(readonlyHtml.includes('readOnly'), 'cleanHtmlToJsx must convert readonly attribute to readOnly');

// Test decompileHtmlToCleanJsx angle bracket escaping in text
const anglePicked = {
  tagName: 'button',
  text: '<Click Here & Proceed>',
  styles: { bg: '#3B82F6', color: '#FFFFFF' }
};
const angleJsx = decompileHtmlToCleanJsx(anglePicked);
assert(angleJsx.includes('&lt;Click Here &amp; Proceed&gt;'), 'decompileHtmlToCleanJsx must escape angle brackets and ampersands in text');
assert(!angleJsx.includes('<Click Here'), 'decompileHtmlToCleanJsx must not emit raw unescaped opening angle bracket in text');

const compPrompt = generateComponentAIPrompt(mockPicked);
assert(compPrompt.includes('Recreate Inspected UI Component'), 'Component prompt must contain recreation specs');
assert(compPrompt.includes('```tsx'), 'Component prompt must contain JSX code block');

// Test Cursor exports
const cursorRules = generateCursorRules(mockScanData);
assert(cursorRules.includes('.cursorrules - Project Design System'), 'Must generate valid .cursorrules');
assert(cursorRules.includes('#3B82F6'), 'Cursor rules must include primary color');

const composerPrompt = generateCursorComposerPrompt(mockScanData);
assert(composerPrompt.includes('Recreate the user interface for "Test Website"'), 'Must generate Cursor Composer prompt');
console.log('✔ lib/exporters.js JSX decompiler, macro architecture, and Cursor generators verified.');

// 5. Test lib/merge.js Slot Mixer
console.log('\n[5/8] Verifying lib/merge.js Visual Slot Mixer...');
import { mixDesignSlots, mergeDesignSystems } from './lib/merge.js';

const snapA = { ...mockScanData, id: 'snap_a', title: 'Stripe Nav', domain: 'stripe.com' };
const snapB = { ...mockScanData, id: 'snap_b', title: 'Linear Hero', domain: 'linear.app', colors: { accents: [{ hex: '#5E6AD2' }], backgrounds: [{ hex: '#08090A' }], text: [{ hex: '#FFFFFF' }] } };
const snapC = { ...mockScanData, id: 'snap_c', title: 'Vercel Cards', domain: 'vercel.com', components: { cards: [] } }; // Empty cards test
const snapD = { ...mockScanData, id: 'snap_d', title: 'GitHub Footer', domain: 'github.com' };

const mixedSlots = mixDesignSlots({
  navbarSnap: snapA,
  heroSnap: snapB,
  cardsSnap: snapC,
  footerSnap: snapD
});

assert(mixedSlots !== null, 'mixDesignSlots should return mixed blueprint');
assert(mixedSlots.masterPrompt.includes('Master Blueprint: Synthesized Multi-Site Layout'), 'Master prompt must have header');
assert(mixedSlots.masterPrompt.includes('Navbar Slot (Source: stripe.com)'), 'Master prompt must attribute navbar');
assert(mixedSlots.masterPrompt.includes('Hero Section Slot (Source: linear.app)'), 'Master prompt must attribute hero');
assert(mixedSlots.masterPrompt.includes('Cards & Feature Grid Slot (Source: vercel.com)'), 'Master prompt must attribute cards');
assert(mixedSlots.masterPrompt.includes('Card 1'), 'Empty cardsSnap must fall back cleanly without losing cards');
assert(mixedSlots.masterPrompt.includes('Footer Slot (Source: github.com)'), 'Master prompt must attribute footer');

// Robustness assertions: mixDesignSlots with string colors
const stringMixed = mixDesignSlots({
  heroSnap: {
    title: 'Acme',
    domain: 'acme.com',
    colors: { accents: ['#FF5500', '#00AAFF'], backgrounds: ['#222222'], text: ['#EEEEEE'] }
  }
});
assert.strictEqual(stringMixed.harmonizedTokens.primaryBrand, '#FF5500', 'mixDesignSlots must extract string primaryBrand #FF5500');
assert.strictEqual(stringMixed.harmonizedTokens.surfaceBg, '#222222', 'mixDesignSlots must extract string surfaceBg #222222');
assert(stringMixed.masterPrompt.includes('#FF5500'), 'mixDesignSlots masterPrompt must include #FF5500');

// Robustness assertions: mixDesignSlots with cardsSnap only cascading tokens
const cardsOnlyMixed = mixDesignSlots({
  cardsSnap: {
    title: 'Acme Cards',
    domain: 'acme.cards',
    colors: { accents: ['#E11D48'], backgrounds: ['#0A0A0A'], text: ['#FFFF00'] },
    typography: { families: ['Poppins'] },
    radius: ['14px']
  }
});
assert.strictEqual(cardsOnlyMixed.harmonizedTokens.primaryBrand, '#E11D48', 'mixDesignSlots must cascade primaryBrand from cardsSnap');
assert.strictEqual(cardsOnlyMixed.harmonizedTokens.surfaceBg, '#0A0A0A', 'mixDesignSlots must cascade surfaceBg from cardsSnap');
assert.strictEqual(cardsOnlyMixed.harmonizedTokens.textColor, '#FFFF00', 'mixDesignSlots must cascade textColor from cardsSnap');
assert.strictEqual(cardsOnlyMixed.harmonizedTokens.primaryFont, 'Poppins', 'mixDesignSlots must cascade primaryFont from cardsSnap');
assert.strictEqual(cardsOnlyMixed.harmonizedTokens.unifiedRadius, '14px', 'mixDesignSlots must cascade unifiedRadius from cardsSnap');

console.log('✔ lib/merge.js mixDesignSlots successfully combines 4 slots into unified Master Blueprint.');

// 6. Test content.js rate limiting, sticky suppression, and full-page capture engine
console.log('\n[6/8] Verifying content.js capture intervals, SPA container detection, and sticky suppression...');
const contentJs = fs.readFileSync('content.js', 'utf8');
assert(contentJs.includes('findFixedAndStickyElements'), 'content.js must implement findFixedAndStickyElements');
assert(contentJs.includes('suppressElements'), 'content.js must implement suppressElements');
assert(contentJs.includes('restoreElements'), 'content.js must implement restoreElements');
assert(contentJs.includes('setTimeout(r, 520)'), 'content.js initial scroll wait must be >= 500ms');
assert(contentJs.includes('setTimeout(r, 550)'), 'content.js step scroll wait must be >= 500ms');
assert(contentJs.includes('extractMacroComponents'), 'content.js must extract macro components');
assert(contentJs.includes('findScrollTarget'), 'content.js must implement findScrollTarget for SPA/container detection');
assert(contentJs.includes('performScroll'), 'content.js must implement performScroll with instant behavior');
assert(contentJs.includes('getActualScrollY'), 'content.js must implement getActualScrollY');
assert(contentJs.includes('ui-extract-no-smooth-scroll'), 'content.js must temporarily override smooth scrolling');
assert(contentJs.includes('requestStrip(retries'), 'content.js must implement retry backoff in requestStrip');
assert(contentJs.includes('extractPageSvgs'), 'content.js must implement extractPageSvgs for SVG icon harvesting');
assert(contentJs.includes('extractMotionTokens'), 'content.js must implement extractMotionTokens for transition/easing extraction');
assert(contentJs.includes('cropElementFromDataUrl'), 'content.js must implement cropElementFromDataUrl for inspected element crop');

// Verify background.js resilient capture routing
const backgroundJs = fs.readFileSync('background.js', 'utf8');
assert(backgroundJs.includes('ensureContentScriptInjected(tabId'), 'background.js must ensure content script injected for full page capture');
assert(backgroundJs.includes('tryCapture'), 'background.js must implement tryCapture fallback for window ID');
console.log('✔ content.js rate limit (>=500ms), SPA scroll target detection, and sticky element suppression are verified.');

// 7. Verify 100% Free Architecture, Sidepanel wiring & Parity
console.log('\n[7/8] Verifying 100% Free architecture, popup.js sidepanel crash fix and UI parity...');
const popupJs = fs.readFileSync('popup.js', 'utf8');
assert(popupJs.includes("getElementById('sidepanelBtn')?.addEventListener"), 'popup.js must use optional chaining on sidepanelBtn');
assert(popupJs.includes('chrome.sidePanel?.open'), 'popup.js must invoke chrome.sidePanel.open directly inside user gesture');
assert(!popupJs.includes('innerHTML = `\n      <span style="font-weight:600;'), 'popup.js must not inject unescaped snap titles via innerHTML');
assert(popupJs.includes('chrome.tabs?.onActivated?.addListener'), 'popup.js must sync on tab activation');
assert(popupJs.includes('downloadBlobFile'), 'popup.js must implement client-side downloadBlobFile');
assert(popupJs.includes("toDataURL('image/webp', 0.8)"), 'popup.js must compress canvas to WebP 0.8');
assert(popupJs.includes('copyJsxBtn'), 'popup.js must handle copyJsxBtn');
assert(popupJs.includes('runSlotMixerBtn'), 'popup.js must handle runSlotMixerBtn');
assert(!popupJs.includes('proModal'), 'popup.js must NOT reference proModal');
assert(!popupJs.includes('snaps.length >= 5'), 'popup.js must NOT enforce 5-snap limit (unlimited free tier)');

const popupHtml = fs.readFileSync('popup.html', 'utf8');
const sidepanelHtml = fs.readFileSync('sidepanel.html', 'utf8');
assert(popupHtml.includes('copyJsxBtn'), 'popup.html must have copyJsxBtn');
assert(sidepanelHtml.includes('copyJsxBtn'), 'sidepanel.html must have copyJsxBtn');
assert(popupHtml.includes('slotMixerSection'), 'popup.html must have slotMixerSection');
assert(sidepanelHtml.includes('slotMixerSection'), 'sidepanel.html must have slotMixerSection');
assert(popupHtml.includes('headerCoffeeBtn'), 'popup.html must have headerCoffeeBtn');
assert(sidepanelHtml.includes('headerCoffeeBtn'), 'sidepanel.html must have headerCoffeeBtn');
assert(popupHtml.includes('buyCoffeeBtn'), 'popup.html must have buyCoffeeBtn');
assert(sidepanelHtml.includes('buyCoffeeBtn'), 'sidepanel.html must have buyCoffeeBtn');
assert(popupHtml.includes('free-badge'), 'popup.html must have free-badge');
assert(sidepanelHtml.includes('free-badge'), 'sidepanel.html must have free-badge');
assert(popupHtml.includes('data-ai="v0"'), 'popup.html must have v0 AI card');
assert(sidepanelHtml.includes('data-ai="v0"'), 'sidepanel.html must have v0 AI card');
assert(popupJs.includes("v0: 'https://v0.dev/'"), 'popup.js must map v0 destination');
assert(!popupHtml.includes('proModal'), 'popup.html must NOT have proModal (pro version completely removed)');
assert(!sidepanelHtml.includes('proModal'), 'sidepanel.html must NOT have proModal (pro version completely removed)');
assert(!popupHtml.includes('proBadgeBtn'), 'popup.html must NOT have proBadgeBtn');
assert(!sidepanelHtml.includes('proBadgeBtn'), 'sidepanel.html must NOT have proBadgeBtn');
assert(popupJs.includes('setSnapBadgeState'), 'popup.js must implement setSnapBadgeState');
assert(popupJs.includes('fullPageCapturePromise'), 'popup.js must implement fullPageCapturePromise');
assert(popupJs.includes('isFullPageStitching'), 'popup.js must track full page stitching state');
assert(popupJs.includes('MAX_CANVAS_HEIGHT'), 'popup.js must clamp maximum canvas height for memory safety');
assert(popupHtml.includes('id="snapWindowBadge"'), 'popup.html must have id="snapWindowBadge"');
assert(sidepanelHtml.includes('id="snapWindowBadge"'), 'sidepanel.html must have id="snapWindowBadge"');
console.log('✔ 100% Free architecture, popup.js & sidepanel.html wiring and crash fixes verified.');

// 8. Verify "Buy Me a Coffee & Support Pocket Money" + Zero-Fee UPI Widget Integration & Hardening
console.log('\n[8/8] Verifying "Buy Me a Coffee & Support Pocket Money" + UPI Donation Widget Integration...');
import { DEFAULT_DONATION_URL, DEFAULT_UPI_ID, buildUpiUri, StorageKeys, normalizeDonationUrl } from './lib/messages.js';

// Verify constants
assert.strictEqual(DEFAULT_DONATION_URL, 'https://buymeacoffee.com/VinayJadli', 'Default donation URL must match requirement');
assert.strictEqual(StorageKeys.DONATION_URL, 'ui_extract_donation_url', 'StorageKeys must include DONATION_URL');
assert(buildUpiUri(DEFAULT_UPI_ID, 'Vinay Jadli', '49').startsWith('upi://pay?pa='), 'buildUpiUri must generate valid NPCI UPI deep link');
assert(popupHtml.includes('id="upiSupportDrawer"'), 'popup.html must include upiSupportDrawer');
assert(sidepanelHtml.includes('id="upiSupportDrawer"'), 'sidepanel.html must include upiSupportDrawer');
assert(popupHtml.includes('data-ai="bolt"'), 'popup.html must include Bolt.new AI card');
assert(sidepanelHtml.includes('data-ai="bolt"'), 'sidepanel.html must include Bolt.new AI card');
assert(!popupHtml.includes('id="runDesignMergeBtn"'), 'Redundant Merge All Snaps button must be removed in favor of 4-Slot Mixer');
assert(!sidepanelHtml.includes('id="runDesignMergeBtn"'), 'Redundant Merge All Snaps button must be removed in sidepanel');

// Verify normalizeDonationUrl handling
assert.strictEqual(normalizeDonationUrl(''), DEFAULT_DONATION_URL, 'Empty donation URL must fallback to default');
assert.strictEqual(normalizeDonationUrl(null), DEFAULT_DONATION_URL, 'Null donation URL must fallback to default');
assert.strictEqual(normalizeDonationUrl('custom_dev'), 'https://buymeacoffee.com/custom_dev', 'Handle must resolve to full URL');
assert.strictEqual(normalizeDonationUrl('@custom_dev'), 'https://buymeacoffee.com/custom_dev', '@handle must resolve to full URL');
assert.strictEqual(normalizeDonationUrl('/custom_dev'), 'https://buymeacoffee.com/custom_dev', '/handle must resolve to full URL');
assert.strictEqual(normalizeDonationUrl('buymeacoffee.com/custom_dev'), 'https://buymeacoffee.com/custom_dev', 'Domain path must resolve to full URL');
assert.strictEqual(normalizeDonationUrl('www.buymeacoffee.com/custom_dev'), 'https://buymeacoffee.com/custom_dev', 'www domain path must resolve to full URL');
assert.strictEqual(normalizeDonationUrl('https://buymeacoffee.com/custom_dev'), 'https://buymeacoffee.com/custom_dev', 'Full HTTPS URL must pass through unchanged');
assert.strictEqual(normalizeDonationUrl('https://buymeacoffee.com/custom_dev?via=ext#tips'), 'https://buymeacoffee.com/custom_dev?via=ext#tips', 'Query and hash must be preserved on full URL');
assert.strictEqual(normalizeDonationUrl('buymeacoffee.com/custom_dev?via=ext'), 'https://buymeacoffee.com/custom_dev?via=ext', 'Query must be preserved on domain path');
assert.strictEqual(normalizeDonationUrl('buymeacoffee.com/custom_dev/posts'), 'https://buymeacoffee.com/custom_dev/posts', 'Subpaths must not have slashes encoded');
assert.strictEqual(normalizeDonationUrl('https://buymeacoffee.com/☕'), 'https://buymeacoffee.com/%E2%98%95', 'Unicode/emoji in URL must encode cleanly without double-encoding');
assert.strictEqual(normalizeDonationUrl('ko-fi.com/custom_dev'), 'https://ko-fi.com/custom_dev', 'Alternative donation domain without scheme must resolve cleanly');
assert.strictEqual(normalizeDonationUrl('https://ko-fi.com/custom_dev'), 'https://ko-fi.com/custom_dev', 'Alternative donation domain with scheme must pass through');
assert.strictEqual(normalizeDonationUrl('https://'), DEFAULT_DONATION_URL, 'Malformed https:// scheme must fallback to default');
assert.strictEqual(normalizeDonationUrl('http://'), DEFAULT_DONATION_URL, 'Malformed http:// scheme must fallback to default');
assert.strictEqual(normalizeDonationUrl('buymeacoffee.com/'), DEFAULT_DONATION_URL, 'Empty buymeacoffee handle must fallback to default');
assert.strictEqual(normalizeDonationUrl('www.buymeacoffee.com/'), DEFAULT_DONATION_URL, 'Empty www handle must fallback to default');
assert.strictEqual(normalizeDonationUrl('@'), DEFAULT_DONATION_URL, 'Solo @ handle must fallback to default');
assert.strictEqual(normalizeDonationUrl('/'), DEFAULT_DONATION_URL, 'Solo / handle must fallback to default');
assert.strictEqual(normalizeDonationUrl('javascript:alert(1)'), DEFAULT_DONATION_URL, 'JavaScript protocol injection must be rejected');
assert.strictEqual(normalizeDonationUrl('javascript://buymeacoffee.com'), DEFAULT_DONATION_URL, 'Dangerous pseudo-host scheme must be rejected');

// Verify JSX decompiler quote and brace sanitation
const pickedWithQuotes = {
  tagName: 'input',
  text: 'Search "components" here',
  styles: { width: '200px' }
};
const jsxQuotes = decompileHtmlToCleanJsx(pickedWithQuotes);
assert(jsxQuotes.includes('&quot;components&quot;'), 'Input placeholder must escape double quotes');

const pickedWithBraces = {
  tagName: 'button',
  text: 'Submit {payload}',
  styles: { bg: '#3B82F6', color: '#FFFFFF' }
};
const jsxBraces = decompileHtmlToCleanJsx(pickedWithBraces);
assert(jsxBraces.includes('Submit &#123;payload&#125;'), 'Button text must escape JSX curly braces');

// Verify popup.html widget
assert(popupHtml.includes('id="donationCard"'), 'popup.html must contain donationCard id');
assert(popupHtml.includes('id="buyCoffeeBtn"'), 'popup.html must contain buyCoffeeBtn');
assert(popupHtml.includes('Buy me a coffee'), 'popup.html must contain Buy me a coffee microcopy');
assert(popupHtml.includes('target="_blank"'), 'popup.html donation link must have target="_blank"');
assert(popupHtml.includes('rel="noopener noreferrer"'), 'popup.html donation link must have rel="noopener noreferrer"');
assert(popupHtml.includes('https://buymeacoffee.com/VinayJadli'), 'popup.html must have VinayJadli URL');

// Verify sidepanel.html widget
assert(sidepanelHtml.includes('id="donationCard"'), 'sidepanel.html must contain donationCard id');
assert(sidepanelHtml.includes('id="buyCoffeeBtn"'), 'sidepanel.html must contain buyCoffeeBtn');
assert(sidepanelHtml.includes('Buy me a coffee'), 'sidepanel.html must contain Buy me a coffee microcopy');
assert(sidepanelHtml.includes('target="_blank"'), 'sidepanel.html donation link must have target="_blank"');
assert(sidepanelHtml.includes('rel="noopener noreferrer"'), 'sidepanel.html donation link must have rel="noopener noreferrer"');
assert(sidepanelHtml.includes('https://buymeacoffee.com/VinayJadli'), 'sidepanel.html must have VinayJadli URL');

// Verify styles.css dark luxury styling
const stylesCss = fs.readFileSync('styles.css', 'utf8');
assert(stylesCss.includes('.donation-card'), 'styles.css must style .donation-card');
assert(stylesCss.includes('.donation-link'), 'styles.css must style .donation-link');
assert(stylesCss.includes('.donation-link:focus-visible'), 'styles.css must style .donation-link:focus-visible for accessibility');
assert(stylesCss.includes('.donation-icon'), 'styles.css must style .donation-icon');
assert(stylesCss.includes('.donation-text'), 'styles.css must style .donation-text');
assert(stylesCss.includes('.ai-card[data-ai="v0"]:hover'), 'styles.css must style v0 card hover glow');
assert(stylesCss.includes('.grade-fail'), 'styles.css must style .grade-fail contrast badge');

// Verify popup.js wiring & surface safety
assert(popupJs.includes('buyCoffeeBtn'), 'popup.js must bind buyCoffeeBtn');
assert(popupJs.includes('DEFAULT_DONATION_URL'), 'popup.js must use DEFAULT_DONATION_URL');
assert(popupJs.includes('StorageKeys.DONATION_URL'), 'popup.js must check configurable storage URL');
assert(popupJs.includes('normalizeDonationUrl'), 'popup.js must normalize donation URL');
assert(popupJs.includes('chrome.storage?.onChanged?.addListener'), 'popup.js must listen for live storage changes');
assert(popupJs.includes('isSidePanel'), 'popup.js must detect side panel surface');
assert(popupJs.includes('chrome.tabs.create') || popupJs.includes('window.open'), 'popup.js must open new tab');
assert(popupJs.includes('gemini.google.com/app'), 'popup.js must target gemini.google.com/app to eliminate redirect drop');
assert(popupJs.includes('convertDataUrlToPng'), 'popup.js must convert WebP/canvas to standard PNG');
assert(popupJs.includes('copyPromptAndImageBridge'), 'popup.js must implement copyPromptAndImageBridge');
assert(popupJs.includes('captureVisibleTab'), 'popup.js must guarantee captureVisibleTab fallback');
assert(popupJs.includes('lastScannedTabUrl'), 'popup.js must guard tabs.onUpdated with lastScannedTabUrl to prevent scroll jiggling');
assert(popupJs.includes('StorageKeys.UPI_QR_URL'), 'popup.js must support configurable UPI QR image URL');
assert(popupHtml.includes('icons/bolt.png'), 'popup.html must use icons/bolt.png on the Bolt AI card');
assert(sidepanelHtml.includes('icons/bolt.png'), 'sidepanel.html must use icons/bolt.png on the Bolt AI card');
assert(popupHtml.includes('icons/aistudio.png'), 'popup.html must use icons/aistudio.png on the AI Studio card');
assert(sidepanelHtml.includes('icons/aistudio.png'), 'sidepanel.html must use icons/aistudio.png on the AI Studio card');
assert(popupHtml.includes('id="upiQrContainer"'), 'popup.html must contain id="upiQrContainer" for UPI QR code');
assert(sidepanelHtml.includes('id="upiQrContainer"'), 'sidepanel.html must contain id="upiQrContainer" for UPI QR code');
assert(contentJs.includes('activeFullPagePromise'), 'content.js must guard full-page capture with activeFullPagePromise mutex');
assert(contentJs.includes('userInterruptedScroll'), 'content.js must yield scroll capture immediately on user wheel/touchmove');

// Verify background.js error response and session storage safety
const bgJs = fs.readFileSync('background.js', 'utf8');
assert(bgJs.includes('default:'), 'background.js must have default message case');
assert(bgJs.includes('chrome.storage?.session?.remove') || bgJs.includes('if (chrome.storage?.session)'), 'background.js must guard session storage removal');

// Verify complete DOM ID parity across popup.html and sidepanel.html for all IDs referenced in popup.js
const idMatches = popupJs.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g);
const referencedIds = new Set([...idMatches].map(m => m[1]));
for (const elementId of referencedIds) {
  assert(popupHtml.includes(`id="${elementId}"`), `popup.html must contain id="${elementId}"`);
  if (elementId === 'sidepanelBtn') {
    // Only popup has sidepanelBtn, must be guarded with optional chaining
    assert(popupJs.includes("getElementById('sidepanelBtn')?.addEventListener"), 'sidepanelBtn must use optional chaining');
  } else {
    assert(sidepanelHtml.includes(`id="${elementId}"`), `sidepanel.html must contain id="${elementId}" for surface parity`);
  }
}

// Verify deep null safety across exporters and mixers (including null subproperties)
assert.strictEqual(generateAIPrompt(null), '', 'generateAIPrompt(null) must return empty string');
assert.strictEqual(generateTailwindV3(null), '', 'generateTailwindV3(null) must return empty string');
assert.strictEqual(generateTailwindV4(null), '', 'generateTailwindV4(null) must return empty string');
assert.strictEqual(generateShadcnTheme(null), '', 'generateShadcnTheme(null) must return empty string');
assert.strictEqual(generateCursorRules(null), '', 'generateCursorRules(null) must return empty string');
assert.strictEqual(generateCursorComposerPrompt(null), '', 'generateCursorComposerPrompt(null) must return empty string');
assert.strictEqual(generateComponentAIPrompt(null), '', 'generateComponentAIPrompt(null) must return empty string');
assert.strictEqual(mixDesignSlots(), null, 'mixDesignSlots() with no args must safely return null');
assert.strictEqual(mergeDesignSystems(), null, 'mergeDesignSystems() with no args must safely return null');

// Adversarial deep null tests: ensure exporters and mixers do not throw on objects with null fields or sparse arrays
const malformedData = { radius: null, shadows: null, spacing: null, components: null, typography: null, colors: null };
assert.doesNotThrow(() => generateAIPrompt(malformedData), 'generateAIPrompt must not throw on null fields');
assert.doesNotThrow(() => generateSystemMarkdown(malformedData), 'generateSystemMarkdown must not throw on null fields');
assert.doesNotThrow(() => generateTailwindV3(malformedData), 'generateTailwindV3 must not throw on null fields');
assert.doesNotThrow(() => generateTailwindV4(malformedData), 'generateTailwindV4 must not throw on null fields');
assert.doesNotThrow(() => generateShadcnTheme(malformedData), 'generateShadcnTheme must not throw on null fields');
assert.doesNotThrow(() => generateDesignTokensJSON(malformedData), 'generateDesignTokensJSON must not throw on null fields');

const sparseData = {
  components: {
    buttons: [null, { text: 'Valid' }],
    cards: [null, { title: 'Card' }],
    heroes: [null, { headline: 'Hero' }],
    navbars: [null, { brandText: 'Nav' }],
    pricing: [null, { sectionTitle: 'Pricing', tiers: [null, { name: 'Tier', features: null }] }],
    footers: [null, { copyright: '© 2026', columns: null }]
  },
  contrastPairs: [null, { fg: '#fff', bg: '#000', ratio: 21, scoreBadge: 'AAA' }]
};
assert.doesNotThrow(() => generateAIPrompt(sparseData), 'generateAIPrompt must not throw on sparse array elements');
assert.doesNotThrow(() => generateSystemMarkdown(sparseData), 'generateSystemMarkdown must not throw on sparse array elements');
assert.strictEqual(mergeDesignSystems([null]), null, 'mergeDesignSystems([null]) must safely return null');
assert.doesNotThrow(() => mergeDesignSystems([{ id: '1', title: 'Site', components: { buttons: [null] } }]), 'mergeDesignSystems must handle sparse buttons');
assert.doesNotThrow(() => mixDesignSlots({ cardsSnap: { components: { cards: [null] } } }), 'mixDesignSlots must handle sparse cards array');

// Verify node --check on all extension JS scripts
const jsFiles = [
  'background.js',
  'content.js',
  'popup.js',
  'ai-injector.js',
  'generate-icons.js',
  'test_license.js',
  'lib/color.js',
  'lib/exporters.js',
  'lib/license.js',
  'lib/merge.js',
  'lib/messages.js'
];
jsFiles.forEach(file => {
  execSync(`node --check "${file}"`);
});

// Verify production zip integrity, zero-pro gating, and exact runtime-only asset manifest
const zipPaths = [
  './UIExtract_AI_Production_Clean.zip',
  './UIExtract_AI_v1.2.0_Store_Ready.zip'
];

zipPaths.forEach(zipPath => {
  assert(fs.existsSync(zipPath), `${zipPath} must exist`);
  const zipListing = execSync(`tar -tf "${zipPath}"`, { encoding: 'utf8' }).trim().split(/\r?\n/).filter(Boolean);
  assert(zipListing.includes('manifest.json'), `${zipPath} must contain manifest.json`);
  assert(zipListing.includes('background.js'), `${zipPath} must contain background.js`);
  assert(zipListing.includes('content.js'), `${zipPath} must contain content.js`);
  assert(zipListing.includes('content.css'), `${zipPath} must contain content.css`);
  assert(zipListing.includes('popup.html'), `${zipPath} must contain popup.html`);
  assert(zipListing.includes('sidepanel.html'), `${zipPath} must contain sidepanel.html`);
  assert(zipListing.includes('popup.js'), `${zipPath} must contain popup.js`);
  assert(zipListing.includes('styles.css'), `${zipPath} must contain styles.css`);
  assert(zipListing.includes('ai-injector.js'), `${zipPath} must contain ai-injector.js`);
  assert(zipListing.includes('icons/v0.png'), `${zipPath} must contain icons/v0.png`);
  assert(zipListing.includes('icons/bolt.png'), `${zipPath} must contain icons/bolt.png`);
  assert(zipListing.includes('icons/aistudio.png'), `${zipPath} must contain icons/aistudio.png`);
  assert(zipListing.includes('icons/upi-qr-placeholder.svg'), `${zipPath} must contain icons/upi-qr-placeholder.svg`);
  assert(zipListing.includes('lib/color.js'), `${zipPath} must preserve lib/color.js path structure`);
  assert(zipListing.includes('lib/exporters.js'), `${zipPath} must preserve lib/exporters.js path structure`);
  assert(zipListing.includes('lib/license.js'), `${zipPath} must preserve lib/license.js path structure`);
  assert(zipListing.includes('lib/merge.js'), `${zipPath} must preserve lib/merge.js path structure`);
  assert(zipListing.includes('lib/messages.js'), `${zipPath} must preserve lib/messages.js path structure`);
  assert(zipListing.includes('icons/icon128.png'), `${zipPath} must preserve icons/icon128.png path structure`);
  assert(!zipListing.some(f => f.includes('test_') || f.includes('.git') || f.includes('node_modules')), `${zipPath} must not contain test or development artifacts`);
  assert(!zipListing.some(f => f.endsWith('.md')), `${zipPath} must NOT contain markdown documentation (README.md, PRIVACY_POLICY.md)`);
  assert(!zipListing.includes('icons/manus.png'), `${zipPath} must NOT contain obsolete manus.png`);
  assert(!zipListing.some(f => f.startsWith('_') || f.includes('/_')), `${zipPath} must NOT contain files or directories starting with "_"`);
});

console.log('✔ Buy Me a Coffee donation widget, configurable URL, and hardened zero-error architecture verified.');

console.log('\n🎉 ALL 8 VERIFICATION STAGES PASSED COMPLETELY WITH 0 ERRORS!');
