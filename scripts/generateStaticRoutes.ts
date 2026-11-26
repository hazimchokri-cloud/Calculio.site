import fs from 'fs';
import path from 'path';
import { generateSitemapEntries } from '../src/utils/sitemapGenerator';
import { CALCULATORS } from '../src/data/calculatorDirectory';
import { CATEGORIES } from '../src/data/categories';
import { BLOG_POSTS } from '../src/data/blogPosts';
import {
  PERCENTAGE_CALCULATOR_FAQ_SCHEMA,
  PERCENTAGE_CALCULATOR_ARTICLE_SCHEMA
} from '../src/data/percentageCalculatorArticle';
import { 
  CATEGORY_URL_PREFIX, 
  getCalculatorUrl, 
  getCategoryUrl, 
  getBlogPostUrl,
  buildCalculatorSchema,
  buildArticleSchema,
  buildBreadcrumbSchema
} from '../src/utils/seo';

const BASE_URL = 'https://calculio.site';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

interface RouteConfig {
  routePath: string; // e.g. "/about" or "/financial-calculators/mortgage-calculator"
  title: string;
  description: string;
  keywords?: string[];
  canonicalUrl: string;
  ogType?: 'website' | 'article' | 'profile';
  ogImage?: string;
  schema?: Record<string, any> | Record<string, any>[];
}

