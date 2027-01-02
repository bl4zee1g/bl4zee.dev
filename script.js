const CONFIG = {
  birthDate: "2005-12-16",
  typewriterTexts: ["Jane", "bl4zee"],
  revealOffset: "20px",
  revealThreshold: 0.1,
  discordUserId: "502866937617973260",
  statusPageUrl: "https://status.bl4zee.dev",
  kebabUrl: "https://kebab.bl4zee.dev",
  scrobbleUser: "bl4zee",
  scrobbleAvatar: "https://bl4z.ee/u/jorBDR.webp",
  steamProfileUrl: "https://steamcommunity.com/id/bl4zee1g",
};

document.addEventListener("DOMContentLoaded", function () {
  if (typeof feather !== "undefined") {
    feather.replace();
  }

  // Reveal Animations using IntersectionObserver
  const revealCallback = (entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const element = entry.target;
        const delay = element.dataset.delay || 0;

        setTimeout(() => {
          element.style.transition =
            "opacity 0.6s ease-out, transform 0.6s ease-out";
          element.style.opacity = "1";
          element.style.transform = "translateY(0)";
        }, delay);

        observer.unobserve(element);
      }
    });
  };

  const revealObserver = new IntersectionObserver(revealCallback, {
    threshold: CONFIG.revealThreshold,
  });

  const cards = document.querySelectorAll(
    ".social-card, .text-center, .homelab-figure, .status-grid",
  );
  cards.forEach((card, index) => {
    card.style.opacity = "0";
    card.style.transform = `translateY(${CONFIG.revealOffset})`;
    // Add staggered delay based on index for elements near each other
    card.dataset.delay = (index % 4) * 100;
    revealObserver.observe(card);
  });

  const yearElement = document.getElementById("current-year");
  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }

  // Typewriter
  class Typewriter {
    constructor(elementId, texts, waitTime = 1500) {
      this.element = document.getElementById(elementId);
      if (!this.element) return;
      this.texts = texts;
      this.waitTime = waitTime;
      this.txt = "";
      this.wordIndex = 0;
      this.isDeleting = false;
      this.type();
      this.element.classList.add("cursor");
    }

    type() {
      const currentHook = this.wordIndex % this.texts.length;
      const fullTxt = this.texts[currentHook];

      if (this.isDeleting) {
        this.txt = fullTxt.substring(0, this.txt.length - 1);
      } else {
        this.txt = fullTxt.substring(0, this.txt.length + 1);
      }

      this.element.textContent = this.txt;

      let typeSpeed = 90;
      if (this.isDeleting) typeSpeed = 45;

      if (!this.isDeleting && this.txt === fullTxt) {
        typeSpeed = this.waitTime;
        this.isDeleting = true;
      } else if (this.isDeleting && this.txt === "") {
        this.isDeleting = false;
        this.wordIndex++;
        typeSpeed = 250;
      }

      setTimeout(() => this.type(), typeSpeed);
    }
  }
  new Typewriter("typewriter-text", CONFIG.typewriterTexts);

  // Age Counter
  function updateAge() {
    const ageElement = document.getElementById("age-display");
    if (!ageElement) return;
    const birthDate = new Date(CONFIG.birthDate);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    ageElement.textContent = age + " years old";
  }
  updateAge();
  setInterval(updateAge, 86400000);

  // Carousel Autoscroll Logic
  const Carousel = {
    init() {
      const carousel = document.getElementById("connect-carousel");
      if (!carousel) return;

      this.carousel = carousel;
      this.isPaused = false;
      this.isInteracting = false;
      this.isWaiting = false;
      this.isOffScreen = false;
      this.scrollPos = 0;
      this.direction = 1;
      this.resumeTimeout = null;
      this.scrollSpeed = 1.5;
      this.pauseDuration = 1500;
      this.resumeDelay = 2000;

      this.setupObserver();
      this.setupListeners();
      requestAnimationFrame(() => this.step());
    },

    step() {
      if (
        !this.isPaused &&
        !this.isInteracting &&
        !this.isWaiting &&
        !this.isOffScreen
      ) {
        const maxScroll = this.carousel.scrollWidth - this.carousel.clientWidth;
        if (maxScroll > 0) {
          this.scrollPos += this.scrollSpeed * this.direction;

          if (this.scrollPos >= maxScroll) {
            this.scrollPos = maxScroll;
            this.direction = -1;
            this.pause();
          } else if (this.scrollPos <= 0) {
            this.scrollPos = 0;
            this.direction = 1;
            this.pause();
          }
          this.carousel.scrollLeft = this.scrollPos;
        }
      }
      requestAnimationFrame(() => this.step());
    },

    pause() {
      this.isWaiting = true;
      setTimeout(() => (this.isWaiting = false), this.pauseDuration);
    },

    setupObserver() {
      const obs = new IntersectionObserver(
        (entries) => {
          this.isOffScreen = !entries[0].isIntersecting;
          if (entries[0].isIntersecting) {
            this.scrollPos = this.carousel.scrollLeft;
          }
        },
        { threshold: 0.1 },
      );
      obs.observe(this.carousel);
    },

    setupListeners() {
      const handleStart = () => {
        this.isInteracting = true;
        if (this.resumeTimeout) clearTimeout(this.resumeTimeout);
      };

      const handleEnd = () => {
        if (this.resumeTimeout) clearTimeout(this.resumeTimeout);
        this.resumeTimeout = setTimeout(() => {
          this.isInteracting = false;
          this.scrollPos = this.carousel.scrollLeft;
        }, this.resumeDelay);
      };

      this.carousel.addEventListener(
        "mouseenter",
        () => (this.isPaused = true),
      );
      this.carousel.addEventListener(
        "mouseleave",
        () => (this.isPaused = false),
      );
      this.carousel.addEventListener("touchstart", handleStart, {
        passive: true,
      });
      this.carousel.addEventListener("touchend", handleEnd, { passive: true });
      this.carousel.addEventListener("mousedown", handleStart);
      this.carousel.addEventListener("mouseup", handleEnd);
      this.carousel.addEventListener("scroll", () => {
        if (
          this.isInteracting ||
          this.isPaused ||
          this.isWaiting ||
          this.isOffScreen
        ) {
          this.scrollPos = this.carousel.scrollLeft;
        }
      });
    },
  };

  Carousel.init();

  // Lanyard Discord Presence Integration
  const Lanyard = {
    userId: CONFIG.discordUserId,
    ws: null,
    heartbeatInterval: null,
    spotifyInterval: null,
    currentData: null,
    bannerUrl: null,
    profileEffects: null,
    themeColor: null,

    init() {
      this.connect();
      this.fetchProfileData();
    },

    async fetchProfileData() {
      try {
        const res = await fetch(`https://dcdn.dstn.to/profile/${this.userId}`);
        const data = await res.json();

        const themeColor = data.user_profile?.theme_colors?.[0];
        if (themeColor != null) {
          this.themeColor = "#" + themeColor.toString(16).padStart(6, "0");
        }

        const hash = data.user?.banner;
        if (hash) {
          this.bannerUrl = `https://cdn.discordapp.com/banners/${this.userId}/${hash}.webp?size=1024`;
          this.applyBanner();
        }

        const effectSku = data.user_profile?.profile_effect?.sku_id;
        if (effectSku) {
          const effectRes = await fetch(
            `https://discord.com/api/v9/collectibles-products/${effectSku}`,
          );
          const effectData = await effectRes.json();
          this.profileEffects = effectData.items?.[0]?.effects || [];
          this.applyProfileEffect();
        }
      } catch (e) {
        console.warn("Failed to fetch profile data:", e);
      }
    },

    applyBanner() {
      const card = document.querySelector(".discord-profile-card");
      if (!card) return;
      if (this.themeColor) {
        card.style.backgroundColor = this.themeColor;
      }
      if (this.bannerUrl) {
        card.style.backgroundImage = `url(${this.bannerUrl})`;
        card.classList.add("has-banner");
      }
    },

    applyProfileEffect() {
      const card = document.querySelector(".discord-profile-card");
      if (!card || !this.profileEffects?.length) return;

      card.querySelectorAll(".profile-effect").forEach((el) => el.remove());

      this.profileEffects
        .filter((e) => e.loop)
        .forEach((effect) => {
          const img = document.createElement("img");
          img.src = effect.src;
          img.className = "profile-effect";
          img.alt = "";
          card.appendChild(img);
        });
    },

    connect() {
      this.ws = new WebSocket("wss://api.lanyard.rest/socket");

      this.ws.onopen = () => {
        console.log("Lanyard WebSocket connected");
      };

      this.ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        this.handleMessage(data);
      };

      this.ws.onclose = () => {
        console.log("Lanyard WebSocket closed, reconnecting...");
        clearInterval(this.heartbeatInterval);
        clearInterval(this.spotifyInterval);
        setTimeout(() => this.connect(), 5000);
      };

      this.ws.onerror = (error) => {
        console.error("Lanyard WebSocket error:", error);
      };
    },

    handleMessage(data) {
      switch (data.op) {
        case 1: // Hello
          this.heartbeatInterval = setInterval(() => {
            this.ws.send(JSON.stringify({ op: 3 }));
          }, data.d.heartbeat_interval);

          // Subscribe to user
          this.ws.send(
            JSON.stringify({
              op: 2,
              d: { subscribe_to_id: this.userId },
            }),
          );
          break;

        case 0: // Event
          if (data.t === "INIT_STATE" || data.t === "PRESENCE_UPDATE") {
            this.currentData = data.d;
            this.render(data.d);
            this.startSpotifyProgress();
          }
          break;
      }
    },

    startSpotifyProgress() {
      clearInterval(this.spotifyInterval);
      if (this.currentData?.listening_to_spotify && this.currentData?.spotify) {
        this.spotifyInterval = setInterval(() => {
          this.updateSpotifyProgress();
        }, 1000);
      }
    },

    updateSpotifyProgress() {
      if (!this.currentData?.spotify) return;

      const { timestamps } = this.currentData.spotify;
      const now = Date.now();
      const start = timestamps.start;
      const end = timestamps.end;
      const duration = end - start;
      const elapsed = now - start;
      const progress = Math.min((elapsed / duration) * 100, 100);

      const progressFill = document.querySelector(".spotify-progress-fill");
      const currentTime = document.querySelector(".spotify-current-time");

      if (progressFill) {
        progressFill.style.width = `${progress}%`;
      }
      if (currentTime) {
        currentTime.textContent = this.formatTime(elapsed);
      }
    },

    formatTime(ms) {
      const seconds = Math.floor((ms / 1000) % 60);
      const minutes = Math.floor((ms / 1000 / 60) % 60);
      return `${minutes}:${seconds.toString().padStart(2, "0")}`;
    },

    getAvatarUrl(data) {
      if (data.discord_user.avatar) {
        const ext = data.discord_user.avatar.startsWith("a_") ? "gif" : "png";
        return `https://cdn.discordapp.com/avatars/${data.discord_user.id}/${data.discord_user.avatar}.${ext}?size=256`;
      }
      return `https://cdn.discordapp.com/embed/avatars/${parseInt(data.discord_user.discriminator) % 5}.png`;
    },

    getAvatarDecorationUrl(data) {
      const asset = data.discord_user?.avatar_decoration_data?.asset;
      if (!asset) return null;
      return `https://cdn.discordapp.com/avatar-decoration-presets/${asset}.png?size=160`;
    },

    getCustomStatus(data) {
      if (data.activities) {
        const statusActivity = data.activities.find((a) => a.type === 4);
        if (statusActivity) {
          const emoji = statusActivity.emoji;
          let emojiHtml = "";
          if (emoji?.id) {
            const ext = emoji.animated ? "gif" : "png";
            const url = `https://cdn.discordapp.com/emojis/${emoji.id}.${ext}?size=32`;
            emojiHtml = `<img src="${url}" alt=":${this.escapeHtml(emoji.name)}:" class="custom-status-emoji">`;
          } else if (emoji?.name) {
            emojiHtml = `<span class="custom-status-emoji">${emoji.name}</span>`;
          }
          return { text: statusActivity.state || "", emojiHtml };
        }
      }
      return null;
    },

    getActivityImage(activity) {
      if (activity.assets?.large_image) {
        if (activity.assets.large_image.startsWith("mp:external/")) {
          return `https://media.discordapp.net/external/${activity.assets.large_image.replace("mp:external/", "")}`;
        }
        if (activity.assets.large_image.startsWith("spotify:")) {
          return `https://i.scdn.co/image/${activity.assets.large_image.replace("spotify:", "")}`;
        }
        return `https://cdn.discordapp.com/app-assets/${activity.application_id}/${activity.assets.large_image}.png`;
      }
      return null;
    },

    render(data) {
      const container = document.getElementById("discord-presence");
      if (!container) return;

      const avatarUrl = this.getAvatarUrl(data);
      const decorationUrl = this.getAvatarDecorationUrl(data);
      const status = data.discord_status;
      const username =
        data.discord_user.global_name || data.discord_user.username;
      const customStatus = this.getCustomStatus(data);

      // Profile section (left half)
      const profileHtml = `
                <div class="discord-profile-card">
                    <a href="https://discordapp.com/users/${data.discord_user.id}" target="_blank" class="profile-avatar-container" title="Open Discord profile">
                        <img src="${avatarUrl}" alt="${this.escapeHtml(username)}" class="profile-avatar">
                        ${decorationUrl ? `<img src="${decorationUrl}" alt="" class="avatar-decoration">` : ""}
                        <div class="status-indicator ${status}"></div>
                    </a>
                    <div class="profile-info">
                        <h3 class="profile-username">
                            ${this.escapeHtml(username)}${data.discord_user.primary_guild?.identity_enabled && data.discord_user.primary_guild?.tag ? ` <a href="https://discord.gg/hbpMZhPSdx" target="_blank" class="guild-tag"><img src="https://cdn.discordapp.com/clan-badges/${data.discord_user.primary_guild.identity_guild_id}/${data.discord_user.primary_guild.badge}.png?size=32" alt="" class="guild-tag-badge"> ${this.escapeHtml(data.discord_user.primary_guild.tag)}</a>` : ""}
                        </h3>
                        ${customStatus ? `<p class="profile-custom-status">${customStatus.emojiHtml}${this.escapeHtml(customStatus.text)}</p>` : ""}
                    </div>
                </div>
            `;

      let activitiesHtml = "";

      // Spotify Activity
      if (data.listening_to_spotify && data.spotify) {
        const spotify = data.spotify;
        const progress = this.calculateProgress(spotify.timestamps);
        const duration = spotify.timestamps.end - spotify.timestamps.start;

        activitiesHtml += `
                    <div class="activity-card spotify">
                        <img src="${spotify.album_art_url}" alt="Album Art" class="activity-image">
                        <div class="activity-info">
                            <div class="activity-type">🎵 Listening to Spotify</div>
                            <div class="activity-name">${this.escapeHtml(spotify.song)}</div>
                            <div class="activity-details">by ${this.escapeHtml(spotify.artist)}</div>
                            <div class="activity-state">on ${this.escapeHtml(spotify.album)}</div>
                            <div class="spotify-progress-container">
                                <div class="spotify-progress-bar">
                                    <div class="spotify-progress-fill" style="width: ${progress}%"></div>
                                </div>
                                <div class="spotify-progress-time">
                                    <span class="spotify-current-time">${this.formatTime(Date.now() - spotify.timestamps.start)}</span>
                                    <span>${this.formatTime(duration)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
      }

      // Other Activities (games, etc.)
      const activities =
        data.activities?.filter((a) => a.type !== 4 && a.name !== "Spotify") ||
        [];
      for (const activity of activities) {
        const imageUrl = this.getActivityImage(activity);
        const typeLabel = this.getActivityTypeLabel(activity.type);
        // Details (song, document) are the headline; app name sits beside the type label
        const typeText = activity.details
          ? `${typeLabel} ${activity.name}`
          : typeLabel;
        const headline = activity.details || activity.name;

        activitiesHtml += `
                    <div class="activity-card">
                        ${imageUrl ? `<img src="${imageUrl}" alt="${this.escapeHtml(activity.name)}" class="activity-image">` : ""}
                        <div class="activity-info">
                            <div class="activity-type">${this.escapeHtml(typeText)}</div>
                            <div class="activity-name">${this.escapeHtml(headline)}</div>
                            ${activity.state ? `<div class="activity-state">${this.escapeHtml(activity.state)}</div>` : ""}
                        </div>
                    </div>
                `;
      }

      if (!activitiesHtml) {
        activitiesHtml =
          '<div class="no-activities">Not doing anything right now</div>';
      }

      container.innerHTML = `
                ${profileHtml}
                <div class="discord-activities">
                    ${activitiesHtml}
                </div>
            `;

      this.applyBanner();
      this.applyProfileEffect();
    },

    getActivityTypeLabel(type) {
      const types = {
        0: "🎮 Playing",
        1: "📡 Streaming",
        2: "🎵 Listening to",
        3: "📺 Watching",
        5: "🏆 Competing in",
      };
      return types[type] || "🎯 Activity";
    },

    calculateProgress(timestamps) {
      const now = Date.now();
      const start = timestamps.start;
      const end = timestamps.end;
      const duration = end - start;
      const elapsed = now - start;
      return Math.min((elapsed / duration) * 100, 100);
    },

    escapeHtml(text) {
      const div = document.createElement("div");
      div.textContent = text;
      return div.innerHTML;
    },
  };
  // Status: monitor list comes from status.json (written by the homelab every 5 min).
  // Text status and uptime come from Uptime Kuma's SVG badge labels.
  const badgeLabel = async (url) => {
    try {
      const res = await fetch(url, {
        cache: "no-cache",
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const svg = await res.text();
      const label =
        svg.match(/aria-label="([^"]+)"/)?.[1] ??
        svg.match(/<title>([^<]+)<\/title>/)?.[1] ??
        "";
      return label.replace(/&amp;/g, "&").trim();
    } catch (e) {
      console.warn("Failed to read status badge:", url, e);
      return null;
    }
  };

  const statusColorClass = (status) => {
    if (/^up$/i.test(status)) return "is-up";
    if (/^down$/i.test(status)) return "is-down";
    return "is-neutral";
  };

  const uptimeColorClass = (uptime) => {
    const pct = Number.parseFloat(uptime);
    if (!Number.isFinite(pct)) return "is-neutral";
    if (pct >= 99) return "is-up";
    if (pct >= 95) return "is-warn";
    return "is-down";
  };

  const createStatusCard = (monitor) => {
    const badgeBase = `${CONFIG.statusPageUrl}/api/badge/${monitor.id}`;
    const link = /^https?:\/\//.test(monitor.url ?? "");
    const card = document.createElement(link ? "a" : "div");
    card.className = "status-card";
    if (link) {
      card.href = monitor.url;
      card.target = "_blank";
      card.rel = "noopener noreferrer";
      card.title = `Open ${monitor.name}`;
    }

    const name = document.createElement("span");
    name.className = "status-card-name";
    name.textContent = monitor.name;

    const meta = document.createElement("div");
    meta.className = "status-card-meta";
    const state = document.createElement("span");
    state.className = "status-card-state is-neutral";
    state.textContent = "…";
    const uptime = document.createElement("span");
    uptime.className = "status-card-uptime is-neutral";
    uptime.textContent = "…";
    meta.append(state, uptime);
    card.append(name, meta);

    Promise.all([
      badgeLabel(`${badgeBase}/status`),
      badgeLabel(`${badgeBase}/uptime/24h`),
    ]).then(([statusLabel, uptimeLabel]) => {
      const status =
        statusLabel?.replace(/^Status:\s*/i, "").trim() || "Unknown";
      const uptimeText =
        uptimeLabel?.replace(/^Uptime \(24h\):\s*/i, "").trim() || "—";
      state.textContent = status;
      state.className = `status-card-state ${statusColorClass(status)}`;
      uptime.textContent = uptimeText;
      uptime.className = `status-card-uptime ${uptimeColorClass(uptimeText)}`;
    });

    return card;
  };

  const loadStatus = async () => {
    const grid = document.getElementById("status-grid");
    if (!grid) return;
    try {
      const res = await fetch("status.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const cards = data.groups.flatMap((group) =>
        group.monitors.map(createStatusCard),
      );
      grid.replaceChildren(...cards);
    } catch (e) {
      console.warn("Failed to load status.json:", e);
      const msg = document.createElement("p");
      msg.className = "text-center text-gray-400";
      msg.textContent = "Status unavailable right now.";
      grid.replaceChildren(msg);
    }
  };

  loadStatus();

  // Listening data from my self-hosted Kebab instance, fetched in the browser.
  // Public web reads need no token; the instance must allow this origin via KEBAB_CORS_ALLOWED_ORIGINS.
  const KEBAB_API = `${CONFIG.kebabUrl}/apis/web/v1`;
  // Kebab serves this image ID for tracks with no artwork.
  const NO_IMAGE_ID = "00000000-0000-0000-0000-000000000000";
  const kebabCall = async (path) => {
    const res = await fetch(`${KEBAB_API}${path}`, {
      signal: AbortSignal.timeout(10 * 1000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  };

  const shortDate = (iso) =>
    new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });

  const fetchListening = async () => {
    // A failed or timed-out call empties only its own section instead of blocking the panel.
    const soft = (call) =>
      call.catch((e) => {
        console.warn("Kebab call failed:", e);
        return null;
      });
    const [stats, activity, artists, recent, liked] = await Promise.all([
      soft(kebabCall("/stats?period=all_time")),
      soft(kebabCall("/listen-activity?range=30&step=day")),
      soft(kebabCall("/top/artists?period=week&limit=10")),
      soft(kebabCall("/listens?period=all_time&limit=6")),
      soft(kebabCall("/liked/tracks?limit=1000")),
    ]);
    // Only days with listens count toward active days and the busiest day.
    const days = (activity?.activity ?? []).filter((d) => d.listens > 0);
    const busiest = days.reduce(
      (best, d) => (!best || d.listens > best.listens ? d : best),
      null,
    );
    return {
      scrobbles: stats?.listen_count ?? null,
      minutes: stats?.minutes_listened ?? null,
      daysActive: stats?.days_active ?? null,
      tracks: stats?.track_count ?? null,
      last30: activity ? { activeDays: days.length, busiest } : null,
      currentStreak: activity?.streak ?? null,
      avgDailyPlays:
        stats?.avg_daily_plays == null
          ? null
          : Math.round(stats.avg_daily_plays),
      tracksPerArtist: stats?.tracks_per_artist ?? null,
      albumsPerArtist: stats?.albums_per_artist ?? null,
      topArtists:
        artists?.items.map(({ item }) => ({
          id: item.id,
          name: item.name,
          plays: item.listen_count,
          image: item.image,
        })) ?? null,
      recent: recent?.items ?? [],
      likedIds: new Set((liked?.items ?? []).map((track) => track.id)),
    };
  };

  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };
  const shown = (n) => (n == null ? "—" : n.toLocaleString());
  const statGrid = (rows) => {
    const dl = make("dl", "grid grid-cols-2 items-baseline gap-x-8 gap-y-1");
    for (const [label, value] of rows) {
      dl.append(
        make("dt", "text-gray-400 text-sm", label),
        make("dd", "font-display font-semibold text-xl", value),
      );
    }
    return dl;
  };

  // Kebab image paths are relative to the instance. Placeholder IDs mean no artwork.
  const coverUrl = (image) =>
    image?.small && !image.small.includes(NO_IMAGE_ID)
      ? `${CONFIG.kebabUrl}${image.small}`
      : null;
  const setCover = (frame, url, alt) => {
    const img = make("img", "w-full h-full object-cover");
    img.src = url;
    img.alt = alt;
    img.width = 60;
    img.height = 60;
    img.loading = "lazy";
    frame.replaceChildren(img);
  };
  const heartIcon = () => {
    const span = make(
      "span",
      "inline-flex items-center align-middle ml-1.5 text-lavender-400 shrink-0",
    );
    span.title = "Liked";
    span.setAttribute("aria-label", "Liked");
    span.innerHTML =
      '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';
    return span;
  };

  // Links to a Kebab web page (artist, track, ...) on the configured instance.
  const kebabLink = (path, className, text) => {
    const a = make("a", className, text);
    a.href = `${CONFIG.kebabUrl}${path}`;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  };
  const linkClass = "hover:text-lavender-400 transition-colors";
  const artistLinks = (track, className) => {
    const p = make("p", className);
    track.artists.forEach((artist, i) => {
      if (i) p.append(", ");
      p.append(kebabLink(`/artist/${artist.id}`, linkClass, artist.name));
    });
    return p;
  };

  // One listen row: cover art (or an empty square), title, artist and time.
  // Multi-artist rows show every artist in full and drop the time, since the names need the room.
  const recentItem = (listen, likedIds) => {
    const track = listen.track;
    const multiArtist = track.artists.length > 1;
    const li = make("li", "flex items-center gap-4");
    const frame = make(
      "div",
      "w-[60px] h-[60px] rounded-lg border border-gray-700/50 bg-gray-800/50 shrink-0 overflow-hidden",
    );
    li.append(frame);
    const url = coverUrl(track.image);
    if (url) setCover(frame, url, `${track.title} cover`);
    const info = make("div", "min-w-0 flex-1");
    const title = make(
      "p",
      "text-[15px] font-semibold flex items-center gap-1.5",
    );
    title.append(
      kebabLink(
        `/track/${track.id}`,
        `min-w-0 truncate ${linkClass}`,
        track.title,
      ),
    );
    if (likedIds?.has(track.id)) title.append(heartIcon());
    info.append(
      title,
      artistLinks(
        track,
        multiArtist
          ? "text-gray-400 text-sm"
          : "text-gray-400 text-sm truncate",
      ),
    );
    li.append(info);
    if (!multiArtist) {
      const when = new Date(listen.time).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
      li.append(make("p", "text-gray-400 text-sm shrink-0 text-right", when));
    }
    return li;
  };

  // Latest now-playing key (track id + start time); undefined until the first poll.
  let lastNowPlayingKey;
  let progressTimer = null;
  const nowPlayingStart = (np) => np?.startedPlayingAt ?? np?.started_at;
  const parseStartMs = (value) => {
    if (value == null || value === "") return null;
    const ms =
      typeof value === "number"
        ? value < 1e12
          ? value * 1000
          : value
        : Date.parse(value);
    return Number.isFinite(ms) ? ms : null;
  };
  const nowPlayingKey = (np) =>
    np?.currently_playing
      ? `${np.track.id}|${nowPlayingStart(np) ?? ""}`
      : null;
  // Renders the whole panel from fresh data. Runs on load and whenever the now-playing key changes.
  const loadListening = async (np) => {
    const box = document.getElementById("listening-stats");
    if (!box) return;
    // The placeholder only shows before the first render, so refreshes don't flash.
    if (box.childElementCount === 0) {
      box.replaceChildren(
        make("p", "text-gray-400 animate-pulse", "Loading listening stats…"),
      );
    }
    try {
      const data = await fetchListening();

      // Left: profile and totals. null (stat unavailable) shows as a dash.
      const left = make("div", "flex flex-col");
      const header = make("div", "flex items-center gap-5 mb-8");
      const avatar = make(
        "img",
        "w-20 h-20 rounded-full border border-gray-700/50 shrink-0",
      );
      avatar.src = CONFIG.scrobbleAvatar;
      avatar.alt = `${CONFIG.scrobbleUser} avatar`;
      avatar.width = 80;
      avatar.height = 80;
      const names = make("div");
      const name = make(
        "a",
        "font-display font-bold text-2xl hover:text-lavender-400 transition-colors",
        CONFIG.scrobbleUser,
      );
      name.href = CONFIG.kebabUrl;
      name.target = "_blank";
      name.rel = "noopener noreferrer";
      const subtitle =
        data.currentStreak == null
          ? "on Kebab"
          : `on a ${data.currentStreak} day listening streak`;
      names.append(name, make("p", "text-gray-400", subtitle));
      header.append(avatar, names);
      const fixed = (n) => (n == null ? "—" : n.toFixed(1));
      const busiest = data.last30?.busiest;
      const busiestText = busiest
        ? `${shortDate(busiest.start_time)} · ${busiest.listens}`
        : "—";
      left.append(
        header,
        make("h3", "font-display font-semibold mb-2", "All time"),
        statGrid([
          ["Scrobbles", shown(data.scrobbles)],
          ["Minutes listened", shown(data.minutes)],
          ["Days active", shown(data.daysActive)],
          ["Tracks", shown(data.tracks)],
        ]),
        make("h3", "font-display font-semibold mb-2 mt-4", "Last 30 days"),
        statGrid([
          ["Active days", data.last30 ? shown(data.last30.activeDays) : "—"],
          ["Busiest day", busiestText],
        ]),
        make("h3", "font-display font-semibold mb-2 mt-4", "Average"),
        statGrid([
          ["Daily plays", shown(data.avgDailyPlays)],
          ["Tracks / artist", fixed(data.tracksPerArtist)],
          ["Albums / artist", fixed(data.albumsPerArtist)],
        ]),
      );

      // Right: top artists, last 7 days
      const right = make("div", "flex flex-col justify-between");
      right.append(
        make(
          "h3",
          "font-display font-semibold mb-3",
          "Top artists, last 7 days",
        ),
      );
      if (data.topArtists === null) {
        right.append(
          make(
            "p",
            "text-gray-400",
            "Top artists aren't available from Kebab right now.",
          ),
        );
      } else if (data.topArtists.length === 0) {
        right.append(make("p", "text-gray-400", "No plays in the last 7 days"));
      } else {
        const list = make(
          "ol",
          "text-gray-300 text-lg flex flex-col justify-between flex-1",
        );
        for (const artist of data.topArtists) {
          const li = make("li", "flex items-center gap-3");
          const frame = make(
            "div",
            "w-10 h-10 rounded-full border border-gray-700/50 bg-gray-800/50 shrink-0 overflow-hidden",
          );
          const url = coverUrl(artist.image);
          if (url) setCover(frame, url, `${artist.name} artwork`);
          const name = kebabLink(
            `/artist/${artist.id}`,
            `min-w-0 flex-1 truncate ${linkClass}`,
            artist.name,
          );
          li.append(
            frame,
            name,
            make(
              "span",
              "text-gray-500 text-sm shrink-0",
              `· ${artist.plays} plays`,
            ),
          );
          list.append(li);
        }
        right.append(list);
      }

      // Third column: now playing (when active) above the last 6 listens with cover art
      const recentBox = make("div", "min-w-0 flex flex-col justify-between");
      const recentHeading = make(
        "h3",
        "font-display font-semibold mb-3",
        "Recent scrobbles",
      );
      const recentList = make("ul", "flex flex-col justify-between flex-1");
      recentList.replaceChildren(
        ...data.recent.map((listen) => recentItem(listen, data.likedIds)),
      );
      recentBox.append(recentHeading, recentList);

      box.replaceChildren(left, right, recentBox);

      // Shown at the top of the recent column only while a track is playing.
      let nowBox = null;
      let progress = null; // { bar, startMs, durationMs } for the estimated progress bar
      const updateProgress = () => {
        if (!progress) return;
        const elapsed = Date.now() - progress.startMs;
        const pct = Math.min(Math.max(elapsed / progress.durationMs, 0), 1);
        progress.bar.style.width = `${pct * 100}%`;
      };
      const renderNowPlaying = (np) => {
        if (!np) {
          nowBox?.remove();
          nowBox = null;
          progress = null;
          return;
        }
        const track = np.track;
        const heading = make(
          "h3",
          "font-display font-semibold mb-3 flex items-center gap-2",
        );
        heading.append(
          make("span", "w-2 h-2 rounded-full bg-lavender-400 animate-pulse"),
          "Now playing",
        );

        const info = make("div", "min-w-0 flex-1");
        const title = make(
          "p",
          "text-[15px] font-semibold flex items-center gap-1.5",
        );
        title.append(
          kebabLink(
            `/track/${track.id}`,
            `min-w-0 truncate ${linkClass}`,
            track.title,
          ),
        );
        if (data.likedIds?.has(track.id)) title.append(heartIcon());
        info.append(
          title,
          artistLinks(track, "text-gray-400 text-sm truncate"),
        );
        progress = null;
        const durationMs = track.duration * 1000;
        const startMs = parseStartMs(nowPlayingStart(np));
        if (startMs != null && durationMs > 0) {
          const barWrap = make(
            "div",
            "h-1 rounded-full bg-gray-700/50 mt-3 overflow-hidden",
          );
          const bar = make("div", "h-full rounded-full bg-lavender-400");
          barWrap.append(bar);
          info.append(barWrap);
          progress = { bar, startMs, durationMs };
          updateProgress();
        }

        const cover = make(
          "div",
          "w-[60px] h-[60px] rounded-lg border border-gray-700/50 bg-gray-800/50 shrink-0 overflow-hidden",
        );
        const li = make("li", "flex items-center gap-4");
        li.append(cover, info);
        const list = make("ul", "flex flex-col");
        list.append(li);

        const url = coverUrl(track.image);
        if (url) setCover(cover, url, `${track.title} cover`);

        if (!nowBox) {
          nowBox = make("div", "min-w-0 mb-4");
          recentBox.prepend(nowBox);
        }
        nowBox.replaceChildren(heading, list);
      };
      // Restart the progress ticker for this render's bar.
      clearInterval(progressTimer);
      progressTimer = setInterval(updateProgress, 1000);
      renderNowPlaying(np);
    } catch (e) {
      console.warn("Failed to load Kebab data:", e);
      box.replaceChildren(
        make("p", "text-gray-400", "Listening stats unavailable right now."),
      );
    }
  };

  // Reload the listening panel. Without force it only reloads when the track or its start changes.
  const refreshNowPlaying = async (force = false) => {
    let np;
    try {
      np = await kebabCall("/now-playing");
    } catch (e) {
      // Treat a failed poll as nothing playing, so the first render still happens.
      console.warn("Failed to load now playing:", e);
      np = { currently_playing: false };
    }
    const key = nowPlayingKey(np);
    if (!force && key === lastNowPlayingKey) return;
    lastNowPlayingKey = key;
    await loadListening(np.currently_playing ? np : null);
  };

  // Kebab pushes INIT_STATE / PRESENCE_UPDATE over a Lanyard-style WebSocket.
  let listeningSocket = null;
  let listeningHeartbeat = null;
  let listeningReconnectTimer = null;
  const connectListeningSocket = () => {
    clearTimeout(listeningReconnectTimer);
    const url = `${CONFIG.kebabUrl.replace(/^http/, "ws")}/apis/web/v1/socket`;
    try {
      listeningSocket = new WebSocket(url);
    } catch (e) {
      listeningReconnectTimer = setTimeout(connectListeningSocket, 5000);
      return;
    }
    listeningSocket.onmessage = (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }
      if (msg.op === 1) {
        clearInterval(listeningHeartbeat);
        const interval = Math.max(
          5000,
          Number(msg.d?.heartbeat_interval) || 30000,
        );
        listeningHeartbeat = setInterval(() => {
          if (listeningSocket?.readyState === WebSocket.OPEN) {
            listeningSocket.send(JSON.stringify({ op: 3 }));
          }
        }, interval);
        return;
      }
      if (
        msg.op === 0 &&
        (msg.t === "INIT_STATE" || msg.t === "PRESENCE_UPDATE")
      ) {
        refreshNowPlaying(true);
      }
    };
    listeningSocket.onclose = () => {
      clearInterval(listeningHeartbeat);
      listeningHeartbeat = null;
      listeningSocket = null;
      listeningReconnectTimer = setTimeout(connectListeningSocket, 5000);
    };
    listeningSocket.onerror = () => {
      try {
        listeningSocket?.close();
      } catch {}
    };
  };
  // Steam: live snapshot from the homelab steambot API.
  let steamResizeObserver = null;
  // Random horizontal slice for the narrow mobile profile-background crop.
  const steamBgPosition = Math.round(Math.random() * 100);
  const steamShowError = () => {
    const box = document.getElementById("steam-stats");
    if (!box) return;
    box.replaceChildren(
      make(
        "p",
        "text-gray-400 col-span-full",
        "Steam data unavailable right now.",
      ),
    );
  };
  const loadSteam = async (data = null) => {
    const box = document.getElementById("steam-stats");
    if (!box) return;
    if (!data) {
      box.replaceChildren(
        make(
          "p",
          "text-gray-400 animate-pulse col-span-full",
          "Loading Steam stats…",
        ),
      );
    }
    try {
      if (!data) {
        const res = await fetch("/api/steam", { cache: "no-store" });
        if (!res.ok) {
          let message = `HTTP ${res.status}`;
          try {
            const errorBody = await res.json();
            if (errorBody && typeof errorBody.error === "string") {
              message = errorBody.error;
            }
          } catch {}
          throw new Error(message);
        }
        data = await res.json();
      }
      const profile = data.profile;
      const stats = data.stats ?? {};
      const level = data.level ?? null;
      const levelBadge = data.levelBadge ?? null;

      // Left: profile and totals
      const left = make("div", "flex flex-col gap-4 min-w-0");
      const header = make("div", "flex items-center gap-5");
      const avatarWrap = make("div", "relative w-20 h-20 shrink-0");
      const avatar = make(
        "img",
        `w-full h-full object-cover${
          profile.avatarFrame ? "" : " rounded-xl border border-gray-700/50"
        }`,
      );
      if (profile.avatar) avatar.src = profile.avatar;
      avatar.alt = `${profile.persona} avatar`;
      avatar.width = 80;
      avatar.height = 80;
      avatarWrap.append(avatar);
      const frame = profile.avatarFrame;
      if (frame) {
        const picture = document.createElement("picture");
        picture.style.cssText =
          "position:absolute;left:50%;top:50%;width:122%;height:122%;transform:translate(-50%,-50%);pointer-events:none;";
        if (frame.static) {
          const source = document.createElement("source");
          source.media = "(prefers-reduced-motion: reduce)";
          source.srcset = frame.static;
          picture.append(source);
        }
        const frameImg = make("img", "w-full h-full object-contain");
        frameImg.src = frame.animated ?? frame.static;
        frameImg.alt = "";
        frameImg.loading = "lazy";
        picture.append(frameImg);
        avatarWrap.append(picture);
      }
      const names = make("div", "min-w-0");
      const name = make(
        "a",
        "font-display font-bold text-2xl hover:text-lavender-400 transition-colors",
        profile.persona,
      );
      name.href = CONFIG.steamProfileUrl;
      name.target = "_blank";
      name.rel = "noopener noreferrer";
      const statusText = profile.currentGame
        ? "In-Game"
        : profile.onlineState === "online"
          ? "Online"
          : "Offline";
      names.append(name, make("p", "text-gray-400", statusText));
      if (level != null) {
        const levelRow = make("div", "flex items-center gap-2 mt-1");
        levelRow.append(make("span", "text-gray-400 text-sm", "Level"));
        const levelLink = make("a", "steam-level-badge");
        levelLink.href = `${CONFIG.steamProfileUrl}/badges/`;
        levelLink.target = "_blank";
        levelLink.rel = "noopener noreferrer";
        levelLink.title = `Level ${level}`;
        levelLink.setAttribute("aria-label", `Steam level ${level}`);
        levelLink.textContent = String(level);
        if (levelBadge?.sprite) {
          levelLink.classList.add("steam-level-badge--sprite");
          levelLink.style.backgroundImage = `url("${levelBadge.sprite}")`;
          levelLink.style.backgroundPositionY = `-${Number(levelBadge.offsetY) || 0}px`;
        } else {
          levelLink.classList.add("steam-level-badge--circle");
          levelLink.style.setProperty(
            "--steam-level-color",
            levelBadge?.color ?? "#9b9b9b",
          );
        }
        levelRow.append(levelLink);
        names.append(levelRow);
      }
      header.append(avatarWrap, names);
      const head = make("div");
      head.append(header);
      if (profile.currentGame) {
        const playing = make(
          "p",
          "text-gray-300 text-sm leading-snug line-clamp-2 mt-2",
          `Playing ${profile.currentGame}`,
        );
        playing.title = `Playing ${profile.currentGame}`;
        head.append(playing);
      }
      const steamPillClass =
        "flex w-full h-full min-h-[96px] flex-col items-center justify-center gap-1 rounded-xl border border-gray-700/50 bg-gray-800/40 px-1.5 py-1 text-center text-[12px] text-gray-200 hover:border-lavender-400/50 hover:text-lavender-400 transition-colors";
      const badge = data.featuredBadge;
      let badgeLink = null;
      if (badge) {
        badgeLink = make("a", steamPillClass);
        if (badge.url) {
          badgeLink.href = badge.url;
          badgeLink.target = "_blank";
          badgeLink.rel = "noopener noreferrer";
        }
        badgeLink.title = "Featured badge";
        if (badge.icon) {
          const img = make(
            "img",
            "w-14 h-14 object-contain shrink-0 scale-[1.15]",
          );
          img.src = badge.icon;
          img.alt = `${badge.name} badge`;
          img.width = 56;
          img.height = 56;
          img.loading = "lazy";
          badgeLink.append(img);
        }
        badgeLink.append(
          make(
            "span",
            "min-w-0 w-full leading-tight line-clamp-2",
            badge.name,
          ),
        );
      }
      const statList = (rows) => {
        const dl = make("dl", "flex flex-1 flex-col justify-between gap-2");
        for (const [label, value, href] of rows) {
          const row = make("div", "grid grid-cols-2 items-baseline gap-x-8");
          const dt = make("dt", "text-gray-400 text-sm");
          const dd = make("dd", "font-display font-semibold text-xl");
          if (href) {
            for (const [cell, text] of [
              [dt, label],
              [dd, value],
            ]) {
              const link = make("a", linkClass, text);
              link.href = href;
              link.target = "_blank";
              link.rel = "noopener noreferrer";
              cell.append(link);
            }
          } else {
            dt.textContent = label;
            dd.textContent = value;
          }
          row.append(dt, dd);
          dl.append(row);
        }
        return dl;
      };
      const group = data.favoriteGroup;
      let groupLink = null;
      if (group) {
        groupLink = make("a", steamPillClass);
        if (group.url) {
          groupLink.href = group.url;
          groupLink.target = "_blank";
          groupLink.rel = "noopener noreferrer";
        }
        groupLink.title = `Favorite group: ${group.name}`;
        if (group.avatar) {
          const img = make("img", "w-14 h-14 rounded-lg object-cover shrink-0");
          img.src = group.avatar;
          img.alt = `${group.name} avatar`;
          img.width = 56;
          img.height = 56;
          img.loading = "lazy";
          groupLink.append(img);
        }
        groupLink.append(
          make(
            "span",
            "min-w-0 w-full leading-tight line-clamp-2",
            group.name,
          ),
        );
      }
      if (badgeLink || groupLink) {
        const pills = make(
          "div",
          `${
            badgeLink && groupLink ? "grid grid-cols-2" : "grid grid-cols-1"
          } gap-2 items-stretch ${profile.currentGame ? "mt-2" : "mt-3"}`,
        );
        if (badgeLink) pills.append(badgeLink);
        if (groupLink) pills.append(groupLink);
        head.append(pills);
      }
      const profileUrl = (path) => `${CONFIG.steamProfileUrl}${path}`;
      left.append(
        head,
        statList([
          ["Games", shown(stats.games), profileUrl("/games/?tab=all")],
          ["Badges", shown(stats.badges), profileUrl("/badges/")],
          ["Friends", shown(stats.friends), profileUrl("/friends/")],
          ["Screenshots", shown(stats.screenshots), profileUrl("/screenshots/")],
          ["Videos", shown(stats.videos), profileUrl("/videos/")],
          ["Artwork", shown(stats.artwork), profileUrl("/images/")],
          ["Guides", shown(stats.guides), profileUrl("/myworkshopfiles/?section=guides")],
          ["Reviews", shown(stats.reviews), profileUrl("/recommended/")],
          ["Groups", shown(stats.groups), profileUrl("/recommended/")],
        ]),
      );

      // Middle: most recent profile comments
      const timeAgo = (iso) => {
        const ms = Date.parse(iso);
        if (!Number.isFinite(ms)) return "";
        const mins = Math.max(0, Math.floor((Date.now() - ms) / 60000));
        if (mins < 1) return "just now";
        if (mins < 60) return `${mins} min ago`;
        const hours = Math.floor(mins / 60);
        if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
        const days = Math.floor(hours / 24);
        if (days < 7) return `${days} ${days === 1 ? "day" : "days"} ago`;
        return new Date(ms).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC",
        });
      };
      const middle = make("div", "flex flex-col min-w-0");
      const comments = data.comments ?? [];
      const commentsHeading = make(
        "div",
        "flex items-baseline justify-between gap-3 mb-3",
      );
      const commentsTitle = make(
        "a",
        `font-display font-semibold ${linkClass}`,
        "Recent comments",
      );
      commentsTitle.href = `${CONFIG.steamProfileUrl}/allcomments`;
      commentsTitle.target = "_blank";
      commentsTitle.rel = "noopener noreferrer";
      const countLabel = make("span", "text-gray-500 text-xs shrink-0");
      commentsHeading.append(commentsTitle, countLabel);
      middle.append(commentsHeading);
      const truncWatches = [];
      const measureComments = () => {
        for (const item of truncWatches) {
          item.more.classList.add("hidden");
          item.text.classList.remove("steam-comment-fade");
        }
        for (const item of truncWatches) {
          if (item.text.scrollWidth > item.text.clientWidth + 1) {
            item.more.classList.remove("hidden");
            item.text.classList.add("steam-comment-fade");
          }
        }
      };
      const setCommentCount = (visible) => {
        countLabel.textContent = data.commentCount
          ? `latest ${visible} of ${data.commentCount.toLocaleString()}`
          : `latest ${visible}`;
      };
      const commentItem = (comment) => {
        const li = make("li", "flex gap-3");
        const avatarLink = make(
          "a",
          "w-8 h-8 rounded-full border border-gray-700/50 bg-gray-800/50 shrink-0 overflow-hidden block",
        );
        if (comment.authorUrl) {
          avatarLink.href = comment.authorUrl;
          avatarLink.target = "_blank";
          avatarLink.rel = "noopener noreferrer";
        }
        if (comment.avatar) {
          const img = make("img", "w-full h-full object-cover");
          img.src = comment.avatar;
          img.alt = `${comment.author} avatar`;
          img.width = 32;
          img.height = 32;
          img.loading = "lazy";
          avatarLink.append(img);
        }
        const info = make("div", "min-w-0 flex-1");
        const top = make("div", "flex items-baseline justify-between gap-2");
        const author = make(
          "a",
          `text-[13px] font-semibold truncate ${linkClass}`,
          comment.author,
        );
        if (comment.authorUrl) {
          author.href = comment.authorUrl;
          author.target = "_blank";
          author.rel = "noopener noreferrer";
        }
        const when = make(
          "span",
          "text-gray-500 text-xs shrink-0",
          timeAgo(comment.time),
        );
        if (comment.time) {
          when.title = new Date(comment.time).toLocaleString("en-US", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "UTC",
          });
        }
        top.append(author, when);
        const textRow = make("div", "flex items-center gap-1 min-w-0");
        const text = make(
          "p",
          "text-gray-300 text-[13px] leading-snug overflow-hidden whitespace-nowrap min-w-0 flex-1",
        );
        for (const part of comment.parts ?? []) {
          if (part.type === "emoticon") {
            const img = make(
              "img",
              "inline-block h-[18px] w-auto align-[-3px]",
            );
            img.src = part.src;
            img.alt = part.alt ?? "";
            img.loading = "lazy";
            text.append(img);
          } else if (part.text) {
            text.append(document.createTextNode(part.text));
          }
        }
        const more = make(
          "span",
          "hidden text-gray-500 text-xs shrink-0",
          "…",
        );
        more.title = "Comment continues on Steam";
        textRow.append(text, more);
        truncWatches.push({ text, more });
        info.append(top, textRow);
        li.append(avatarLink, info);
        return li;
      };
      if (!comments.length) {
        setCommentCount(0);
        middle.append(make("p", "text-gray-400", "No comments yet"));
      } else {
        setCommentCount(comments.length);
        const list = make(
          "ol",
          "flex flex-col justify-between flex-1 gap-3",
        );
        for (const comment of comments) list.append(commentItem(comment));
        middle.append(list);
        const mobileAllComments = make(
          "a",
          "steam-mobile-allcomments",
          "All comments →",
        );
        mobileAllComments.href = `${CONFIG.steamProfileUrl}/allcomments`;
        mobileAllComments.target = "_blank";
        mobileAllComments.rel = "noopener noreferrer";
        middle.append(mobileAllComments);
      }

      // Right: recent plays
      const right = make("div", "min-w-0 flex flex-col");
      const playsTitle = make(
        "a",
        `font-display font-semibold mb-3 ${linkClass}`,
        "Recent plays",
      );
      playsTitle.href = `${CONFIG.steamProfileUrl}/games/`;
      playsTitle.target = "_blank";
      playsTitle.rel = "noopener noreferrer";
      right.append(playsTitle);
      // Steam playtime is in minutes; show minutes under an hour, hours above.
      const playtime = (minutes) => {
        if (minutes == null) return null;
        if (minutes < 60) return `${minutes} min`;
        return `${(minutes / 60).toLocaleString("en-US", {
          maximumFractionDigits: 1,
        })} hrs`;
      };
      const lastPlayedLabel = (iso) => {
        const ms = Date.parse(iso);
        if (!Number.isFinite(ms)) return null;
        const mins = Math.max(0, Math.floor((Date.now() - ms) / 60000));
        if (mins < 1) return "just now";
        if (mins < 60) return `${mins}m ago`;
        const hours = Math.floor(mins / 60);
        if (hours < 24) return `${hours}h ago`;
        const then = new Date(ms);
        const now = new Date();
        const days = Math.round(
          (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) -
            Date.UTC(then.getFullYear(), then.getMonth(), then.getDate())) /
            86400000,
        );
        if (days === 1) return "yesterday";
        if (days < 7) return `${days} days ago`;
        return then.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        });
      };
      const plays = data.recentPlays ?? [];
      if (!plays.length) {
        right.append(
          make("p", "text-gray-400", "No plays in the last 2 weeks"),
        );
      } else {
        const list = make("ul", "flex flex-col gap-3");
        for (const play of plays) {
          const storeUrl = `https://store.steampowered.com/app/${play.appId}/`;
          const gameName = play.game ?? `App ${play.appId}`;
          const card = make(
            "a",
            "steam-play-card group relative block w-full rounded-xl border border-gray-700/50 bg-gray-800/50 overflow-hidden hover:border-lavender-400/60 transition-colors",
          );
          card.href = storeUrl;
          card.target = "_blank";
          card.rel = "noopener noreferrer";
          card.title = gameName;
          if (play.cover) {
            const img = make(
              "img",
              "absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105",
            );
            img.src = play.cover;
            img.alt = `${gameName} banner`;
            img.width = 460;
            img.height = 215;
            img.loading = "lazy";
            card.append(img);
          }
          card.append(
            make(
              "div",
              "absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/15",
            ),
          );
          const body = make("div", "absolute inset-x-0 bottom-0 p-3");
          body.style.textShadow = "0 1px 3px rgba(0, 0, 0, 0.85)";
          body.append(
            make(
              "p",
              "text-[15px] font-semibold text-gray-50 truncate",
              gameName,
            ),
          );
          const lastPlayed = lastPlayedLabel(play.lastPlayedAt);
          const recent = playtime(play.playtime2Weeks);
          const total = playtime(play.playtimeForever);
          const meta = [
            lastPlayed,
            recent == null ? null : `${recent} last 2 weeks`,
            total == null ? null : `${total} total`,
          ]
            .filter(Boolean)
            .join(" · ");
          const metaRow = make("div", "flex items-end justify-between gap-2");
          const metaText = make(
            "p",
            "text-gray-300 text-[13px] truncate min-w-0",
            meta,
          );
          if (play.lastPlayedAt) {
            metaText.title = `Last played ${new Date(play.lastPlayedAt).toLocaleString(
              "en-US",
              { dateStyle: "medium", timeStyle: "short" },
            )}`;
          }
          metaRow.append(metaText);
          const achievements = play.achievements;
          if (achievements && achievements.total > 0) {
            const ach = make(
              "span",
              "flex items-center gap-1 text-gray-200 text-[12px] shrink-0 leading-none",
            );
            const icon = make("img", "w-3 h-3 opacity-80");
            icon.src =
              "https://community.fastly.steamstatic.com/public/images/profile/achievement_trophy.svg";
            icon.alt = "";
            icon.width = 12;
            icon.height = 12;
            icon.loading = "lazy";
            ach.append(icon, `${achievements.achieved}/${achievements.total}`);
            ach.title = `${achievements.achieved} of ${achievements.total} achievements`;
            metaRow.append(ach);
          }
          body.append(metaRow);
          card.append(body);
          const li = make("li");
          li.append(card);
          list.append(li);
        }
        right.append(list);
      }

      for (const col of [left, middle, right]) {
        col.style.position = "relative";
        col.style.zIndex = "2";
      }
      box.replaceChildren(left, middle, right);
      let bgLayer = null;
      if (profile.background || profile.backgroundVideo) {
        bgLayer = make("div", "steam-bg-layer");
        bgLayer.style.setProperty("--steam-bg-x", `${steamBgPosition}%`);
        bgLayer.setAttribute("aria-hidden", "true");
        if (profile.background) {
          bgLayer.style.backgroundImage = `url("${profile.background}")`;
        }
        if (profile.backgroundVideo) {
          const video = document.createElement("video");
          video.className = "steam-bg-video";
          video.autoplay = true;
          video.muted = true;
          video.loop = true;
          video.playsInline = true;
          video.setAttribute("aria-hidden", "true");
          if (profile.background) video.poster = profile.background;
          const source = document.createElement("source");
          source.src = profile.backgroundVideo;
          source.type = /\.webm(\?|$)/i.test(profile.backgroundVideo)
            ? "video/webm"
            : "video/mp4";
          video.append(source);
          bgLayer.append(video);
        }
        const overlay = make("div", "steam-bg-overlay");
        overlay.setAttribute("aria-hidden", "true");
        bgLayer.append(overlay);
        box.prepend(bgLayer);
        const video = bgLayer.querySelector("video");
        if (video) video.play().catch(() => {});
      }

      const syncSteamLayout = () => {
        if (bgLayer) {
          if (window.matchMedia("(max-width: 767px)").matches) {
            const boxTop = box.getBoundingClientRect().top;
            const commentsTop = middle.getBoundingClientRect().top;
            bgLayer.style.setProperty(
              "--steam-bg-height",
              `${Math.max(0, commentsTop - boxTop)}px`,
            );
          } else {
            bgLayer.style.removeProperty("--steam-bg-height");
          }
        }
        measureComments();
      };
      syncSteamLayout();
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(syncSteamLayout);
      }
      window.setTimeout(syncSteamLayout, 100);
      if (typeof ResizeObserver !== "undefined") {
        if (steamResizeObserver) steamResizeObserver.disconnect();
        steamResizeObserver = new ResizeObserver(syncSteamLayout);
        steamResizeObserver.observe(box);
      } else {
        window.addEventListener("resize", syncSteamLayout);
      }
    } catch (e) {
      console.warn("Failed to load Steam data:", e);
      steamShowError();
    }
  };

  refreshNowPlaying();
  connectListeningSocket();
  loadSteam();
  if (typeof EventSource !== "undefined") {
    let steamEvents = null;
    let steamReconnectTimer = null;
    const connectSteamEvents = () => {
      steamEvents = new EventSource("/api/steam/events");
      steamEvents.addEventListener("snapshot", (event) => {
        try {
          loadSteam(JSON.parse(event.data));
        } catch (e) {
          console.warn("Failed to parse Steam snapshot:", e);
          steamShowError();
        }
      });
      const reconnectSteamEvents = () => {
        if (steamEvents) {
          steamEvents.close();
          steamEvents = null;
        }
        if (!steamReconnectTimer) {
          steamReconnectTimer = window.setTimeout(() => {
            steamReconnectTimer = null;
            connectSteamEvents();
          }, 3000);
        }
      };
      steamEvents.addEventListener("unavailable", () => {
        steamShowError();
        reconnectSteamEvents();
      });
      steamEvents.onerror = () => {
        steamShowError();
        reconnectSteamEvents();
      };
    };
    connectSteamEvents();
    window.addEventListener("pagehide", () => {
      if (steamEvents) steamEvents.close();
      if (steamReconnectTimer) window.clearTimeout(steamReconnectTimer);
    });
  }

  Lanyard.init();
});
