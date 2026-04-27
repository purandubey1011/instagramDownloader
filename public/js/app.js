const form = document.getElementById("previewForm");
const statusEl = document.getElementById("status");
const grid = document.getElementById("previewGrid");
const submitBtn = document.getElementById("submitBtn");
const urlInput = document.getElementById("url");
const heroBadge = document.getElementById("heroBadge");
const heroTitle = document.getElementById("heroTitle");
const heroSubtext = document.getElementById("heroSubtext");
const urlLabel = document.getElementById("urlLabel");
const modeNote = document.getElementById("modeNote");
const bodyEl = document.body;
const navDropdowns = Array.from(document.querySelectorAll(".navDropdown"));
const dropdownLinks = Array.from(
  document.querySelectorAll(".navDropdownMenu [data-platform][data-mode]")
);
const dropdownButtons = Array.from(
  document.querySelectorAll(".navDropdownButton[data-dropdown-label]")
);

const platformConfig = {
  instagram: {
    modes: {
      all: {
        navLabel: "Instagram All Downloader",
        badge: "Instagram All Downloader",
        title: "Paste any public Instagram link and download automatically.",
        subtext:
          "All mode auto-detects whether the URL is a post, reel, or public profile and opens the matching Instagram-style preview UI.",
        label: "Instagram Link",
        placeholder: "https://www.instagram.com/...",
        note: "Supports public Instagram posts, reels, and public profile links in one mode.",
        submitText: "Get Preview",
      },
      photo: {
        navLabel: "Instagram Post Downloader",
        badge: "Instagram Post Downloader",
        title: "Preview and download Instagram posts in high quality.",
        subtext:
          "Paste a public Instagram post link to preview the content and download images or mixed post media.",
        label: "Instagram Post Link",
        placeholder: "https://www.instagram.com/p/...",
        note: "Best for public Instagram post links.",
        submitText: "Get Preview",
      },
      reels: {
        navLabel: "Instagram Reels Downloader",
        badge: "Instagram Reels Downloader",
        title: "Paste a reel link, preview instantly, and download.",
        subtext:
          "Use a public Instagram reel URL. Reels open in the iPhone-style preview with the reel video treatment.",
        label: "Instagram Reel Link",
        placeholder: "https://www.instagram.com/reel/...",
        note: "Best for public Instagram reel links.",
        submitText: "Get Preview",
      },
      story: {
        navLabel: "Instagram Story Downloader",
        badge: "Instagram Story Downloader",
        title: "Story mode is limited by Instagram access rules.",
        subtext:
          "Instagram stories usually require authentication and are not reliably available through public scraping.",
        label: "Instagram Story Link",
        placeholder: "https://www.instagram.com/stories/...",
        note: "Visible here for navigation, but public story downloading is usually blocked.",
        submitText: "Check Link",
      },
      profile: {
        navLabel: "Instagram Profile Downloader",
        badge: "Instagram Profile Downloader",
        title: "Paste a public Instagram profile link to preview posts and reels.",
        subtext:
          "Profile mode builds an Instagram-style profile preview with tabs, media cards, and load-more support.",
        label: "Instagram Profile Link",
        placeholder: "https://www.instagram.com/username/",
        note: "Use a public profile URL like instagram.com/username/.",
        submitText: "Get Preview",
      },
    },
  },
  facebook: {
    modes: {
      all: {
        navLabel: "Facebook All Downloader",
        badge: "Facebook All Downloader",
        title: "Paste a public Facebook post, watch, reel, or share link and download instantly.",
        subtext:
          "All mode auto-detects Facebook video, reel, and supported post links and opens a Facebook-themed preview card automatically.",
        label: "Facebook Link",
        placeholder: "https://www.facebook.com/share/p/...",
        note: "Supports public Facebook watch, reel, video, and supported share links.",
        submitText: "Get Preview",
      },
      video: {
        navLabel: "Facebook Video Downloader",
        badge: "Facebook Video Downloader",
        title: "Download Facebook videos with available HD or SD options.",
        subtext:
          "Paste a public Facebook video or share link to preview it and choose the best quality available.",
        label: "Facebook Video Link",
        placeholder: "https://www.facebook.com/watch?v=...",
        note: "Works best with public Facebook watch, video, and share links.",
        submitText: "Get Preview",
      },
      reels: {
        navLabel: "Facebook Reels Downloader",
        badge: "Facebook Reels Downloader",
        title: "Preview Facebook reels in a Facebook-style player card.",
        subtext:
          "Paste a public Facebook reel link and download the available quality directly from the preview card.",
        label: "Facebook Reel Link",
        placeholder: "https://www.facebook.com/reel/...",
        note: "Best for public Facebook reels.",
        submitText: "Get Preview",
      },
      story: {
        navLabel: "Facebook Story Downloader",
        badge: "Facebook Story Downloader",
        title: "Story mode is limited by Facebook access rules.",
        subtext:
          "Facebook stories are usually not publicly downloadable without authentication.",
        label: "Facebook Story Link",
        placeholder: "https://www.facebook.com/stories/...",
        note: "Story mode is shown for navigation, but public story downloads are not reliable.",
        submitText: "Check Link",
      },
    },
  },
  youtube: {
    modes: {
      all: {
        navLabel: "YouTube All Downloader",
        badge: "YouTube Quality Downloader",
        title: "Paste any YouTube link and choose a quality before downloading.",
        subtext:
          "Snipinsta fetches available YouTube download qualities, including audio options when available, and presents them in a YouTube-styled preview card.",
        label: "YouTube Link",
        placeholder: "https://www.youtube.com/watch?v=...",
        note: "Supports regular videos, shorts, and audio-capable links.",
        submitText: "Get Qualities",
      },
      video: {
        navLabel: "YouTube Video Downloader",
        badge: "YouTube Video Downloader",
        title: "Preview YouTube videos and download by quality.",
        subtext:
          "Paste a regular YouTube video link to choose a downloadable MP4 quality from the preview card.",
        label: "YouTube Video Link",
        placeholder: "https://www.youtube.com/watch?v=...",
        note: "Best for standard YouTube watch links.",
        submitText: "Get Qualities",
      },
      shorts: {
        navLabel: "YouTube Shorts Downloader",
        badge: "YouTube Shorts Downloader",
        title: "Download YouTube shorts with quality-based options.",
        subtext:
          "Paste a YouTube shorts link and pick from the available downloadable qualities.",
        label: "YouTube Shorts Link",
        placeholder: "https://www.youtube.com/shorts/...",
        note: "Best for public YouTube shorts links.",
        submitText: "Get Qualities",
      },
      audio: {
        navLabel: "YouTube Audio Downloader",
        badge: "YouTube Audio Downloader",
        title: "Extract audio-capable YouTube download options quickly.",
        subtext:
          "Paste a YouTube link and Snipinsta will show audio-ready streams when available.",
        label: "YouTube Link",
        placeholder: "https://www.youtube.com/watch?v=...",
        note: "Shows audio-first options when the video exposes downloadable audio streams.",
        submitText: "Get Qualities",
      },
    },
  },
};