function buildRoutes(): RouteConfig[] {
  const routes: RouteConfig[] = [];
  const sitemapEntries = generateSitemapEntries(BASE_URL);

  // Map sitemap entries to RouteConfig
  for (const entry of sitemapEntries) {
    const rawPath = entry.loc.replace(BASE_URL, '');
    const cleanPath = rawPath.replace(/^\/+|\/+$/g, '');
    if (!cleanPath) {
      // Homepage is dist/index.html
      continue;
    }

    let description = 'Free, fast, and mathematically verified online calculation tools with transparent formulas and step-by-step breakdowns on Calculio.';
    let schema: any = undefined;

    // Check if calculator
    const calc = CALCULATORS.find(c => {
      const calcUrl = getCalculatorUrl(c).replace(/^\/+|\/+$/g, '');
      return calcUrl === cleanPath || c.id === cleanPath;
    });

    let routeTitle = entry.title;
    let keywords: string[] | undefined = undefined;
    let ogType: 'website' | 'article' | 'profile' | undefined = undefined;
    let ogImage: string | undefined = undefined;

    if (calc) {
      if (calc.seoTitle) {
        routeTitle = calc.seoTitle;
      }
      description = calc.metaDescription || calc.description;
      keywords = calc.metaKeywords;
      ogType = calc.ogType;
      ogImage = calc.ogImage
        ? (calc.ogImage.startsWith('http') ? calc.ogImage : `${BASE_URL}${calc.ogImage.startsWith('/') ? calc.ogImage : `/${calc.ogImage}`}`)
        : undefined;
      const calcSchema = buildCalculatorSchema(calc, BASE_URL);
      const cat = CATEGORIES.find(c => c.id === calc.category);
      const breadcrumbSchema = buildBreadcrumbSchema([
        { name: 'Home', url: BASE_URL },
        { name: cat ? cat.name : 'Calculators', url: `${BASE_URL}${getCategoryUrl(cat || calc.category)}` },
        { name: calc.name, url: `${BASE_URL}${getCalculatorUrl(calc)}` }
      ]);
      schema =
        calc.id === 'percentage-calculator'
          ? [calcSchema, breadcrumbSchema, PERCENTAGE_CALCULATOR_ARTICLE_SCHEMA, PERCENTAGE_CALCULATOR_FAQ_SCHEMA]
          : calcSchema;
    } else {
      // Check if category
      const cat = CATEGORIES.find(c => {
        const catUrl = getCategoryUrl(c).replace(/^\/+|\/+$/g, '');
        return catUrl === cleanPath;
      });
      if (cat) {
        description = `${cat.description} Explore verified online calculators with instant calculation results.`;
      } else {
        // Check if blog post
        const post = BLOG_POSTS.find(p => {
          const postUrl = getBlogPostUrl(p.slug).replace(/^\/+|\/+$/g, '');
          return postUrl === cleanPath;
        });
        if (post) {
          description = post.metaDescription || post.excerpt;
          schema = buildArticleSchema(post, BASE_URL);
        } else if (cleanPath === 'about') {
          description = 'Learn about Calculio, an English-language platform of free online calculators for finance, health, math and unit conversions, built with transparent formulas.';
        } else if (cleanPath === 'contact') {
          description = 'Contact Calculio to report an issue, share feedback or request a new free online calculator. We read every message.';
        } else if (cleanPath === 'calculators') {
          description = 'Directory of all free online calculators across finance, fitness, math, conversions, business, real estate, and daily calculations.';
        } else if (cleanPath === 'blog') {
          description = 'Calculio Blog - Formulas, amortization math, and in-depth calculation guides.';
        } else if (cleanPath === 'sitemap') {
          description = 'Complete XML sitemap and directory index of all calculation tools on Calculio.';
        } else if (cleanPath === 'privacy') {
          description = 'Calculio Privacy Policy - How we protect your data with 100% private, client-side calculations.';
        } else if (cleanPath === 'terms') {
          description = 'Calculio Terms of Use - Guidelines and agreements for using Calculio calculation tools.';
        } else if (cleanPath === 'disclaimer') {
          description = 'Calculio Disclaimer - Terms covering calculator estimates, formulas, and informational content.';
        }
      }
    }

    routes.push({
      routePath: `/${cleanPath}`,
      title: routeTitle,
      description,
      keywords,
      canonicalUrl: entry.loc,
      ogType,
      ogImage,
      schema
    });
  }

  // Direct calculator ID aliases: e.g. /mortgage-calculator in addition to /financial-calculators/mortgage-calculator
  for (const calc of CALCULATORS) {
    const directPath = `/${calc.id}`;
    const canonicalPath = getCalculatorUrl(calc);
    if (directPath !== canonicalPath) {
      routes.push({
        routePath: directPath,
        title: calc.seoTitle || `${calc.name} - Free Online Calculator | Calculio`,
        description: calc.metaDescription || calc.description,
        keywords: calc.metaKeywords,
        canonicalUrl: `${BASE_URL}${canonicalPath}`,
        ogType: calc.ogType,
        ogImage: calc.ogImage
          ? (calc.ogImage.startsWith('http') ? calc.ogImage : `${BASE_URL}${calc.ogImage.startsWith('/') ? calc.ogImage : `/${calc.ogImage}`}`)
          : undefined,
        schema:
          calc.id === 'percentage-calculator'
            ? [
                buildCalculatorSchema(calc, BASE_URL),
                buildBreadcrumbSchema([
                  { name: 'Home', url: BASE_URL },
                  { name: 'Math & Algebra', url: `${BASE_URL}/math-calculators` },
                  { name: calc.name, url: `${BASE_URL}${canonicalPath}` }
                ]),
                PERCENTAGE_CALCULATOR_ARTICLE_SCHEMA,
                PERCENTAGE_CALCULATOR_FAQ_SCHEMA
              ]
            : buildCalculatorSchema(calc, BASE_URL)
      });
    }
  }

  // Common aliases
  const aliases = [
    {
      routePath: '/all-calculators',
      title: 'All Free Online Calculators | Calculio Directory',
      description: 'Browse all free online calculators across finance, health, math, business, and daily tools.',
      canonicalUrl: `${BASE_URL}/calculators`
    },
    {
      routePath: '/privacy-policy',
      title: 'Privacy Policy | Calculio',
      description: 'Calculio Privacy Policy - How we protect your data with 100% private, client-side calculations.',
      canonicalUrl: `${BASE_URL}/privacy`
    },
    {
      routePath: '/terms-of-use',
      title: 'Terms of Use | Calculio',
      description: 'Calculio Terms of Use - Guidelines and agreements for using Calculio calculation tools.',
      canonicalUrl: `${BASE_URL}/terms`
    },
    {
      routePath: '/terms-of-service',
      title: 'Terms of Service | Calculio',
      description: 'Calculio Terms of Service - Guidelines and agreements for using Calculio calculation tools.',
      canonicalUrl: `${BASE_URL}/terms`
    },
    {
      routePath: '/disclosure',
      title: 'Disclaimer & Disclosure | Calculio',
      description: 'Calculio Disclaimer - Terms covering calculator estimates, formulas, and informational content.',
      canonicalUrl: `${BASE_URL}/disclaimer`
    }
  ];

  for (const alias of aliases) {
    routes.push(alias);
  }

  // Deduplicate by routePath
  const seen = new Set<string>();
  const uniqueRoutes: RouteConfig[] = [];
  for (const r of routes) {
    if (!seen.has(r.routePath)) {
      seen.add(r.routePath);
      uniqueRoutes.push(r);
    }
  }

  return uniqueRoutes;
}

