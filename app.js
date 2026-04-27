const express = require("express");
const path = require("path");
const axios = require("axios");
const { instagramGetUrl } = require("instagram-url-direct");
const getFBInfo = require("@xaviabot/fb-downloader");
const youtubeDl = require("youtube-dl-exec");

const app = express();
const PORT = process.env.PORT || 3000;
const IG_APP_ID = "936619743392459";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
const FACEBOOK_USER_AGENT = "Mozilla/5.0";
const PROFILE_TIMELINE_QUERY_HASH = "17888483320059182";
const PROFILE_PAGE_SIZE = 50;
const PROFILE_PREFETCH_TARGET = 24;
const PROFILE_LOAD_MORE_TARGET = 24;
const PROFILE_MAX_PAGE_PASSES = 3;
const FACEBOOK_AVATAR = "/facebook-badge.svg";
const YOUTUBE_AVATAR = "/youtube-badge.svg";
const FACEBOOK_CACHE_TTL = 1000 * 60 * 15;
const YOUTUBE_CACHE_TTL = 1000 * 60 * 20;

const facebookCache = new Map();
const youtubeCache = new Map();

const staticPages = {
  about: {
    title: "About Snipinsta",
    eyebrow: "About",
    heading: "About Snipinsta",
    intro:
      "Snipinsta is built to make downloading public Instagram, Facebook, and YouTube content simple, fast, and accessible across desktop and mobile devices.",
    sections: [
      {
        title: "What We Do",
        paragraphs: [
          "Snipinsta helps users preview and download public social content with a clean browser-based workflow across Instagram, Facebook, and YouTube.",
          "The goal is to remove friction: paste a link, preview the content, and download it in just a few steps.",
        ],
      },
      {
        title: "Our Focus",
        paragraphs: [
          "We focus on speed, usability, and a polished interface that works well on phones, tablets, and desktop browsers.",
        ],
        list: [
          "Fast preview and download flow",
          "No account login required for supported public links",
          "Simple, responsive user experience",
          "Designed for public social media content only",
        ],
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    eyebrow: "Privacy Policy",
    heading: "Privacy Policy",
    intro:
      "This Privacy Policy explains how Snipinsta handles information when you use the website.",
    sections: [
      {
        title: "Data Collection",
        paragraphs: [
          "Snipinsta is designed to minimize data handling. We do not require account creation or social platform login to use supported downloader flows.",
          "We do not intentionally store your download history or platform credentials.",
        ],
      },
      {
        title: "Usage Information",
        paragraphs: [
          "Basic technical data such as browser type, device type, and limited analytics information may be collected to improve site stability and performance.",
        ],
      },
      {
        title: "Third-Party Services",
        paragraphs: [
          "Certain infrastructure or analytics providers may process technical information as part of delivering the service. Their handling of information is governed by their own policies.",
        ],
      },
      {
        title: "Your Responsibility",
        paragraphs: [
          "Use the service responsibly and only for public content you are permitted to access and download.",
        ],
      },
    ],
  },
  terms: {
    title: "Terms of Service",
    eyebrow: "Terms of Service",
    heading: "Terms of Service",
    intro:
      "By using Snipinsta, you agree to these basic terms governing access to the website and its downloader tools.",
    sections: [
      {
        title: "Acceptable Use",
        paragraphs: [
          "You agree to use Snipinsta only for lawful purposes and in a way that does not violate copyright, privacy, or platform rules.",
        ],
        list: [
          "Do not use the service for illegal redistribution",
          "Do not attempt to abuse, overload, or disrupt the site",
          "Respect intellectual property and creator rights",
        ],
      },
      {
        title: "Service Availability",
        paragraphs: [
          "We may update, modify, or discontinue parts of the service at any time without prior notice.",
          "Availability may depend on third-party platforms and public content access.",
        ],
      },
      {
        title: "No Affiliation",
        paragraphs: [
          "Snipinsta is an independent tool and is not affiliated with, endorsed by, or sponsored by Instagram, Meta, Facebook, YouTube, or Google.",
        ],
      },
      {
        title: "Limitation of Responsibility",
        paragraphs: [
          "You are responsible for how you use downloaded content. Snipinsta provides a tool interface, but does not grant rights to reuse, republish, or distribute content.",
        ],
      },
    ],
  },
  contact: {
    title: "Contact Snipinsta",
    eyebrow: "Contact",
    heading: "Contact",
    intro:
      "If you need help, want to report an issue, or have a legal or content-related question, use the contact details below.",
    sections: [
      {
        title: "General Support",
        paragraphs: [
          "For support requests, bug reports, or feedback, please contact us by email.",
          "Email: support@snipinsta.to",
        ],
      },
      {
        title: "Legal & Copyright Requests",
        paragraphs: [
          "If you are a rights holder and need to reach us regarding content misuse or legal concerns, please include full details in your message.",
          "Email: legal@snipinsta.to",
        ],
      },
      {
        title: "Response Time",
        paragraphs: [
          "We aim to review messages as quickly as possible, though response times can vary depending on the nature of the request.",
        ],
      },
    ],
  },
};

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return ["http:", "https:"].includes(parsed.protocol);
  } catch {
    return false;
  }
}