let debounceTimer = null;
let activeRequest = null;
let lastRequestedUrl = "";
let currentPlatform = "instagram";
let currentMode = "all";
let profileState = null;

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.style.color = isError ? "#b32b10" : "";
}

function escapeAttr(value) {
  return String(value ?? "").replace(/"/g, "&quot;");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatCount(value) {
  const number = Number(value || 0);
  if (number >= 1000000) {
    return `${(number / 1000000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (number >= 1000) {
    return `${(number / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return String(number);
}

function formatDuration(value) {
  const total = Number(value || 0);
  if (!total) return "0:00";
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function formatFileSizeMb(value) {
  const number = Number(value || 0);
  return number > 0 ? `${number.toFixed(1)} MB` : "Size unavailable";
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

function getModeConfig(platform, mode) {
  const platformEntry = platformConfig[platform] || platformConfig.instagram;
  return platformEntry.modes[mode] || platformEntry.modes.all;
}

function looksLikeInstagramMediaLink(value) {
  return /instagram\.com\/(p|reel|tv)\//i.test(value);
}

function looksLikeInstagramProfileLink(value) {
  return (
    /^https?:\/\/(www\.)?(instagram\.com|instagr\.am)\/[A-Za-z0-9._]+\/?(\?.*)?$/i.test(value) &&
    !/instagram\.com\/(p|reel|tv|stories|explore|accounts|developer)\//i.test(value)
  );
}

function looksLikeFacebookLink(value) {
  return /(?:facebook\.com|fb\.watch)\//i.test(value);
}

function looksLikeYouTubeLink(value) {
  return /(?:youtube\.com|youtu\.be)\//i.test(value);
}

function looksLikeCurrentModeLink(value) {
  if (currentPlatform === "instagram") {
    if (currentMode === "profile") return looksLikeInstagramProfileLink(value);
    if (currentMode === "story") return /instagram\.com\/stories\//i.test(value);
    if (currentMode === "all") {
      return (
        looksLikeInstagramMediaLink(value) ||
        looksLikeInstagramProfileLink(value) ||
        /instagram\.com\/stories\//i.test(value)
      );
    }
    return looksLikeInstagramMediaLink(value);
  }

  if (currentPlatform === "facebook") {
    return looksLikeFacebookLink(value);
  }

  return looksLikeYouTubeLink(value);
}

function detectPlatformFromUrl(value) {
  if (looksLikeInstagramMediaLink(value) || looksLikeInstagramProfileLink(value) || /instagram\.com\/stories\//i.test(value)) {
    return "instagram";
  }
  if (looksLikeFacebookLink(value)) {
    return "facebook";
  }
  if (looksLikeYouTubeLink(value)) {
    return "youtube";
  }
  return null;
}

function detectModeForPlatform(platform, value) {
  if (platform === "instagram") {
    if (looksLikeInstagramProfileLink(value)) return "profile";
    if (/instagram\.com\/stories\//i.test(value)) return "story";
    if (/instagram\.com\/reel\//i.test(value)) return "reels";
    return "all";
  }

  if (platform === "facebook") {
    if (/facebook\.com\/stories\//i.test(value)) return "story";
    if (/facebook\.com\/reel\//i.test(value)) return "reels";
    return "all";
  }

  if (platform === "youtube") {
    if (/youtube\.com\/shorts\//i.test(value)) return "shorts";
    return "all";
  }

  return "all";
}

function autoSwitchPlatformForUrl(value) {
  const nextPlatform = detectPlatformFromUrl(value);
  if (!nextPlatform) return;

  const nextMode = detectModeForPlatform(nextPlatform, value);
  if (nextPlatform !== currentPlatform || nextMode !== currentMode) {
    setPlatformMode(nextPlatform, nextMode, true);
  }
}

function updateActiveLinks() {
  dropdownLinks.forEach((link) => {
    const isActive =
      link.dataset.platform === currentPlatform && link.dataset.mode === currentMode;
    link.classList.toggle("isActive", isActive);
  });
}

function updateDropdownButtonLabels() {
  dropdownButtons.forEach((button) => {
    const platform = button.dataset.dropdownLabel;
    if (!platformConfig[platform]) return;
    const mode = platform === currentPlatform ? currentMode : "all";
    button.firstChild.textContent = `${getModeConfig(platform, mode).navLabel} `;
  });
}

function setPlatformMode(platform, mode, updateUrl = true) {
  currentPlatform = platformConfig[platform] ? platform : "instagram";
  currentMode = platformConfig[currentPlatform].modes[mode] ? mode : "all";

  const config = getModeConfig(currentPlatform, currentMode);
  heroBadge.textContent = config.badge;
  heroTitle.textContent = config.title;
  heroSubtext.textContent = config.subtext;
  urlLabel.textContent = config.label;
  urlInput.placeholder = config.placeholder;
  modeNote.textContent = config.note;
  submitBtn.textContent = config.submitText;
  bodyEl.dataset.platform = currentPlatform;

  updateActiveLinks();
  updateDropdownButtonLabels();

  if (updateUrl) {
    const next = new URL(window.location.href);
    next.searchParams.set("platform", currentPlatform);
    next.searchParams.set("mode", currentMode);
    window.history.replaceState({}, "", next);
  }

  profileState = null;
  lastRequestedUrl = "";
  setStatus("");
  grid.innerHTML = "";
}

function createDownloadAnchor(href, label = "Download", extraClass = "") {
  const classes = ["download", "js-download", extraClass].filter(Boolean).join(" ");
  return `<a class="${classes}" href="${href}"><span class="downloadLabel">${label}</span><span class="downloadSpinner" aria-hidden="true"></span></a>`;
}

function renderInstagramMedia(owner, media, sourceType) {
  profileState = null;
  const isReel = sourceType === "reel" || currentMode === "reels";
  const username = owner?.username || "instagram";
  const fullname = owner?.fullname || username;
  const verified = Boolean(owner?.verified);
  const avatarUrl = owner?.avatar || "";
  const avatarInitial = escapeHtml(username.charAt(0).toUpperCase() || "I");

  grid.innerHTML = media
    .map((item, i) => {
      const verifiedBadge = verified ? `<span class="verified">Verified</span>` : "";
      const mediaClass = item.type === "video" ? "media media-video" : "media media-image";
      const mediaSrc = `/api/media?url=${encodeURIComponent(item.url)}`;
      const posterSrc = item.thumbnail
        ? `/api/media?url=${encodeURIComponent(item.thumbnail)}`
        : "";
      const preview =
        item.type === "video"
          ? isReel
            ? `<video class="reelVideo" autoplay loop muted playsinline preload="metadata" poster="${escapeAttr(posterSrc)}" src="${escapeAttr(mediaSrc)}"></video>`
            : `<video controls preload="metadata" playsinline poster="${escapeAttr(posterSrc)}" src="${escapeAttr(mediaSrc)}"></video>`
          : `<img src="${escapeAttr(mediaSrc)}" alt="Instagram media ${i + 1}" loading="lazy" />`;
      const reelAudioButton =
        isReel && item.type === "video"
          ? `<button class="audioToggle" type="button" aria-label="Enable audio">Unmute</button>`
          : "";

      const dlHref = `/download?media=${encodeURIComponent(item.url)}&owner=${encodeURIComponent(username)}&i=${i + 1}`;
      const avatarMarkup = avatarUrl
        ? `<img src="${escapeAttr(avatarUrl)}" alt="${escapeAttr(username)} profile photo" loading="lazy" referrerpolicy="no-referrer" />`
        : avatarInitial;

      return `
        <article class="phoneCard">
          <div class="iphone">
            <div class="notch"></div>
            <div class="screen">
              <header class="cardHeader">
                <div class="avatar">${avatarMarkup}</div>
                <div class="ownerInfo">
                  <p class="ownerName">@${escapeHtml(username)} ${verifiedBadge}</p>
                  <p class="ownerMeta">${escapeHtml(fullname)}</p>
                </div>
              </header>
              <div class="${mediaClass}">
                ${preview}
                ${reelAudioButton}
              </div>
              <div class="meta">
                <p class="type">${item.type.toUpperCase()} • Slide ${i + 1}</p>
                <div class="actions">
                  <div class="leftActions">
                    <span class="iconBtn" aria-hidden="true">♡</span>
                    <span class="iconBtn" aria-hidden="true">💬</span>
                    <span class="iconBtn" aria-hidden="true">➤</span>
                  </div>
                  ${createDownloadAnchor(dlHref)}
                </div>
              </div>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderFacebookMedia(owner, media, sourceType) {
  profileState = null;
  grid.innerHTML = media
    .map((item, index) => {
      const poster = item.thumbnail
        ? `/api/media?url=${encodeURIComponent(item.thumbnail)}`
        : "";
      const mediaSrc = `/api/media?url=${encodeURIComponent(item.url)}`;
      const downloadHref = `/download?media=${encodeURIComponent(item.url)}&owner=${encodeURIComponent(owner?.username || "facebook")}&i=${index + 1}`;
      const qualityButtons = item.type === "video"
        ? (item.qualities || [])
            .map((quality, qIndex) => {
              const href = `/download?media=${encodeURIComponent(quality.url)}&owner=${encodeURIComponent(owner?.username || "facebook")}&i=${index + qIndex + 1}`;
              return createDownloadAnchor(href, quality.label, "qualityDownload");
            })
            .join("")
        : createDownloadAnchor(downloadHref, "Download", "qualityDownload");
      const mediaMarkup = item.type === "video"
        ? `<video controls preload="metadata" playsinline poster="${escapeAttr(poster)}" src="${escapeAttr(mediaSrc)}"></video>`
        : `<img src="${escapeAttr(mediaSrc)}" alt="${escapeAttr(item.title || owner?.fullname || "Facebook post")}" loading="lazy" />`;
      const qualityHeading = item.type === "video" ? "Available quality" : "Download";
      const platformLabel =
        item.type === "image"
          ? "Facebook Post"
          : `Facebook ${sourceType === "reel" ? "Reel" : "Video"}`;

      return `
        <article class="socialCard socialCard-facebook">
          <header class="socialHeader">
            <div class="socialAvatar">
              <img src="${escapeAttr(owner?.avatar || "/facebook-badge.svg")}" alt="" />
            </div>
            <div class="socialMeta">
              <p class="socialPlatform">${platformLabel}</p>
              <h3>${escapeHtml(item.title || owner?.fullname || "Facebook video")}</h3>
            </div>
          </header>
          <div class="socialMediaFrame">
            ${mediaMarkup}
          </div>
          <div class="qualitySection">
            <p class="qualityHeading">${qualityHeading}</p>
            <div class="qualityRow">${qualityButtons}</div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderYouTubePreview(video) {
  profileState = null;
  const thumb = `/api/media?url=${encodeURIComponent(video.thumbnail)}`;
  const qualityOptions = video.qualities
    .map((quality) => {
      const label =
        quality.hasAudio && !quality.hasVideo
          ? `Audio ${quality.container.toUpperCase()}`
          : quality.label;
      const streamType = quality.hasAudio && quality.hasVideo
        ? "Video + Audio"
        : quality.hasVideo
          ? "Video only"
          : "Audio only";
      const optionLabel = `${label} • ${quality.container.toUpperCase()}${quality.fps ? ` • ${quality.fps}fps` : ""} • ${streamType} • ${formatFileSizeMb(quality.approxMb)}`;
      return `
        <option
          value="${escapeAttr(quality.formatId || quality.itag)}"
          data-label="${escapeAttr(label)}"
          data-container="${escapeAttr(quality.container.toUpperCase())}"
          data-fps="${escapeAttr(quality.fps || "")}"
          data-stream-type="${escapeAttr(streamType)}"
          data-size="${escapeAttr(formatFileSizeMb(quality.approxMb))}"
        >
          ${escapeHtml(optionLabel)}
        </option>
      `;
    })
    .join("");

  const firstQuality = video.qualities[0];
  const firstLabel = firstQuality
    ? (firstQuality.hasAudio && !firstQuality.hasVideo
        ? `Audio ${firstQuality.container.toUpperCase()}`
        : firstQuality.label)
    : "Select quality";
  const firstStreamType = firstQuality
    ? (firstQuality.hasAudio && firstQuality.hasVideo
        ? "Video + Audio"
        : firstQuality.hasVideo
          ? "Video only"
          : "Audio only")
    : "";
  const firstHref = firstQuality
    ? `/download/youtube?id=${encodeURIComponent(video.id)}&formatId=${encodeURIComponent(firstQuality.formatId || firstQuality.itag)}&title=${encodeURIComponent(video.title)}`
    : "#";

  grid.innerHTML = `
    <article class="youtubeCard ${video.isShort ? "youtubeCard-short" : ""}">
      <div class="youtubePreview">
        <div class="youtubeThumbWrap">
          <img src="${escapeAttr(thumb)}" alt="${escapeAttr(video.title)}" loading="lazy" />
          <span class="youtubeDuration">${escapeHtml(formatDuration(video.duration))}</span>
          <span class="youtubePlay">▶</span>
        </div>
        <div class="youtubeMeta">
          <div class="youtubeChannelRow">
            <img class="youtubeBadge" src="${escapeAttr(video.avatar)}" alt="" />
            <span>${escapeHtml(video.channel)}</span>
          </div>
          <h3>${escapeHtml(video.title)}</h3>
          <p>${escapeHtml(formatCount(video.viewCount))} views • ${video.isShort ? "Shorts" : "Video"}</p>
        </div>
      </div>
      <div class="youtubeDownloadPanel">
        <label class="youtubeSelectLabel" for="youtubeQualitySelect">Select quality</label>
        <select id="youtubeQualitySelect" class="youtubeQualitySelect" data-video-id="${escapeAttr(video.id)}" data-title="${escapeAttr(video.title)}">
          ${qualityOptions}
        </select>
        <div class="youtubeSelectedMeta">
          <p class="youtubeQualityTop" id="youtubeSelectedLabel">${escapeHtml(firstLabel)}</p>
          <p class="youtubeQualityMeta" id="youtubeSelectedMeta">${escapeHtml(firstStreamType)} • ${escapeHtml(formatFileSizeMb(firstQuality?.approxMb))}</p>
        </div>
        ${createDownloadAnchor(firstHref, "Download Selected Quality", "youtubePrimaryDownload")}
      </div>
    </article>
  `;
}

function renderProfileItems(items) {
  if (!items.length) {
    return `<p class="emptyState">No downloadable media found in this section.</p>`;
  }

  return items
    .map((item, index) => {
      const mediaSrc = `/api/media?url=${encodeURIComponent(item.thumbnail || item.url)}`;
      const downloadHref = `/download?media=${encodeURIComponent(item.url)}&owner=${encodeURIComponent(profileState.profile.username)}&i=${index + 1}`;
      const badge = item.isReel ? "Reel" : item.type === "video" ? "Video" : "Post";
      return `
        <article class="profileMediaCard">
          <div class="profileMediaThumbWrap">
            <img class="profileMediaThumb" src="${escapeAttr(mediaSrc)}" alt="${escapeAttr(profileState.profile.username)} media ${index + 1}" loading="lazy" />
            <span class="profileMediaBadge">${badge}</span>
          </div>
          <div class="profileMediaMeta">
            <p>${badge} • ${index + 1}</p>
            ${createDownloadAnchor(downloadHref)}
          </div>
        </article>
      `;
    })
    .join("");
}

function renderProfileView() {
  const { profile, media, pageInfo, loadingMore } = profileState;
  const posts = media.filter((item) => !item.isReel);
  const reels = media.filter((item) => item.isReel);
  const avatar = profile.avatar
    ? `<img src="/api/media?url=${encodeURIComponent(profile.avatar)}" alt="${escapeAttr(profile.username)} profile photo" loading="lazy" referrerpolicy="no-referrer" />`
    : escapeHtml((profile.username || "I").charAt(0).toUpperCase());

  grid.innerHTML = `
    <section class="profileShell">
      <div class="profileHeaderWrap">
        <div class="profileAvatar">${avatar}</div>
        <div class="profileHeaderMeta">
          <div class="profileTitleRow">
            <h2>@${escapeHtml(profile.username)}</h2>
            ${profile.verified ? '<span class="verified">Verified</span>' : ""}
          </div>
          <div class="profileStatsRow">
            <span><strong>${formatCount(profile.postsCount)}</strong> posts</span>
            <span><strong>${formatCount(profile.followers)}</strong> followers</span>
            <span><strong>${formatCount(profile.following)}</strong> following</span>
          </div>
          <p class="profileFullname">${escapeHtml(profile.fullname || profile.username)}</p>
          <p class="profileBio">${escapeHtml(profile.biography || "No bio available.")}</p>
        </div>
      </div>

      <div class="profileTabs">
        <button class="profileTab isActive" type="button" data-tab="posts">Posts</button>
        <button class="profileTab" type="button" data-tab="reels">Reels</button>
      </div>

      <div class="profilePanels">
        <div class="profilePanel isActive" data-panel="posts">
          <div class="profileMediaGrid">${renderProfileItems(posts)}</div>
        </div>
        <div class="profilePanel" data-panel="reels">
          <div class="profileMediaGrid">${renderProfileItems(reels)}</div>
        </div>
      </div>

      ${pageInfo?.hasNextPage ? `
        <div class="loadMoreWrap">
          <button class="loadMoreBtn${loadingMore ? " isLoading" : ""}" type="button" data-action="load-more">
            <span class="loadMoreLabel">${loadingMore ? "Loading more" : "Load more"}</span>
            <span class="downloadSpinner" aria-hidden="true"></span>
          </button>
        </div>
      ` : ""}
    </section>
  `;
}

function renderProfilePreview(profile, media) {
  profileState = {
    profile,
    media,
    pageInfo: profile.pageInfo || { hasNextPage: false, endCursor: null },
    loadingMore: false,
  };
  renderProfileView();
}

function renderLoadingState() {
  if (currentPlatform === "instagram") {
    grid.innerHTML = `
      <article class="phoneCard">
        <div class="iphone">
          <div class="notch"></div>
          <div class="screen loadingScreen">
            <div class="loaderWrap">
              <div class="loader"></div>
              <p>Loading preview...</p>
            </div>
          </div>
        </div>
      </article>
    `;
    return;
  }

  grid.innerHTML = `
    <article class="platformLoader platformLoader-${currentPlatform}">
      <div class="loaderWrap">
        <div class="loader"></div>
        <p>Loading preview...</p>
      </div>
    </article>
  `;
}

function triggerDirectBrowserDownload(anchor) {
  const iframe = document.createElement("iframe");
  iframe.style.display = "none";
  iframe.src = anchor.href;
  document.body.appendChild(iframe);
  window.setTimeout(() => {
    iframe.remove();
    anchor.classList.remove("isLoading");
    const labelEl = anchor.querySelector(".downloadLabel");
    if (labelEl && anchor.dataset.originalLabel) {
      labelEl.textContent = anchor.dataset.originalLabel;
    }
  }, 2500);
}

async function triggerDownload(anchor) {
  if (anchor.classList.contains("isLoading")) {
    return;
  }

  const labelEl = anchor.querySelector(".downloadLabel");
  const originalText = labelEl?.textContent || "Download";
  anchor.dataset.originalLabel = originalText;
  anchor.classList.add("isLoading");
  if (labelEl) labelEl.textContent = "Loading";

  if (
    anchor.href.includes("/download/youtube") ||
    anchor.classList.contains("youtubePrimaryDownload")
  ) {
    triggerDirectBrowserDownload(anchor);
    return;
  }

  try {
    const response = await fetch(anchor.href);
    if (!response.ok) {
      throw new Error("Download failed.");
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const tempLink = document.createElement("a");
    const header = response.headers.get("content-disposition") || "";
    const match = header.match(/filename="?([^"]+)"?/i);
    tempLink.href = objectUrl;
    tempLink.download = match ? match[1] : "social-media";
    document.body.appendChild(tempLink);
    tempLink.click();
    tempLink.remove();
    URL.revokeObjectURL(objectUrl);
  } catch (error) {
    setStatus(error.message || "Download failed.", true);
  } finally {
    anchor.classList.remove("isLoading");
    if (labelEl) labelEl.textContent = originalText;
  }
}

async function loadMoreProfileMedia() {
  if (
    !profileState ||
    profileState.loadingMore ||
    !profileState.pageInfo?.hasNextPage ||
    !profileState.pageInfo?.endCursor
  ) {
    return;
  }

  profileState.loadingMore = true;
  renderProfileView();

  try {
    const response = await fetch("/api/profile-more", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: profileState.profile.id,
        endCursor: profileState.pageInfo.endCursor,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Unable to load more media.");
    }

    profileState.media = uniqBy(
      [...profileState.media, ...data.media],
      (item) => item.shortcode || item.url
    );
    profileState.pageInfo = data.pageInfo || {
      hasNextPage: false,
      endCursor: null,
    };
    setStatus(`Loaded more media for @${profileState.profile.username}.`);
  } catch (error) {
    setStatus(error.message || "Unable to load more media.", true);
  } finally {
    profileState.loadingMore = false;
    renderProfileView();
  }
}

async function loadPreview(url, options = {}) {
  const { clearGrid = true, silentTypingError = false } = options;

  if (!url) {
    if (!silentTypingError) {
      setStatus("Please paste a supported social media URL.", true);
    }
    return;
  }

  if (url === lastRequestedUrl) {
    return;
  }

  autoSwitchPlatformForUrl(url);

  if (activeRequest) {
    activeRequest.abort();
  }

  activeRequest = new AbortController();
  lastRequestedUrl = url;

  submitBtn.disabled = true;
  submitBtn.textContent = "Loading...";
  setStatus("Fetching preview...");

  if (clearGrid) {
    renderLoadingState();
  }

  try {
    const response = await fetch("/api/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url,
        platform: currentPlatform,
        mode: currentMode,
      }),
      signal: activeRequest.signal,
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Failed to fetch preview.");
    }

    if (data.platform === "youtube") {
      renderYouTubePreview(data.video);
      setStatus(`Loaded YouTube qualities for ${data.video.title}.`);
    } else if (data.platform === "facebook") {
      renderFacebookMedia(data.owner, data.media, data.sourceType);
      setStatus(
        `Loaded Facebook preview with ${data.media[0].qualities?.length || 1} quality option(s).`
      );
    } else if (data.mode === "profile") {
      renderProfilePreview(data.profile, data.media);
      setStatus(`Loaded profile preview for @${data.profile.username}.`);
    } else {
      renderInstagramMedia(data.owner, data.media, data.sourceType);
      setStatus(`Found ${data.count} media item(s) from @${data.owner.username}.`);
    }
  } catch (error) {
    if (error.name !== "AbortError") {
      grid.innerHTML = "";
      if (!silentTypingError || looksLikeCurrentModeLink(url)) {
        setStatus(error.message || "Something went wrong.", true);
      }
      lastRequestedUrl = "";
    }
  } finally {
    activeRequest = null;
    submitBtn.disabled = false;
    submitBtn.textContent = getModeConfig(currentPlatform, currentMode).submitText;
  }
}

function initModeFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const platform = params.get("platform") || "instagram";
  const mode = params.get("mode") || "all";
  setPlatformMode(platform, mode, false);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const url = urlInput.value.trim();
  await loadPreview(url, { clearGrid: true, silentTypingError: false });
});

urlInput.addEventListener("paste", () => {
  setTimeout(() => {
    const url = urlInput.value.trim();
    if (!url || !looksLikeCurrentModeLink(url)) {
      return;
    }
    loadPreview(url, { clearGrid: true, silentTypingError: false });
  }, 0);
});

urlInput.addEventListener("input", () => {
  const url = urlInput.value.trim();

  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }

  if (!url) {
    lastRequestedUrl = "";
    profileState = null;
    setStatus("");
    grid.innerHTML = "";
    return;
  }

  debounceTimer = setTimeout(() => {
    if (!looksLikeCurrentModeLink(url)) {
      return;
    }
    loadPreview(url, { clearGrid: true, silentTypingError: true });
  }, 450);
});

grid.addEventListener("click", (event) => {
  const target = event.target;
  const downloadLink = target.closest(".js-download");
  const loadMoreButton = target.closest("[data-action='load-more']");

  if (loadMoreButton) {
    event.preventDefault();
    loadMoreProfileMedia();
    return;
  }

  if (downloadLink) {
    event.preventDefault();
    triggerDownload(downloadLink);
    return;
  }

  if (target.classList && target.classList.contains("audioToggle")) {
    const mediaWrap = target.closest(".media");
    if (!mediaWrap) return;

    const video = mediaWrap.querySelector("video.reelVideo");
    if (!video) return;

    video.muted = !video.muted;
    target.textContent = video.muted ? "Unmute" : "Mute";
    target.setAttribute(
      "aria-label",
      video.muted ? "Enable audio" : "Disable audio"
    );
    return;
  }

  if (target.classList && target.classList.contains("profileTab")) {
    const shell = target.closest(".profileShell");
    if (!shell) return;

    const tab = target.dataset.tab;
    shell.querySelectorAll(".profileTab").forEach((button) => {
      button.classList.toggle("isActive", button.dataset.tab === tab);
    });
    shell.querySelectorAll(".profilePanel").forEach((panel) => {
      panel.classList.toggle("isActive", panel.dataset.panel === tab);
    });
  }
});

grid.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLSelectElement)) {
    return;
  }

  if (target.id !== "youtubeQualitySelect") {
    return;
  }

  const option = target.options[target.selectedIndex];
  const downloadButton = grid.querySelector(".youtubePrimaryDownload");
  const selectedLabel = grid.querySelector("#youtubeSelectedLabel");
  const selectedMeta = grid.querySelector("#youtubeSelectedMeta");

  if (downloadButton) {
    downloadButton.href =
      `/download/youtube?id=${encodeURIComponent(target.dataset.videoId || "")}` +
      `&formatId=${encodeURIComponent(target.value)}` +
      `&title=${encodeURIComponent(target.dataset.title || "")}`;
  }

  if (selectedLabel) {
    selectedLabel.textContent = option.dataset.label || option.textContent || "Selected quality";
  }

  if (selectedMeta) {
    const metaParts = [
      option.dataset.container || "",
      option.dataset.fps ? `${option.dataset.fps}fps` : "",
      option.dataset.streamType || "",
      option.dataset.size || "",
    ].filter(Boolean);
    selectedMeta.textContent = metaParts.join(" • ");
  }
});

navDropdowns.forEach((dropdown) => {
  const button = dropdown.querySelector(".navDropdownButton");
  const menu = dropdown.querySelector(".navDropdownMenu");
  if (!button || !menu) return;

  button.addEventListener("click", () => {
    const isOpen = menu.classList.toggle("isOpen");
    button.setAttribute("aria-expanded", String(isOpen));
    navDropdowns.forEach((other) => {
      if (other === dropdown) return;
      other.querySelector(".navDropdownMenu")?.classList.remove("isOpen");
      other.querySelector(".navDropdownButton")?.setAttribute("aria-expanded", "false");
    });
  });
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".navDropdown")) {
    navDropdowns.forEach((dropdown) => {
      dropdown.querySelector(".navDropdownMenu")?.classList.remove("isOpen");
      dropdown.querySelector(".navDropdownButton")?.setAttribute("aria-expanded", "false");
    });
  }
});

dropdownLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    const platform = link.dataset.platform;
    const mode = link.dataset.mode;
    if (!platform || !mode) return;

    if (window.location.pathname === "/") {
      event.preventDefault();
      setPlatformMode(platform, mode);
      navDropdowns.forEach((dropdown) => {
        dropdown.querySelector(".navDropdownMenu")?.classList.remove("isOpen");
        dropdown.querySelector(".navDropdownButton")?.setAttribute("aria-expanded", "false");
      });
      urlInput.focus();
    }
  });
});

initModeFromUrl();