function run() {
  const distDir = path.resolve(process.cwd(), 'dist');
  const indexHtmlPath = path.join(distDir, 'index.html');

  if (!fs.existsSync(indexHtmlPath)) {
    console.error('Error: dist/index.html not found! Run "vite build" before generating static routes.');
    process.exit(1);
  }

  const baseHtml = fs.readFileSync(indexHtmlPath, 'utf8');
  const routes = buildRoutes();

  console.log(`Generating ${routes.length} static HTML route files in dist/...`);

  let count = 0;
  for (const r of routes) {
    const cleanSegments = r.routePath.replace(/^\/+|\/+$/g, '').split('/');
    const targetDir = path.join(distDir, ...cleanSegments);

    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    let customizedHtml = baseHtml;

    // Update Title
    customizedHtml = customizedHtml.replace(
      /<title>.*?<\/title>/i,
      `<title>${escapeHtml(r.title)}</title>`
    );

    // Update Meta Description
    if (customizedHtml.match(/<meta\s+name=["']description["'][^>]*>/i)) {
      customizedHtml = customizedHtml.replace(
        /<meta\s+name=["']description["'][^>]*>/i,
        `<meta name="description" content="${escapeHtml(r.description)}" />`
      );
    }

    // Update Canonical Link
    if (customizedHtml.match(/<link\s+rel=["']canonical["'][^>]*>/i)) {
      customizedHtml = customizedHtml.replace(
        /<link\s+rel=["']canonical["'][^>]*>/i,
        `<link rel="canonical" href="${r.canonicalUrl}" />`
      );
    } else {
      customizedHtml = customizedHtml.replace(
        /<\/head>/i,
        `  <link rel="canonical" href="${r.canonicalUrl}" />\n  </head>`
      );
    }

    // Update Keywords (only when explicitly configured)
    if (r.keywords && r.keywords.length > 0) {
      const kwContent = escapeHtml(r.keywords.join(', '));
      if (customizedHtml.match(/<meta\s+name=["']keywords["'][^>]*>/i)) {
        customizedHtml = customizedHtml.replace(
          /<meta\s+name=["']keywords["'][^>]*>/i,
          `<meta name="keywords" content="${kwContent}" />`
        );
      } else {
        customizedHtml = customizedHtml.replace(
          /<\/head>/i,
          `  <meta name="keywords" content="${kwContent}" />\n  </head>`
        );
      }
    }

    // Update Open Graph tags
    customizedHtml = customizedHtml.replace(
      /<meta\s+property=["']og:title["'][^>]*>/i,
      `<meta property="og:title" content="${escapeHtml(r.title)}" />`
    );
    customizedHtml = customizedHtml.replace(
      /<meta\s+property=["']og:description["'][^>]*>/i,
      `<meta property="og:description" content="${escapeHtml(r.description)}" />`
    );
    if (r.ogType) {
      customizedHtml = customizedHtml.replace(
        /<meta\s+property=["']og:type["'][^>]*>/i,
        `<meta property="og:type" content="${r.ogType}" />`
      );
    }
    if (customizedHtml.match(/<meta\s+property=["']og:url["'][^>]*>/i)) {
      customizedHtml = customizedHtml.replace(
        /<meta\s+property=["']og:url["'][^>]*>/i,
        `<meta property="og:url" content="${r.canonicalUrl}" />`
      );
    } else {
      customizedHtml = customizedHtml.replace(
        /<\/head>/i,
        `  <meta property="og:url" content="${r.canonicalUrl}" />\n  </head>`
      );
    }
    if (r.ogImage) {
      if (customizedHtml.match(/<meta\s+property=["']og:image["'][^>]*>/i)) {
        customizedHtml = customizedHtml.replace(
          /<meta\s+property=["']og:image["'][^>]*>/i,
          `<meta property="og:image" content="${r.ogImage}" />`
        );
      } else {
        customizedHtml = customizedHtml.replace(
          /<\/head>/i,
          `  <meta property="og:image" content="${r.ogImage}" />\n  </head>`
        );
      }

      const twitterTags = [
        `<meta name="twitter:card" content="summary_large_image" />`,
        `<meta name="twitter:title" content="${escapeHtml(r.title)}" />`,
        `<meta name="twitter:description" content="${escapeHtml(r.description)}" />`,
        `<meta name="twitter:image" content="${r.ogImage}" />`
      ].join('\n  ');
      customizedHtml = customizedHtml.replace(/<\/head>/i, `  ${twitterTags}\n  </head>`);
    }

    // Inject JSON-LD Schema if present
    if (r.schema) {
      const schemaScript = `  <script id="calculio-jsonld-schema" type="application/ld+json">${JSON.stringify(r.schema)}</script>\n`;
      customizedHtml = customizedHtml.replace(/<\/head>/i, `${schemaScript}  </head>`);
    }

    const destFile = path.join(targetDir, 'index.html');
    fs.writeFileSync(destFile, customizedHtml, 'utf8');
    count++;
  }

  // Ensure .nojekyll exists in dist/
  const noJekyllDist = path.join(distDir, '.nojekyll');
  fs.writeFileSync(noJekyllDist, '', 'utf8');

  // Ensure CNAME exists in dist/
  const cnameDist = path.join(distDir, 'CNAME');
  if (!fs.existsSync(cnameDist)) {
    fs.writeFileSync(cnameDist, 'calculio.site\n', 'utf8');
  }

  console.log(`Successfully generated ${count} static HTML routes, .nojekyll, and CNAME in dist/!`);
}

run();