function sanitizeFileBase(name) {
  return (name || "social-media")
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

function uniqBy(items, keyFn) {
  const seen = new Set();
  return items.filter((item) => {
    const key = keyFn(item);
    if (!key || seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function decodeInstagramJsonString(value) {
  return value
    .replace(/\\u0026/g, "&")
    .replace(/\\\//g, "/")
    .replace(/\\\\/g, "\\");
}

function decodeHtmlEntities(value = "") {
  return String(value)
    .replace(/&#x([0-9a-f]+);/gi, (_match, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_match, dec) =>
      String.fromCodePoint(parseInt(dec, 10))
    )
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function detectFileExtensionFromMime(mimeType = "") {
  if (mimeType.includes("mp4")) return "mp4";
  if (mimeType.includes("webm")) return "webm";
  if (mimeType.includes("mpeg")) return "mp3";
  if (mimeType.includes("aac")) return "aac";
  if (mimeType.includes("jpeg") || mimeType.includes("jpg")) return "jpg";
  if (mimeType.includes("png")) return "png";
  return mimeType.split("/")[1]?.split(";")[0] || "bin";
}

function getRefererForRemoteUrl(value) {
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host.includes("instagram.com") || host.includes("cdninstagram.com")) {
      return "https://www.instagram.com/";
    }

    if (
      host.includes("facebook.com") ||
      host.includes("fbcdn.net") ||
      host === "fb.watch"
    ) {
      return "https://www.facebook.com/";
    }

    if (
      host.includes("youtube.com") ||
      host.includes("googlevideo.com") ||
      host.includes("ytimg.com") ||
      host === "youtu.be"
    ) {
      return "https://www.youtube.com/";
    }

    return undefined;
  } catch {
    return undefined;
  }
}

function getUserAgentForRemoteUrl(value) {
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    if (
      host.includes("facebook.com") ||
      host.includes("fbcdn.net") ||
      host === "fb.watch"
    ) {
      return FACEBOOK_USER_AGENT;
    }
  } catch {
    return USER_AGENT;
  }

  return USER_AGENT;
}

function normalizePlatform(value) {
  return ["instagram", "facebook", "youtube"].includes(value)
    ? value
    : "instagram";
}

function normalizeMode(platform, mode) {
  const allowed = {
    instagram: ["all", "photo", "reels", "story", "profile"],
    facebook: ["all", "video", "reels", "story"],
    youtube: ["all", "video", "shorts", "audio"],
  };
  return allowed[platform].includes(mode) ? mode : "all";
}

async function fetchRemotePage(url, extraHeaders = {}) {
  const response = await axios.get(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Referer: "https://www.instagram.com/",
      ...extraHeaders,
    },
    timeout: 20000,
  });
  return response.data;
}

function isValidInstagramUrl(value) {
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    return (
      ["instagram.com", "instagr.am"].includes(host) &&
      /^\/(p|reel|tv)\//.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}

function isValidInstagramProfileUrl(value) {
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    const pathName = parsed.pathname.replace(/\/+$/, "");
    return (
      ["instagram.com", "instagr.am"].includes(host) &&
      /^\/[A-Za-z0-9._-]+$/.test(pathName) &&
      !/^\/(p|reel|tv|stories|explore|accounts|developer)$/.test(pathName)
    );
  } catch {
    return false;
  }
}

function isInstagramStoryUrl(value) {
  try {
    const parsed = new URL(value);
    return /instagram\.com\/stories\//i.test(parsed.href);
  } catch {
    return false;
  }
}

function detectInstagramModeFromUrl(value) {
  if (isValidInstagramProfileUrl(value)) return "profile";
  if (isInstagramStoryUrl(value)) return "story";
  if (isValidInstagramUrl(value)) return "media";
  return "unknown";
}

function extractUsernameFromProfileUrl(value) {
  const parsed = new URL(value);
  return parsed.pathname.replace(/^\//, "").replace(/\/+$/, "");
}

function getInstagramSourceType(value) {
  try {
    const parsed = new URL(value);
    if (/^\/reel\//.test(parsed.pathname)) return "reel";
    if (/^\/(p|tv)\//.test(parsed.pathname)) return "post";
    return "unknown";
  } catch {
    return "unknown";
  }
}

async function getOwnerAvatarFromPostUrl(postUrl) {
  try {
    const html = String(await fetchRemotePage(postUrl));
    const hdMatch = html.match(/"profile_pic_url_hd":"([^"]+)"/);
    const normalMatch = html.match(/"profile_pic_url":"([^"]+)"/);
    const rawUrl = (hdMatch && hdMatch[1]) || (normalMatch && normalMatch[1]);
    return rawUrl ? decodeInstagramJsonString(rawUrl) : null;
  } catch {
    return null;
  }
}

async function getDirectMediaForShortcode(shortcode, isReel = false) {
  const candidates = isReel
    ? [
        `https://www.instagram.com/reel/${shortcode}/`,
        `https://www.instagram.com/p/${shortcode}/`,
      ]
    : [
        `https://www.instagram.com/p/${shortcode}/`,
        `https://www.instagram.com/reel/${shortcode}/`,
      ];

  for (const candidate of candidates) {
    try {
      const data = await instagramGetUrl(candidate);
      const firstItem = data.media_details && data.media_details[0];
      if (firstItem && firstItem.url) {
        return {
          url: firstItem.url,
          thumbnail: firstItem.thumbnail || firstItem.url,
          type: firstItem.type,
        };
      }
    } catch {
      continue;
    }
  }

  return null;
}

function mapProfileEdgeToMedia(edge, fallbackIsReel = false) {
  const node = edge && edge.node;
  if (!node) return null;

  const thumbnail =
    node.thumbnail_src ||
    node.display_url ||
    (node.display_resources &&
      node.display_resources[0] &&
      node.display_resources[0].src) ||
    "";

  return {
    shortcode: node.shortcode,
    type: node.is_video ? "video" : "image",
    url: node.display_url || thumbnail,
    thumbnail,
    permalink: fallbackIsReel
      ? `https://www.instagram.com/reel/${node.shortcode}/`
      : `https://www.instagram.com/p/${node.shortcode}/`,
    isReel: fallbackIsReel || Boolean(node.product_type === "clips"),
  };
}

async function enrichProfileMediaItems(items) {
  return Promise.all(
    items.map(async (item) => {
      const direct = await getDirectMediaForShortcode(item.shortcode, item.isReel);
      return {
        ...item,
        type: direct?.type || item.type,
        url: direct?.url || item.url,
        thumbnail: direct?.thumbnail || item.thumbnail || item.url,
      };
    })
  );
}

async function fetchProfileGraphPage(userId, after, first = PROFILE_PAGE_SIZE) {
  const variables = encodeURIComponent(
    JSON.stringify({ id: String(userId), first, after })
  );
  const data = await fetchRemotePage(
    `https://www.instagram.com/graphql/query/?query_hash=${PROFILE_TIMELINE_QUERY_HASH}&variables=${variables}`,
    {
      "X-IG-App-ID": IG_APP_ID,
      "X-Requested-With": "XMLHttpRequest",
    }
  );

  const user = data && data.data && data.data.user;
  const timeline = user && user.edge_owner_to_timeline_media;
  if (!timeline) {
    throw new Error("Unable to paginate this Instagram profile.");
  }

  const items = timeline.edges
    .map((edge) => mapProfileEdgeToMedia(edge, false))
    .filter(Boolean);
  return {
    items,
    pageInfo: {
      hasNextPage: Boolean(timeline.page_info?.has_next_page),
      endCursor: timeline.page_info?.end_cursor || null,
    },
  };
}

async function collectProfileTimelinePages(userId, options = {}) {
  const {
    after = null,
    targetCount = PROFILE_LOAD_MORE_TARGET,
    maxPasses = PROFILE_MAX_PAGE_PASSES,
    excludeShortcodes = [],
  } = options;

  const seen = new Set(excludeShortcodes.filter(Boolean));
  const collected = [];
  let nextCursor = after;
  let hasNextPage = Boolean(after);
  let pass = 0;

  while (pass < maxPasses && nextCursor) {
    const page = await fetchProfileGraphPage(userId, nextCursor);
    pass += 1;
    hasNextPage = page.pageInfo.hasNextPage;
    nextCursor = page.pageInfo.endCursor || null;

    for (const item of page.items) {
      const key = item.shortcode || item.url;
      if (!key || seen.has(key)) continue;
      seen.add(key);
      collected.push(item);
    }

    if (collected.length >= targetCount || !hasNextPage) break;
  }

  return {
    items: collected,
    pageInfo: {
      hasNextPage,
      endCursor: nextCursor,
    },
  };
}

async function getInstagramProfilePreview(profileUrl) {
  const username = extractUsernameFromProfileUrl(profileUrl);
  const data = await fetchRemotePage(
    `https://i.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(
      username
    )}`,
    {
      "X-IG-App-ID": IG_APP_ID,
      Referer: `https://www.instagram.com/${username}/`,
    }
  );

  const user = data && data.data && data.data.user;
  if (!user) throw new Error("Unable to fetch this public Instagram profile.");

  const timeline = user.edge_owner_to_timeline_media || { edges: [], page_info: {} };
  const reelTimeline = user.edge_felix_video_timeline || {
    edges: [],
    page_info: {},
  };

  const timelineItems = timeline.edges
    .map((edge) => mapProfileEdgeToMedia(edge, false))
    .filter(Boolean);
  const reelItems = reelTimeline.edges
    .map((edge) => mapProfileEdgeToMedia(edge, true))
    .filter(Boolean);
  const mergedItems = uniqBy([...timelineItems, ...reelItems], (item) => item.shortcode);

  let pageInfo = {
    hasNextPage: Boolean(timeline.page_info?.has_next_page),
    endCursor: timeline.page_info?.end_cursor || null,
  };

  let prefetchedItems = [];
  if (
    user.id &&
    pageInfo.hasNextPage &&
    pageInfo.endCursor &&
    mergedItems.length < PROFILE_PREFETCH_TARGET
  ) {
    try {
      const prefetchedPage = await collectProfileTimelinePages(user.id, {
        after: pageInfo.endCursor,
        targetCount: PROFILE_PREFETCH_TARGET - mergedItems.length,
        maxPasses: 2,
        excludeShortcodes: mergedItems.map((item) => item.shortcode),
      });
      prefetchedItems = prefetchedPage.items;
      pageInfo = prefetchedPage.pageInfo;
    } catch {
      prefetchedItems = [];
    }
  }

  const enrichedMedia = (
    await enrichProfileMediaItems(
      uniqBy([...mergedItems, ...prefetchedItems], (item) => item.shortcode)
    )
  ).filter((item) => item && item.url);

  return {
    profile: {
      id: user.id,
      username: user.username,
      fullname: user.full_name || user.username,
      biography: user.biography || "",
      followers: user.edge_followed_by?.count || 0,
      following: user.edge_follow?.count || 0,
      postsCount:
        (user.edge_owner_to_timeline_media?.count || 0) +
        Math.max(0, (user.edge_felix_video_timeline?.count || 0) - reelItems.length),
      verified: Boolean(user.is_verified),
      avatar: user.profile_pic_url_hd || user.profile_pic_url || null,
      pageInfo,
    },
    media: enrichedMedia,
  };
}

async function previewInstagram(url, mode) {
  const resolvedMode = mode === "all" ? detectInstagramModeFromUrl(url) : mode;

  if (resolvedMode === "story") {
    throw new Error(
      "Instagram stories usually require authentication and are not reliably available through public scraping. Use all, post, reels, or profile mode instead."
    );
  }

  if (resolvedMode === "profile") {
    if (!isValidInstagramProfileUrl(url)) {
      throw new Error("Please enter a valid public Instagram profile link.");
    }

    const profilePreview = await getInstagramProfilePreview(url);
    if (!profilePreview.media.length) {
      throw new Error("No downloadable public profile media found.");
    }

    return {
      platform: "instagram",
      mode: "profile",
      profile: profilePreview.profile,
      media: profilePreview.media,
    };
  }

  if (!isValidInstagramUrl(url)) {
    throw new Error("Please enter a valid public Instagram post, reel, or profile link.");
  }

  const data = await instagramGetUrl(url);
  const avatar = await getOwnerAvatarFromPostUrl(url);
  const ownerUsername = data.post_info?.owner_username || "instagram";
  const ownerFullname = data.post_info?.owner_fullname || ownerUsername;
  const ownerVerified = Boolean(data.post_info?.is_verified);

  let media = (data.media_details || []).map((item, index) => ({
    index,
    type: item.type,
    url: item.url,
    thumbnail: item.thumbnail || item.url,
  }));

  if (resolvedMode === "reels") media = media.filter((item) => item.type === "video");
  if (resolvedMode === "photo") media = media.filter((item) => item.type === "image");

  if (!media.length) {
    throw new Error(`No matching ${resolvedMode} media found for this URL.`);
  }

  return {
    platform: "instagram",
    mode: resolvedMode,
    sourceType: getInstagramSourceType(url),
    owner: {
      username: ownerUsername,
      fullname: ownerFullname,
      verified: ownerVerified,
      avatar,
    },
    count: media.length,
    media,
  };
}

function isValidFacebookUrl(value) {
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    return (
      host.includes("facebook.com") ||
      host === "fb.watch" ||
      host.includes("fbcdn.net")
    );
  } catch {
    return false;
  }
}

function detectFacebookModeFromUrl(value) {
  try {
    const parsed = new URL(value);
    const path = parsed.pathname.toLowerCase();
    if (path.includes("/stories/")) return "story";
    if (path.includes("/reel/") || path.includes("/reels/")) return "reels";
    return "video";
  } catch {
    return "video";
  }
}

function getCachedFacebookMetadata(key) {
  const cached = facebookCache.get(String(key));
  if (!cached) return null;
  if (Date.now() - cached.fetchedAt > FACEBOOK_CACHE_TTL) {
    facebookCache.delete(String(key));
    return null;
  }
  return cached.info;
}

function setCachedFacebookMetadata(key, info) {
  facebookCache.set(String(key), {
    info,
    fetchedAt: Date.now(),
  });
}

async function resolveFacebookUrl(url) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    const path = parsed.pathname.toLowerCase();
    const isShortOrShare =
      host === "fb.watch" ||
      path.startsWith("/share/") ||
      path.startsWith("/watch/") ||
      path.startsWith("/reel/");

    if (!isShortOrShare) {
      return url;
    }

    const response = await axios.get(url, {
      responseType: "stream",
      headers: {
        "User-Agent": FACEBOOK_USER_AGENT,
        Referer: "https://www.facebook.com/",
      },
      maxRedirects: 5,
      timeout: 15000,
      validateStatus: (status) => status >= 200 && status < 500,
    });

    const finalUrl = response.request?.res?.responseUrl || url;
    if (response.data && typeof response.data.destroy === "function") {
      response.data.destroy();
    }
    if (finalUrl && finalUrl !== url) {
      return finalUrl;
    }

    return url;
  } catch {
    return url;
  }
}

function cleanFacebookResolvedUrl(value) {
  try {
    const parsed = new URL(value);
    parsed.search = "";
    parsed.hash = "";
    return parsed.toString();
  } catch {
    return value;
  }
}

async function fetchFacebookLandingPage(url) {
  const response = await axios.get(url, {
    headers: {
      "User-Agent": FACEBOOK_USER_AGENT,
      Referer: "https://www.facebook.com/",
    },
    maxRedirects: 5,
    timeout: 20000,
    validateStatus: (status) => status >= 200 && status < 500,
  });

  return {
    resolvedUrl: response.request?.res?.responseUrl || url,
    html: String(response.data || ""),
    status: response.status,
  };
}

function hasFacebookPreviewMeta(html = "") {
  const title = parseMetaTagContent(html, "og:title");
  const image = parseMetaTagContent(html, "og:image");
  return Boolean((title && title.toLowerCase() !== "error") || image);
}

async function resolveFacebookUrlWithRedirectProbe(url) {
  try {
    const response = await axios.get(url, {
      responseType: "stream",
      headers: {
        "User-Agent": FACEBOOK_USER_AGENT,
        Referer: "https://www.facebook.com/",
      },
      maxRedirects: 5,
      timeout: 20000,
      validateStatus: (status) => status >= 200 && status < 500,
    });
    const finalUrl = response.request?.res?.responseUrl || url;
    if (response.data && typeof response.data.destroy === "function") {
      response.data.destroy();
    }
    return finalUrl;
  } catch {
    return url;
  }
}

async function getFacebookMetadata(url) {
  return youtubeDl(url, {
    dumpSingleJson: true,
    noWarnings: true,
    skipDownload: true,
    noCheckCertificates: true,
    noPlaylist: true,
  });
}

function getBestFacebookThumbnail(info) {
  const thumbnails = Array.isArray(info?.thumbnails) ? info.thumbnails : [];
  const bestThumb = thumbnails
    .filter((item) => item && item.url)
    .sort((a, b) => Number(b.preference || b.height || 0) - Number(a.preference || a.height || 0))[0];

  return (
    bestThumb?.url ||
    info?.thumbnail ||
    info?.url ||
    ""
  );
}

function normalizeFacebookFormat(format) {
  if (!format?.url) return null;

  const hasVideo = format.vcodec && format.vcodec !== "none";
  const hasAudio = format.acodec && format.acodec !== "none";
  const height = Number(format.height || 0);
  const rawLabel =
    format.format_note || format.quality || format.resolution || format.format_id || "";
  const label = height
    ? `${height}p`
    : /hd/i.test(rawLabel)
      ? "HD"
      : /sd/i.test(rawLabel)
        ? "SD"
        : hasVideo
          ? "Video"
          : "Download";
  const sizeBytes = Number(format.filesize || format.filesize_approx || 0);

  return {
    formatId: String(format.format_id || format.itag || label),
    label,
    quality: label,
    url: format.url,
    hasVideo: Boolean(hasVideo),
    hasAudio: Boolean(hasAudio),
    container: String(format.ext || "mp4").toUpperCase(),
    fps: Number(format.fps || 0) || null,
    approxMb: sizeBytes > 0 ? sizeBytes / (1024 * 1024) : null,
  };
}

function pickFacebookFormats(info) {
  const rawFormats = Array.isArray(info?.formats) ? info.formats : [];
  const normalized = rawFormats
    .map(normalizeFacebookFormat)
    .filter((item) => item && item.hasVideo);

  const sorted = normalized.sort((a, b) => {
    const aHeight = parseInt(a.quality, 10) || (/hd/i.test(a.label) ? 720 : 0);
    const bHeight = parseInt(b.quality, 10) || (/hd/i.test(b.label) ? 720 : 0);
    if (b.hasAudio !== a.hasAudio) return Number(b.hasAudio) - Number(a.hasAudio);
    return bHeight - aHeight;
  });

  return uniqBy(sorted, (item) => `${item.label}-${item.hasAudio ? "av" : "v"}-${item.container}`);
}

function parseMetaTagContent(html, property) {
  const escaped = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`<meta[^>]+property=["']${escaped}["'][^>]+content=["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+property=["']${escaped}["']`, "i"),
    new RegExp(`<meta[^>]+name=["']${escaped}["'][^>]+content=["']([^"']+)["']`, "i"),
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return decodeHtmlEntities(match[1]);
  }

  return "";
}

function parseAllMetaTagContent(html, property) {
  const escaped = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`<meta[^>]+property=["']${escaped}["'][^>]+content=["']([^"']+)["']`, "gi"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+property=["']${escaped}["']`, "gi"),
  ];
  const values = [];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(html))) {
      if (match[1]) values.push(decodeHtmlEntities(match[1]));
    }
  }

  return uniqBy(values.filter(Boolean), (value) => value);
}

async function extractFacebookHtmlPreview(url) {
  const html = String(
    await fetchRemotePage(url, {
      Referer: "https://www.facebook.com/",
    })
  );
  return extractFacebookHtmlPreviewFromHtml(html);
}

function extractFacebookHtmlPreviewFromHtml(html) {
  const title =
    parseMetaTagContent(html, "og:title") ||
    parseMetaTagContent(html, "twitter:title") ||
    "Facebook post";
  const description =
    parseMetaTagContent(html, "og:description") ||
    parseMetaTagContent(html, "description");
  const type = parseMetaTagContent(html, "og:type");
  const imageUrls = parseAllMetaTagContent(html, "og:image");
  const videoUrl =
    parseMetaTagContent(html, "og:video:secure_url") ||
    parseMetaTagContent(html, "og:video");

  const media = [];

  if (videoUrl) {
    media.push({
      type: "video",
      url: videoUrl,
      thumbnail: imageUrls[0] || videoUrl,
      title,
      qualities: [
        {
          label: "Download",
          quality: "Download",
          url: videoUrl,
        },
      ],
    });
  }

  for (const imageUrl of imageUrls) {
    media.push({
      type: "image",
      url: imageUrl,
      thumbnail: imageUrl,
      title,
    });
  }

  return {
    title,
    description,
    type,
    media: uniqBy(media, (item) => item.url),
  };
}

async function previewFacebook(url, mode) {
  if (!isValidFacebookUrl(url)) {
    throw new Error("Please enter a valid public Facebook video, reel, or watch link.");
  }

  const resolvedMode = mode === "all" ? detectFacebookModeFromUrl(url) : mode;
  if (resolvedMode === "story") {
    throw new Error(
      "Facebook stories are not reliably available for public downloading without authentication. Use all, video, or reels mode instead."
    );
  }

  let landingPage = null;
  try {
    landingPage = await fetchFacebookLandingPage(url);
  } catch {
    landingPage = null;
  }

  if (!landingPage || landingPage.status >= 400 || !hasFacebookPreviewMeta(landingPage.html)) {
    const probedUrl = cleanFacebookResolvedUrl(await resolveFacebookUrlWithRedirectProbe(url));
    if (probedUrl && probedUrl !== url) {
      try {
        landingPage = await fetchFacebookLandingPage(probedUrl);
      } catch {
        landingPage = landingPage || null;
      }
    }
  }

  const resolvedUrl = cleanFacebookResolvedUrl(
    landingPage?.resolvedUrl || (await resolveFacebookUrlWithRedirectProbe(url))
  );

  try {
    let info = getCachedFacebookMetadata(resolvedUrl);
    if (!info) {
      info = await getFacebookMetadata(resolvedUrl);
      setCachedFacebookMetadata(resolvedUrl, info);
    }

    const qualities = pickFacebookFormats(info);
    const bestThumbnail = getBestFacebookThumbnail(info);
    const title = decodeHtmlEntities(
      info.title || info.description || info.fulltitle || "Facebook post"
    );
    const uploader = decodeHtmlEntities(
      info.uploader || info.channel || info.creator || "facebook"
    );
    const sourceType =
      resolvedMode === "reels" || /\/reel\//i.test(info.webpage_url || resolvedUrl)
        ? "reel"
        : qualities.length
          ? "video"
          : "post";

    if (qualities.length) {
      return {
        platform: "facebook",
        mode: resolvedMode,
        sourceType,
        owner: {
          username: uploader || "facebook",
          fullname: title,
          verified: false,
          avatar: FACEBOOK_AVATAR,
        },
        count: 1,
        media: [
          {
            type: "video",
            url: qualities[0].url,
            thumbnail: bestThumbnail || qualities[0].url,
            title,
            qualities,
          },
        ],
      };
    }

    if (bestThumbnail) {
      return {
        platform: "facebook",
        mode: resolvedMode,
        sourceType,
        owner: {
          username: uploader || "facebook",
          fullname: title,
          verified: false,
          avatar: FACEBOOK_AVATAR,
        },
        count: 1,
        media: [
          {
            type: "image",
            url: bestThumbnail,
            thumbnail: bestThumbnail,
            title,
          },
        ],
      };
    }
  } catch {
    // Fall through to the legacy downloader as a second extractor.
  }

  try {
    const fallbackInfo = await getFBInfo(resolvedUrl);
    const fallbackQualities = [
      fallbackInfo.hd ? { label: "HD", quality: "HD", url: fallbackInfo.hd } : null,
      fallbackInfo.sd ? { label: "SD", quality: "SD", url: fallbackInfo.sd } : null,
    ].filter(Boolean);

    if (fallbackQualities.length) {
      const fallbackTitle = decodeHtmlEntities(fallbackInfo.title || "Facebook video");

      return {
        platform: "facebook",
        mode: resolvedMode,
        sourceType: resolvedMode === "reels" ? "reel" : "video",
        owner: {
          username: "facebook",
          fullname: fallbackTitle,
          verified: false,
          avatar: FACEBOOK_AVATAR,
        },
        count: 1,
        media: [
          {
            type: "video",
            url: fallbackQualities[0].url,
            thumbnail: fallbackInfo.thumbnail || fallbackQualities[0].url,
            title: fallbackTitle,
            qualities: fallbackQualities,
          },
        ],
      };
    }
  } catch {
    // Keep falling back to HTML meta scraping below.
  }

  let htmlPreview =
    landingPage?.html
      ? extractFacebookHtmlPreviewFromHtml(landingPage.html)
      : { media: [] };

  if (!htmlPreview.media.length && !/\/share\//i.test(url)) {
    htmlPreview = await extractFacebookHtmlPreview(resolvedUrl);
  }

  if (htmlPreview.media.length) {
    const sourceType =
      resolvedMode === "reels"
        ? "reel"
        : htmlPreview.media[0].type === "video"
          ? "video"
          : "post";

    return {
      platform: "facebook",
      mode: resolvedMode,
      sourceType,
      owner: {
        username: "facebook",
        fullname: htmlPreview.title,
        verified: false,
        avatar: FACEBOOK_AVATAR,
      },
      count: htmlPreview.media.length,
      media: htmlPreview.media,
    };
  }

  if (landingPage?.status && landingPage.status < 400) {
    throw new Error(
      "This Facebook share page is opening, but Facebook is not exposing downloadable media publicly for it. Try the direct post URL, or use a public Facebook watch/reel/video link."
    );
  }

  throw new Error(
    "Unable to fetch this Facebook preview right now. Try a public watch, reel, video, or share link."
  );
}

function isValidYouTubeUrl(value) {
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    return (
      ["youtube.com", "m.youtube.com", "youtu.be"].includes(host) ||
      host.endsWith("youtube.com")
    );
  } catch {
    return false;
  }
}

function extractYouTubeVideoId(value) {
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      return parsed.pathname.replace(/^\//, "").split("/")[0] || null;
    }
    if (parsed.searchParams.get("v")) {
      return parsed.searchParams.get("v");
    }
    const shortMatch = parsed.pathname.match(/^\/shorts\/([^/?#]+)/i);
    if (shortMatch) return shortMatch[1];
    const liveMatch = parsed.pathname.match(/^\/live\/([^/?#]+)/i);
    if (liveMatch) return liveMatch[1];
    return null;
  } catch {
    return null;
  }
}

function buildCanonicalYouTubeUrl(videoId) {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

function getCachedYouTubeMetadata(videoId) {
  const cached = youtubeCache.get(String(videoId));
  if (!cached) return null;
  if (Date.now() - cached.fetchedAt > YOUTUBE_CACHE_TTL) {
    youtubeCache.delete(String(videoId));
    return null;
  }
  return cached.info;
}

function setCachedYouTubeMetadata(videoId, info) {
  youtubeCache.set(String(videoId), {
    info,
    fetchedAt: Date.now(),
  });
}

async function getYouTubeMetadata(url) {
  return youtubeDl(url, {
    dumpSingleJson: true,
    noWarnings: true,
    skipDownload: true,
    noCheckCertificates: true,
    noPlaylist: true,
    preferFreeFormats: true,
    youtubeSkipDashManifest: false,
  });
}

function detectYouTubeModeFromUrl(value) {
  try {
    const parsed = new URL(value);
    if (/\/shorts\//i.test(parsed.pathname)) return "shorts";
    return "video";
  } catch {
    return "video";
  }
}

function normalizeYouTubeFormat(format) {
  const mimeType = format.mimeType || format.mime_type || "";
  const quality =
    format.format_note ||
    format.qualityLabel ||
    format.quality_label ||
    format.resolution ||
    (format.acodec !== "none" && format.vcodec === "none" ? "Audio" : "Best");
  const container = mimeType.split("/")[1]?.split(";")[0] || "mp4";
  const contentLength = Number(format.contentLength || format.content_length || 0);
  const fallbackLength = Number(format.filesize || format.filesize_approx || 0);
  const approxMb = contentLength
    ? Number((contentLength / (1024 * 1024)).toFixed(1))
    : fallbackLength
      ? Number((fallbackLength / (1024 * 1024)).toFixed(1))
    : null;
  return {
    itag: Number(format.itag),
    formatId: String(format.format_id || format.itag || ""),
    quality,
    label:
      (format.acodec !== "none") && (format.vcodec !== "none")
        ? `${quality} ${container.toUpperCase()}`
        : `${quality} ${format.acodec !== "none" ? "Audio" : container.toUpperCase()}`,
    mimeType,
    container,
    hasAudio: format.acodec !== "none",
    hasVideo: format.vcodec !== "none",
    bitrate: Number(format.bitrate || 0),
    fps: Number(format.fps || 0),
    contentLength,
    approxMb,
    url: format.url || "",
  };
}

function pickYouTubeFormats(info, mode) {
  const formats = info.formats || [];
  const videoFormats = formats
    .filter((format) => format.vcodec !== "none")
    .filter((format) => /mp4|webm/i.test(String(format.ext || format.mimeType || format.mime_type || "")))
    .filter((format) => format.format_note || format.qualityLabel || format.quality_label || format.resolution)
    .map(normalizeYouTubeFormat)
    .sort((a, b) => {
      const heightA = parseInt(a.quality, 10) || 0;
      const heightB = parseInt(b.quality, 10) || 0;
      return heightA - heightB || a.bitrate - b.bitrate;
    });

  const audioOnly = formats
    .filter((format) => format.acodec !== "none" && format.vcodec === "none")
    .map(normalizeYouTubeFormat)
    .sort((a, b) => b.bitrate - a.bitrate);

  const uniqueVideo = uniqBy(
    videoFormats.sort((a, b) => {
      const heightA = parseInt(a.quality, 10) || 0;
      const heightB = parseInt(b.quality, 10) || 0;
      return heightA - heightB || Number(b.hasAudio) - Number(a.hasAudio);
    }),
    (format) => `${format.quality}-${format.hasAudio ? "av" : "v"}`
  );
  const uniqueAudio = uniqBy(audioOnly, (format) => format.itag);

  if (mode === "audio") {
    return uniqueAudio.slice(0, 4);
  }

  return [...uniqueVideo, ...(mode === "all" ? uniqueAudio.slice(0, 1) : [])];
}

async function previewYouTube(url, mode) {
  if (!isValidYouTubeUrl(url)) {
    throw new Error("Please enter a valid YouTube video, shorts, or share link.");
  }

  const videoId = extractYouTubeVideoId(url);
  if (!videoId) {
    throw new Error("Unable to detect a YouTube video ID from this link.");
  }

  const canonicalUrl = buildCanonicalYouTubeUrl(videoId);
  const resolvedMode = mode === "all" ? detectYouTubeModeFromUrl(url) : mode;
  let info = getCachedYouTubeMetadata(videoId);
  if (!info) {
    info = await getYouTubeMetadata(canonicalUrl);
    setCachedYouTubeMetadata(videoId, info);
  }
  const formats = pickYouTubeFormats(info, mode);

  if (!formats.length) {
    throw new Error("No downloadable YouTube qualities were found for this video right now.");
  }

  const thumbnails = info.thumbnails || [];
  const bestThumbnail =
    thumbnails[thumbnails.length - 1]?.url ||
    `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

  return {
    platform: "youtube",
    mode: resolvedMode,
    video: {
      id: videoId,
      title: info.title || "YouTube video",
      channel: info.channel || info.uploader || "YouTube",
      duration: Number(info.duration || 0),
      thumbnail: bestThumbnail,
      viewCount: Number(info.view_count || 0),
      isShort:
        resolvedMode === "shorts" || detectYouTubeModeFromUrl(url) === "shorts",
      qualities: formats,
      avatar: YOUTUBE_AVATAR,
    },
  };
}

app.get("/", (_req, res) => {
  res.render("index", {
    title: "Snipinsta | Instagram, Facebook & YouTube Downloader",
  });
});

app.get("/about", (_req, res) => {
  res.render("page", staticPages.about);
});

app.get("/privacy-policy", (_req, res) => {
  res.render("page", staticPages.privacy);
});

app.get("/terms-of-service", (_req, res) => {
  res.render("page", staticPages.terms);
});

app.get("/contact", (_req, res) => {
  res.render("page", staticPages.contact);
});

app.post("/api/preview", async (req, res) => {
  const { url } = req.body;
  const platform = normalizePlatform(req.body.platform || "instagram");
  const mode = normalizeMode(platform, req.body.mode || "all");

  if (!url) {
    return res.status(400).json({ error: "Please paste a supported social media URL." });
  }

  try {
    let payload;
    if (platform === "instagram") {
      payload = await previewInstagram(url, mode);
    } else if (platform === "facebook") {
      payload = await previewFacebook(url, mode);
    } else {
      payload = await previewYouTube(url, mode);
    }
    return res.json(payload);
  } catch (error) {
    console.error("Preview error:", {
      platform,
      mode,
      url,
      message: error.message,
      stack: error.stack,
    });
    return res.status(500).json({
      error: error.message || "Unable to fetch preview right now.",
    });
  }
});

app.post("/api/profile-more", async (req, res) => {
  const { userId, endCursor } = req.body;

  if (!userId || !endCursor) {
    return res.status(400).json({ error: "Missing profile pagination data." });
  }

  try {
    const page = await collectProfileTimelinePages(userId, {
      after: endCursor,
      targetCount: PROFILE_LOAD_MORE_TARGET,
      maxPasses: PROFILE_MAX_PAGE_PASSES,
    });
    const media = (await enrichProfileMediaItems(page.items)).filter(
      (item) => item && item.url
    );
    return res.json({ media, pageInfo: page.pageInfo });
  } catch (error) {
    return res.status(500).json({
      error: "Unable to load more profile media right now.",
      details: error.message,
    });
  }
});

app.get("/api/media", async (req, res) => {
  const mediaUrl = req.query.url;
  if (!mediaUrl || !isValidHttpUrl(mediaUrl)) {
    return res.status(400).send("Invalid media URL.");
  }

  try {
    const response = await axios.get(mediaUrl, {
      responseType: "stream",
      headers: {
        "User-Agent": getUserAgentForRemoteUrl(mediaUrl),
        ...(getRefererForRemoteUrl(mediaUrl)
          ? { Referer: getRefererForRemoteUrl(mediaUrl) }
          : {}),
      },
      timeout: 20000,
    });

    res.setHeader(
      "Content-Type",
      response.headers["content-type"] || "application/octet-stream"
    );
    res.setHeader("Cache-Control", "public, max-age=300");
    response.data.pipe(res);
  } catch {
    return res.status(500).send("Unable to load preview media.");
  }
});

app.get("/download", async (req, res) => {
  const mediaUrl = req.query.media;
  const owner = req.query.owner || "snipinsta";
  const idx = Number(req.query.i || 1);

  if (!mediaUrl) {
    return res.status(400).send("Missing media URL.");
  }

  try {
    if (!isValidHttpUrl(mediaUrl)) {
      return res.status(400).send("Invalid media URL.");
    }

    const response = await axios.get(mediaUrl, {
      responseType: "stream",
      headers: {
        "User-Agent": getUserAgentForRemoteUrl(mediaUrl),
        ...(getRefererForRemoteUrl(mediaUrl)
          ? { Referer: getRefererForRemoteUrl(mediaUrl) }
          : {}),
      },
      timeout: 20000,
    });

    const contentType =
      response.headers["content-type"] || "application/octet-stream";
    const ext = detectFileExtensionFromMime(contentType);
    const filename = `${sanitizeFileBase(owner)}-${idx}.${ext}`;

    res.setHeader("Content-Type", contentType);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`
    );

    response.data.pipe(res);
  } catch {
    return res.status(500).send("Download failed. Please try again.");
  }
});

app.get("/download/youtube", async (req, res) => {
  const videoId = req.query.id;
  const formatId = String(req.query.formatId || req.query.itag || "");
  const title = req.query.title || "youtube-video";

  if (!videoId || !formatId) {
    return res.status(400).send("Missing YouTube download information.");
  }

  try {
    let info = getCachedYouTubeMetadata(videoId);
    if (!info) {
      info = await getYouTubeMetadata(buildCanonicalYouTubeUrl(String(videoId)));
      setCachedYouTubeMetadata(videoId, info);
    }
    const selectedFormat = (info.formats || []).find(
      (format) => String(format.format_id || format.itag || "") === formatId
    );

    if (!selectedFormat) {
      throw new Error("Selected YouTube quality is no longer available.");
    }

    const formatUrl = selectedFormat.url;
    if (!formatUrl) {
      throw new Error("Unable to resolve the selected YouTube quality URL.");
    }

    const contentType =
      selectedFormat.ext === "mp4"
        ? "video/mp4"
        : selectedFormat.ext === "webm"
          ? "video/webm"
          : selectedFormat.ext === "m4a"
            ? "audio/mp4"
            : "application/octet-stream";
    const ext = detectFileExtensionFromMime(contentType || selectedFormat.ext || "");
    const filename = `${sanitizeFileBase(String(title))}-${formatId}.${ext}`;

    const response = await axios.get(formatUrl, {
      responseType: "stream",
      headers: {
        "User-Agent": USER_AGENT,
        Referer: "https://www.youtube.com/",
      },
      timeout: 30000,
    });

    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    response.data.pipe(res);
  } catch (error) {
    return res.status(500).send(error.message || "YouTube download failed.");
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
